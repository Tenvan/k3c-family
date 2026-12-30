//! Schilder neben Gebäuden und Bauplätzen (B-1432): ein kleines gemaltes Schild im Boden, passend zu Welt und Tiefe. Steht
//! der König davor, klappt daraus die Tafel auf (`board.rs`). Wo ein Schild steht und welches der König liest, steht
//! nur hier; Bauten und Anzeige fragen dieselbe Regel.

use std::sync::OnceLock;

use k3c_data::Source;
use k3c_data::sizes::{self, PaintedWidths};
use k3c_sim::combat::combat_target;
use k3c_sim::economy::quote::{QuoteKind, hidden_quote};
use k3c_sim::island::founding::FOUNDATION;
use k3c_sim::state::{Enemy, Player, Site, World};

use super::buildings::{Look, scaffolded, trade_mark};
use super::listen::{StageInfo, info_flag};
use super::plan::{Planner, visible};
use super::signs_gate::gate_sign_of;
use crate::view::board::{CLOSING, Sign};
use crate::view::cell::Camera;
use crate::view::simview::SimView;

/// Langsamer als so viele Units je Sekunde steht der König.
pub const HALT_SPEED: f64 = 0.5;
/// So weit vor dem Schild (Units) liest es der König: Der Kopf des Pferds reicht heran.
const BEFORE: f64 = 5.0;
/// So weit liest er es noch über das Gebäude hinaus.
const BEYOND: f64 = 2.5;
/// Abstand des Schilds zum Rand des Bilds in Units: Zwischen zwei Häusern sind 0,5 frei.
const BESIDE: f64 = 0.35;
/// Breite eines Bauplatzes ohne gemessenes Bild.
const PLAIN_WIDTH: f64 = 4.0;
/// Das Schiff ist länger als der Steg: Das Schild steht am Steg.
const SHIP_WIDTH: f64 = 8.0;
/// Höhe der kleinen Schilder.
const TOP: f64 = 1.74;

impl Sign {
    /// Abstand des Königs bei `x` zum Schild oder zum Gebäude, je nachdem, was näher ist.
    fn away(&self, x: f64) -> f64 {
        (x - self.x).abs().min((x - self.at).abs())
    }

    /// Ob der König bei `x` davor steht: vor dem Schild, zwischen Schild und Gebäude oder knapp dahinter.
    fn holds(&self, x: f64) -> bool {
        let (far, half) = (x - self.at, self.x - self.at);
        let reach = if far * half > 0.0 { BEFORE } else { BEYOND };
        far.abs() <= half.abs() + reach
    }
}

fn widths() -> &'static PaintedWidths {
    static TABLE: OnceLock<PaintedWidths> = OnceLock::new();
    TABLE.get_or_init(|| sizes::from_source(&Source::from_env()).unwrap_or_default().painted)
}

/// Das Schild steht auf der Seite der Burg: Dort kommt der König her.
pub(super) fn beside(w: &World, id: i64, at: f64, width: f64) -> Sign {
    let side = if at > w.hub_x { -1.0 } else { 1.0 };
    Sign {
        id,
        x: at + side * (width / 2.0 + BESIDE),
        at,
        top: TOP,
    }
}

/// Schild des Platzes `s`.
pub fn sign_of(w: &World, s: &Site) -> Sign {
    let width = match s.kind.as_str() {
        FOUNDATION => PLAIN_WIDTH,
        k3c_sim::world::ship::SHIP_KIND => SHIP_WIDTH,
        kind => widths().width(&w.world_id, kind).unwrap_or(PLAIN_WIDTH),
    };
    beside(w, s.id, s.x, width)
}

/// Schild der Burg, links vor ihr; vor der Gründung steht dort nur der Bauplatz.
pub fn castle_sign_of(w: &World) -> Option<Sign> {
    (!w.unfounded).then(|| {
        let width = widths().castle(&w.world_id, w.hub_level.max(1));
        Sign {
            id: w.castle.id,
            x: w.castle.x - width / 2.0 - BESIDE,
            at: w.castle.x,
            top: TOP,
        }
    })
}

/// Ob am Platz `s` ein Schild steht; das Bauwerk des Einsiedlers bekommt seins erst, wenn es steht.
pub fn has_sign(w: &World, s: &Site) -> bool {
    s.state == "built" || !Planner::is_hall(w, s)
}

/// Bild des Schilds nach Tiefe, an der Oberfläche nach Welt.
pub fn sign_asset(world: &str, biome: &str) -> &'static str {
    match (biome, world) {
        ("cave", _) => "objekte/infoschild-hoehle",
        ("mine", _) => "objekte/infoschild-mine",
        ("ironhold", _) => "objekte/infoschild-eisen",
        ("crystal", _) => "objekte/infoschild-kristall",
        (_, "nil") => "objekte/infoschild-nil",
        (_, "sengoku") => "objekte/infoschild-sengoku",
        (_, "britannien") => "objekte/infoschild-britannien",
        _ => "objekte/infoschild-wald",
    }
}

