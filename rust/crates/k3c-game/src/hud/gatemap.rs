//! B-1545: die Inselkarte der Schnellreise je Spieler. Bestätigen an einem Portal öffnet sie, links und rechts wählen das
//! Portal der Ebene, hoch und runter die Ebene, Bestätigen reist, B/Menu/Esc/Home schließt. Ziele und Preise kommen aus der
//! Session (`travel_map`), hier wird nichts gerechnet.

use k3c_sim::island::gate_travel::{GateMap, GateStop};

use crate::view::input::Action;

/// Der Zustand eines Spielers.
#[derive(Clone, Debug, Default)]
pub struct GateMenu {
    /// Offene Karte (frisch je Update).
    pub map: Option<GateMap>,
    pub cursor: usize,
    /// Nach dem Schließen bleibt die Eingabe verbraucht, bis die Zahltaste losgelassen ist.
    pub hold: bool,
    /// Zuletzt benutztes Ziel `(Tiefe, Ort)`, beim Öffnen vorgewählt.
    pub last: Option<(i64, f64)>,
}

/// Was ein Update auslöst.
#[derive(Clone, Debug, PartialEq)]
pub enum GateStep {
    None,
    Moved,
    Closed,
    Denied,
    Travel(i64, f64),
}

fn same(s: &GateStop, at: (i64, f64)) -> bool {
    s.depth == at.0 && (s.x - at.1).abs() < 0.01
}

impl GateMenu {
    /// Öffnet die Karte: vorgewählt ist das letzte Ziel, sonst das billigste.
    pub fn open(&mut self, map: GateMap) {
        let dests = || map.stops.iter().enumerate().filter(|(_, s)| !s.here);
        let last = self.last.and_then(|at| dests().find(|(_, s)| same(s, at)));
        let pick = last.or_else(|| dests().min_by_key(|(_, s)| s.price));
        self.cursor = pick.map_or(0, |(i, _)| i);
        self.map = Some(map);
    }

    /// Übernimmt den neuen Stand der Karte und behält die Wahl; ohne Karte schließt sie.
    pub fn refresh(&mut self, map: Option<GateMap>) {
        let picked = self.picked().map(|s| (s.depth, s.x));
        self.map = map;
        if let (Some(at), Some(m)) = (picked, self.map.as_ref()) {
            let i = m.stops.iter().position(|s| same(s, at));
            self.cursor = i.unwrap_or(0).min(m.stops.len().saturating_sub(1));
        }
    }

    pub fn picked(&self) -> Option<&GateStop> {
        self.map.as_ref()?.stops.get(self.cursor)
    }

    /// Wertet die Flanken eines Updates aus.
    pub fn step(&mut self, acts: &[Action]) -> GateStep {
        let mut out = GateStep::None;
        for a in acts {
            let Some(map) = self.map.as_ref() else { break };
            match a {
                Action::Back | Action::Menu | Action::Home => {
                    self.map = None;
                    return GateStep::Closed;
                }
                Action::Confirm => return self.confirm(),
                Action::Left | Action::Right | Action::Up | Action::Down => {
                    let next = neighbour(map, self.cursor, a);
                    if next != self.cursor {
                        (self.cursor, out) = (next, GateStep::Moved);
                    }
                }
                _ => {}
            }
        }
        out
    }

    fn confirm(&mut self) -> GateStep {
        let gold = self.map.as_ref().map_or(0, |m| m.gold);
        let Some(s) = self.picked().filter(|s| !s.here && s.price <= gold) else {
            return GateStep::Denied;
        };
        let to = (s.depth, s.x);
        (self.last, self.map) = (Some(to), None);
        GateStep::Travel(to.0, to.1)
    }
}

/// Das Nachbarziel: in der Ebene links oder rechts, sonst die nächste Ebene an der ähnlichsten Stelle. Die Liste ist nach
/// Ebene und Ort sortiert.
fn neighbour(map: &GateMap, at: usize, a: &Action) -> usize {
    let Some(cur) = map.stops.get(at) else { return 0 };
    let row = |d: i64| map.stops.iter().enumerate().filter(move |(_, s)| s.depth == d);
    let found = match a {
        Action::Left => row(cur.depth).filter(|(i, _)| *i < at).map(|(i, _)| i).next_back(),
        Action::Right => row(cur.depth).map(|(i, _)| i).find(|i| *i > at),
        _ => {
            let d = if *a == Action::Up { cur.depth - 1 } else { cur.depth + 1 };
            row(d)
                .min_by(|(_, s), (_, t)| (s.x - cur.x).abs().total_cmp(&(t.x - cur.x).abs()))
                .map(|(i, _)| i)
        }
    };
    found.unwrap_or(at)
}

#[cfg(test)]
#[path = "gatemap_tests.rs"]
mod gatemap_tests;
