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
    /// B-1545: die Schnellreiseportale der Stufe.
    fn gates(&self, _w: &World) -> Vec<f64> {
        Vec::new()
    }
    /// B-1545: Hinweis, wenn der Monarch `p` an einem Portal steht.
    fn gate_goal(&self, _w: &World, _p: &Player) -> Option<&'static str> {
        None
    }
    /// B-1538: Krieger und Schützen, die das Horn der Seite jetzt losschicken würde.
    fn horn_force(&self, _w: &World, _side: i64) -> (i64, i64) {
        (0, 0)
    }
    /// B-1555: warum das Horn `s` nichts losschickt, soweit das am Horn selbst steht.
    fn horn_reason(&self, _w: &World, _s: &CombatSpot) -> Option<&'static str> {
        None
    }
}

/// `LiveSimView` antwortet mit den Regeln der Sim.
#[derive(Debug, Clone, Copy, Default)]
pub struct LiveSimView;

impl SimView for LiveSimView {
    /// B-1578: Ein leerer Mauer- oder Turmplatz zeigt sich erst, wenn um ihn gerodet ist; eine Ruine bleibt zu sehen.
    fn site_visible(&self, w: &World, s: &Site) -> bool {
        let empty = s.state == "unpaid" && s.paid_gold == 0 && s.fallen == 0;
        let plot = empty && matches!(s.kind.as_str(), "wall" | "tower");
        site_view::site_visible(w, s) && (!plot || k3c_sim::world::lines::site_cleared(w, s.x))
    }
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
    fn gates(&self, w: &World) -> Vec<f64> {
        k3c_sim::portal::gates::gates(w, &vals(w))
    }
    fn gate_goal(&self, w: &World, p: &Player) -> Option<&'static str> {
        k3c_sim::island::gate_travel::hint(w, p).then_some("Portal: Reiseziele ansehen")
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
    fn horn_force(&self, w: &World, side: i64) -> (i64, i64) {
        let mut force = (0, 0);
        #[allow(clippy::cast_precision_loss)]
        let ready = k3c_sim::combat::squad::leaders_of(w, side as f64)
            .into_iter()
            .filter(|&li| w.troops[li].sortie == 0.0);
        for li in ready {
            let id = w.troops[li].id;
            for t in w.troops.iter().filter(|t| t.id == id || t.group == id) {
                if k3c_sim::combat::is_soldier(t) {
                    force.0 += 1;
                } else if matches!(t.kind.as_str(), "archer" | "eliteArcher") {
                    force.1 += 1;
                }
            }
        }
        force
    }
    fn horn_reason(&self, w: &World, s: &CombatSpot) -> Option<&'static str> {
        use k3c_sim::combat::TriggerNeed;
        match k3c_sim::combat::trigger_need(w, &vals(w), &sim_spot(s))? {
            TriggerNeed::Target => Some("Kein Ziel auf dieser Seite"),
            TriggerNeed::Away => Some("Die Gruppen sind schon draußen"),
            _ => None,
        }
    }
}

/// Das Zahlziel der Anzeige als Sim-Typ (`kind` ist `shield`, `trigger` oder `banner`).
fn sim_spot(s: &CombatSpot) -> SimSpot {
    let kind = match s.kind.as_str() {
        "trigger" => SpotKind::Trigger,
        "banner" => SpotKind::Banner,
        "gate" => SpotKind::Gate,
        _ => SpotKind::Shield,
    };
    SimSpot {
        kind,
        side: s.side,
        x: s.x,
    }
}