/// Nachts mit Gegnern im Bild (`seen`: linker und rechter Rand) und immer mit einem Boss darin bleibt die Tafel zu. In den
/// Tiefen mit Aggressionspool kommen Wellen zu jeder Zeit: Dort zählt jeder Gegner, der nicht flieht.
fn fight(w: &World, seen: (f64, f64)) -> bool {
    let night = w.cycle.phase == "night";
    let pool = w.biome.cycle.r#type == "aggressionPool";
    let hostile = |e: &Enemy| night || e.boss || (pool && !e.fleeing);
    let threat = |e: &Enemy| e.hp > 0.0 && hostile(e) && e.x >= seen.0 && e.x <= seen.1;
    w.enemies.iter().any(threat)
}

/// Ob dem König etwas anderes mit eigenem Preis näher steht als `sign`: Horn und Banner, Baum und Stein, Ausbildung,
/// Händler, Ladeplatz.
fn beaten(w: &World, p: &Player, sign: &Sign) -> bool {
    let away = sign.away(p.x);
    let near = |x: f64| (x - p.x).abs() < away;
    if w.cargo.iter().flat_map(|c| &c.bays).any(|b| near(b.x)) {
        return true;
    }
    let Some(v) = w.vals.as_ref() else {
        return false;
    };
    // Das Schwert der Schmiede nennt ihre eigene Tafel
    combat_target(w, v, p).is_some_and(|c| near(c.x))
        || hidden_quote(w, v, None, p).is_some_and(|q| q.what != QuoteKind::Sword && near(q.x))
}

/// Das Schild, das der König `p` liest: Er steht davor, trägt seine Krone, und kein anderes ist näher. `seen` ist der Teil
/// der Welt, den seine Bildhälfte zeigt.
pub fn read(w: &World, p: &Player, seen: (f64, f64), view: &dyn SimView) -> Option<Sign> {
    if p.crown.is_some() || p.vx.abs() >= HALT_SPEED || fight(w, seen) {
        return None;
    }
    let sites = w
        .sites
        .iter()
        .filter(|s| has_sign(w, s))
        .map(|s| (sign_of(w, s), Some(s)));
    let others = castle_sign_of(w).into_iter().chain(gate_sign_of(w));
    let all = sites.chain(others.map(|c| (c, None)));
    let near = all.filter(|(c, s)| c.holds(p.x) && s.is_none_or(|s| view.site_visible(w, s)));
    let (sign, _) = near.min_by(|(a, _), (b, _)| a.away(p.x).total_cmp(&b.away(p.x)))?;
    (!beaten(w, p, &sign)).then_some(sign)
}

/// Welche Tafel je Spieler offen ist und wann sie es zuletzt war.
#[derive(Debug, Default)]
pub struct Readers([Option<(i64, f64)>; crate::view::MAX_PLAYERS]);

impl Readers {
    /// Liefert das Gebäude, an dem gerade nur die Tafel des Spielers `player` spricht; auch noch, während sie zuklappt.
    pub fn step(&mut self, player: i64, now: Option<Sign>, clock: f64) -> Option<i64> {
        let slot = self.0.get_mut(usize::try_from(player).ok()?)?;
        if let Some(s) = now {
            *slot = Some((s.id, clock));
        } else if slot.is_some_and(|(_, at)| clock < at || clock - at >= CLOSING) {
            *slot = None;
        }
        slot.map(|(id, _)| id)
    }
}

impl Planner {
    /// Alle Schilder im Bild. Ist die Tafel dieses Königs offen, hängt am Schild keine Rolle mehr. Am leeren Platz trägt es das
    /// Zeichen der Bauart; der Gründungsplatz leuchtet immer (B-1469).
    pub fn signs(&mut self, w: &World, info: Option<&StageInfo>, k: &Camera) {
        let asset = sign_asset(&w.world_id, &w.biome.id);
        let seen = |i: usize, s: &Site| info_flag(info, i).visible && has_sign(w, s);
        let sites = w.sites.iter().enumerate().filter(|(i, s)| seen(*i, s));
        let mark = |i: usize, s: &Site| {
            let pays = info_flag(info, i).payable || s.kind == FOUNDATION;
            (s.state != "built" && !scaffolded(&s.state)).then(|| trade_mark(&s.kind, pays))
        };
        let all = sites.map(|(i, s)| (sign_of(w, s), mark(i, s)));
        for (sign, mark) in all.chain(castle_sign_of(w).map(|c| (c, None))) {
            if !visible(k, sign.x, 2.0) {
                continue;
            }
            let open = self.reading == Some(sign.id);
            self.piece(Look::new(asset, if open { "offen" } else { "idle" }), sign.x, 0.0, 0);
            if let Some(m) = mark {
                self.piece(Look::new(asset, m), sign.x, 0.0, 0);
            }
        }
        self.gate_sign(w, k);
    }
}

#[cfg(test)]
#[path = "signs_tests.rs"]
mod signs_tests;
