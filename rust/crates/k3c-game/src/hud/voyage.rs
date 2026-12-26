//! Schiffsfahrt beim Inselwechsel (B-977, Port von `native/k3c-game/hud/voyage.go`). Die Karte der Fahrt ist dieselbe wie
//! am Hafen (`seekarte.rs`), gebaut aus der Route und der Fahrt (`view::voyage::Voyage`): abgeschlossen und Ziel ist, was
//! die Fahrt nennt, gewählt die Zielinsel, kein Cursor, das Schiff liegt an keiner Insel (es fährt). Reine Logik ohne
//! Zeichnen (`seachart_voyage.rs`); das HUD rechnet damit keine Regel.
//!
//! Abweichung von Go: `use` heißt `build` (Schlüsselwort); die Route wird wie in `SeaShown` als Zeiger auf den ersten
//! Eintrag und Länge verglichen.

use k3c_sim::state::{SwitchState, SwitchTarget};

use super::seekarte::SeaView;
use crate::view::frame::RouteIsland;
use crate::view::voyage::Voyage;

/// SeaSpot ist der Platz einer Insel auf der Karte: Etappen-Spalte `col`, Reihe `lane`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct SeaSpot {
    pub col: usize,
    pub lane: usize,
}

/// VoyageView ist die Karte der Fahrt samt dem Stand, aus dem sie gebaut ist (neu nur bei anderer Fahrt, Route oder
/// Sprache). `ok`: beide Inseln stehen auf der Karte.
#[derive(Debug, Default)]
pub struct VoyageView {
    pub sea: SeaView,
    pub sw: SwitchState,
    pub from: SeaSpot,
    pub to: SeaSpot,
    pub ok: bool,
    pub set: bool,
    lang: String,
    from_id: String,
    to_id: String,
    done: Vec<String>,
    /// Zeiger auf den ersten Eintrag der Route (0: keiner) und ihre Länge
    route: usize,
    route_n: usize,
}

/// route_id ist der Zeiger auf den ersten Eintrag der Route, 0 bei leerer Route.
fn route_id(route: &[RouteIsland]) -> usize {
    if route.is_empty() { 0 } else { route.as_ptr() as usize }
}

impl VoyageView {
    /// same: Die Karte ist aus dieser Fahrt gebaut.
    fn same(&self, lang: &str, route: &[RouteIsland], v: &Voyage) -> bool {
        self.set
            && self.lang == lang
            && self.from_id == v.from
            && self.to_id == v.to
            && self.done == v.done
            && self.route_n == route.len()
            && (route.is_empty() || self.route == route_id(route))
    }

    /// build baut die Karte der Fahrt `v` über die Inseln `route`, wenn sie sich geändert hat (Go: `use`); false: Start
    /// oder Ziel fehlt auf der Karte (keine Route, unbekannte Insel).
    pub fn build(&mut self, lang: &str, route: &[RouteIsland], v: &Voyage) -> bool {
        if self.same(lang, route, v) {
            return self.ok;
        }
        self.set = true;
        self.ok = false;
        self.lang.clear();
        self.lang.push_str(lang);
        self.from_id.clone_from(&v.from);
        self.to_id.clone_from(&v.to);
        self.route_n = route.len();
        self.done.clone_from(&v.done);
        self.route = 0;
        if route.is_empty() || v.from.is_empty() || v.to.is_empty() || v.from == v.to || !v.done.contains(&v.from) {
            return false;
        }
        self.route = route_id(route);
        self.sw.open = true;
        self.sw.choice.clone_from(&v.to);
        self.sw.completed.clone_from(&v.done);
        self.sw.targets = v
            .open
            .iter()
            .map(|id| SwitchTarget {
                id: id.clone(),
                ..SwitchTarget::default()
            })
            .collect();
        if !v.open.contains(&v.to) {
            self.sw.targets.push(SwitchTarget {
                id: v.to.clone(),
                ..SwitchTarget::default()
            });
        }
        self.sea.shown.set = false;
        self.sea.refresh(lang, "", Some(&self.sw), route);
        let (mut ok_from, mut ok_to) = (false, false);
        for (i, row) in self.sea.rows.iter_mut().enumerate() {
            for (j, nd) in row.nodes.iter_mut().enumerate() {
                nd.cursor = false;
                nd.pointed = false;
                nd.done_line.clear();
                nd.numbers.clear();
                nd.current = false;
                if nd.id == v.from {
                    self.from = SeaSpot { col: i, lane: j };
                    ok_from = true;
                } else if nd.id == v.to {
                    self.to = SeaSpot { col: i, lane: j };
                    ok_to = true;
                }
            }
        }
        self.ok = ok_from && ok_to;
        self.ok
    }
}
