//! Sicht der Anzeige auf abgeleitete Sim-Werte: Bauten (`props`) und HUD fragen über `&dyn SimView`, die Wiedergabe und
//! Tests setzen eigene Antworten ein. Gerechnet wird nur in der Sim (`k3c_sim::economy`, `k3c_sim::combat::spots`).

use k3c_sim::combat::spots::{CombatSpot as SimSpot, SpotKind};
use k3c_sim::economy::Economy;
use k3c_sim::state::{Player, Site, World, site_view};
use k3c_sim::world::vals;
use serde::{Deserialize, Serialize};

/// `CombatSpot` ist ein Zahlziel der Kampfvariante: Kind `shield` (Burg), `trigger` (Auslöser) oder `banner`;
/// Side -1 links, 1 rechts, 0 an der Burg (Go: `sim.CombatSpot`).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct CombatSpot {
    #[serde(rename = "kind")]
    pub kind: String,
    #[serde(rename = "side")]
    pub side: i64,
    #[serde(rename = "x")]
    pub x: f64,
}

/// `SpotState` ist der Zahlstand eines Zahlziels für einen Monarchen (Go: `sim.CombatSpotState`): Preis in Münzen,
/// bereits gezahlter Betrag, ob er hier gerade zahlen kann und ob er in Zahl-Reichweite plus einer Unit steht.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct SpotState {
    pub price: i64,
    pub paid: i64,
    pub payable: bool,
    pub near: bool,
    /// Das Horn bläst zum Rückzug statt zum Angriff (NW10.6).
    pub recall: bool,
}

/// `SimView` ist die Sicht der Anzeige auf abgeleitete Sim-Werte (Signaturen wie in Go).
pub trait SimView {
    /// Go: `sim.EconomyOf`.
    fn economy_of(&self, w: &World) -> Economy;
    /// Go: `sim.SiteGoldLeft` (Rest-Gold des Platzes, bezahlbar).
    fn site_gold_left(&self, w: &World, s: &Site) -> (i64, bool);
    /// Go: `sim.SiteVisible` (steht der Platz im Zustand: Platz-Stufe höchstens Hub-Stufe + 1). Die Grundregel rechnet
    /// `k3c_sim::state::site_view` (hängt an `level_site`); eine Sicht mit Antworten (Standbild) überschreibt sie.
    fn site_visible(&self, w: &World, s: &Site) -> bool {
        site_view::site_visible(w, s)
    }
    /// Go: `sim.SitePayable`.
    fn site_payable(&self, w: &World, s: &Site) -> bool;
    /// Go: `sim.SiteNeedsClearing`.
    fn site_needs_clearing(&self, w: &World, s: &Site) -> bool;
    /// Go: `sim.ShieldRack` (x, stack, visible).
    fn shield_rack(&self, w: &World) -> (f64, i64, bool);
    /// Go: `sim.CombatSpots`.
    fn combat_spots(&self, w: &World) -> Vec<CombatSpot>;
    /// Go: `sim.AtLair`.
    fn at_lair(&self, w: &World, p: &Player) -> bool;
    /// Go: `CombatSpot.NearOf` (in Zahl-Reichweite plus einer Unit, ohne Allokation).
    fn spot_near(&self, w: &World, s: &CombatSpot, p: &Player) -> bool;
    /// Go: `CombatSpot.StateFor` (Zahlstand des Ziels für den Monarchen p).
    fn spot_state(&self, w: &World, s: &CombatSpot, p: &Player) -> SpotState;
}

/// `LiveSimView` antwortet mit den Regeln der Sim.
#[derive(Debug, Clone, Copy, Default)]
pub struct LiveSimView;

impl SimView for LiveSimView {
    fn economy_of(&self, w: &World) -> Economy {
        k3c_sim::economy::economy_of(w, &vals(w), w.island_ref_view().as_ref())
    }
    fn site_gold_left(&self, w: &World, s: &Site) -> (i64, bool) {
        k3c_sim::economy::site_gold_left(w, &vals(w), w.island_ref_view().as_ref(), s)
    }
    fn site_payable(&self, w: &World, s: &Site) -> bool {
        k3c_sim::economy::site_payable(w, &vals(w), w.island_ref_view().as_ref(), s)
    }
    fn site_needs_clearing(&self, w: &World, s: &Site) -> bool {
        k3c_sim::world::lines::site_needs_clearing(w, s)
    }
    fn shield_rack(&self, w: &World) -> (f64, i64, bool) {
        k3c_sim::combat::spots::shield_rack(w, &vals(w))
    }
    fn combat_spots(&self, w: &World) -> Vec<CombatSpot> {
        k3c_sim::combat::spots::combat_spots(w, &vals(w))
            .into_iter()
            .map(|s| CombatSpot {
                kind: s.kind.as_str().to_string(),
                side: s.side,
                x: s.x,
            })
            .collect()
    }
    fn at_lair(&self, w: &World, p: &Player) -> bool {
        k3c_sim::boss::endboss::at_lair(w, w.island_ref_view().as_ref(), p)
    }
    fn spot_near(&self, w: &World, s: &CombatSpot, p: &Player) -> bool {
        sim_spot(s).near_of(&vals(w), p)
    }
    fn spot_state(&self, w: &World, s: &CombatSpot, p: &Player) -> SpotState {
        let st = sim_spot(s).state_for(w, &vals(w), p);
        SpotState {
            price: st.price,
            paid: st.paid,
            payable: st.payable,
            near: st.near,
            recall: st.recall,
        }
    }
}

/// Das Zahlziel der Anzeige als Sim-Typ (`kind` ist `shield`, `trigger` oder `banner`).
fn sim_spot(s: &CombatSpot) -> SimSpot {
    let kind = match s.kind.as_str() {
        "trigger" => SpotKind::Trigger,
        "banner" => SpotKind::Banner,
        _ => SpotKind::Shield,
    };
    SimSpot {
        kind,
        side: s.side,
        x: s.x,
    }
}
