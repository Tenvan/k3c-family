//! Zeichenliste der Schiffs-Fracht (RU62.2, B-997): die drei Ladeplätze am Steg (Schild am Pfahl mit Preis) und die
//! Fracht an Deck, je belegtem Platz ein Beutel, eine Kiste oder eine Truppe. Das Spiel zeichnet nur: Plätze, Fracht und
//! Ladeplätze kommen aus `World::cargo` (Sim, RU62.1). Beide Split-Screen-Hälften zeichnen denselben Stand.

use k3c_sim::state::World;
use k3c_sim::state::cargo_view::CargoEntry;

use super::buildings::Look;
use super::nature::{SHIP_DROP, anim_phase, object};
use super::plan::{GOLD, Planner, px, visible};
use super::plan_cost::Offer;
use super::words::Lang;
use crate::view::cell::Camera;

/// Breite des Ladedecks in Units (Rumpf des Schiffs, Frame 200 Spiel-Pixel breit).
const DECK_WIDTH: f64 = 4.4;
/// Höhe des Decks über dem Fuß des Schiffs in Spiel-Pixeln.
const DECK_Y_PX: f64 = 66.0;
/// Preis am Ladeplatz bei vollem Schiff (rot), sonst Gold.
pub(super) const FULL_CLR: [u8; 4] = [230, 57, 70, 255];

/// `bay_asset`: Objekt-Asset des Ladeplatzes nach Art (`coins`, `troops`, `crates`).
pub fn bay_asset(kind: &str) -> Option<&'static str> {
    match kind {
        "coins" => Some("ladeplatz-muenzen"),
        "troops" => Some("ladeplatz-truppen"),
        "crates" => Some("ladeplatz-material"),
        _ => None,
    }
}

/// `bay_name`: was der Ladeplatz verlädt, für das Preisschild.
fn bay_name(lang: Lang, kind: &str) -> &'static str {
    match kind {
        "coins" => lang.say("Münzen laden"),
        "troops" => lang.say("Truppe laden"),
        _ => lang.say("Material laden"),
    }
}

/// `load_asset`: Objekt-Asset einer Ladung an Deck; die Truppe siehe `deck_crew`.
pub fn load_asset(kind: &str) -> Option<&'static str> {
    match kind {
        "coins" => Some("fracht-beutel"),
        "crate" => Some("fracht-kiste"),
        _ => None,
    }
}

/// Truppe an Deck (S446): Bewegung je Truppenart.
pub(super) fn deck_crew(kind: &str, id: &str) -> Option<Look> {
    let anim = ["archer", "warrior", "eliteArcher", "eliteWarrior"]
        .into_iter()
        .find(|a| *a == id)?;
    (kind == "troop").then(|| Look {
        anim,
        ..object("fracht-truppe")
    })
}

/// `deck_x`: Mitte von Platz `i` von `slots` auf dem Deck des Schiffs bei `ship_x`.
pub fn deck_x(ship_x: f64, slots: i64, i: i64) -> f64 {
    let n = slots.max(1) as f64;
    ship_x - DECK_WIDTH / 2.0 + (i as f64 + 0.5) * DECK_WIDTH / n
}

impl Planner {
    /// `cargo`: Ladeplätze am Steg und Fracht an Deck. Ohne Fracht-Zustand (Welt kennt keine Fracht) nichts.
    pub fn cargo(&mut self, w: &World, k: &Camera) {
        let Some(c) = w.cargo.as_ref() else {
            return;
        };
        for b in &c.bays {
            if !visible(k, b.x, 2.0) {
                continue;
            }
            let Some(id) = bay_asset(&b.kind) else { continue };
            self.piece(object(id), b.x, 0.0, anim_phase(b.x, 4));
            let (name, clr) = if b.state == "full" {
                (self.lang.say("Schiff voll"), FULL_CLR)
            } else {
                (bay_name(self.lang, &b.kind), GOLD)
            };
            self.offer(b.x, &Offer::coins((b.price, 0), name, clr));
        }
        let Some(ship) = w.sites.iter().find(|s| s.kind == "ship") else {
            return;
        };
        if !visible(k, ship.x, DECK_WIDTH) {
            return;
        }
        for e in &c.load {
            self.deck_item(ship.x, c.slots, e);
        }
    }

    /// `deck_item`: eine Ladung auf ihrem Platz (Index in Lade-Reihenfolge).
    fn deck_item(&mut self, ship_x: f64, slots: i64, e: &CargoEntry) {
        let x = deck_x(ship_x, slots, e.index);
        let y = px(DECK_Y_PX) - SHIP_DROP; // das fertige Schiff liegt tiefer (nature::ship_drop)
        let look = load_asset(&e.kind).map(object).or_else(|| deck_crew(&e.kind, &e.id));
        // unbekannte Ladung: `fracht-truppe` hat keine Grundbewegung und fällt als fehlendes Blatt auf
        self.piece(look.unwrap_or_else(|| object("fracht-truppe")), x, y, 0);
    }
}
