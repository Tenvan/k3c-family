//! Abstand der Hub-Plätze nach der Breite der gemalten Häuser (B-1182, B-1437). `data/hub.json` bleibt, wie sie ist (die
//! eingefrorenen Vergleiche lesen sie roh); die Insel rückt ihre Plätze beim Anlegen je Tiefe nach außen, bis zwischen zwei
//! Häusern die Lücke aus `data/sizes.json › gemalteHaeuser` frei ist. Die Reihenfolge je Seite bleibt, das Lager steht als
//! letztes Haus. Treppen (Breite 0) bleiben stehen. Turm und Mauer der ersten Zone rücken je Seite hinter das äußerste
//! Haus (`ground`).

use std::cmp::Ordering;

use crate::hub::{HubData, HubSite};
use crate::sizes::SiteWidths;

/// Das Lager: steht hinter allen anderen Häusern seiner Seite, sein Versatz in der hub.json zählt nicht.
const STORAGE: &str = "storage";

/// Ob ein Platz auf der Stufe steht (Tiefe, tiefere Stufe).
pub type Stands<'a> = &'a dyn Fn(&HubSite) -> bool;

/// Turm und Mauer der ersten Zone einer Seite als Abstand zur Hub-Mitte.
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct Ground {
    pub tower: f64,
    pub wall: f64,
}

/// Breite einer Platzart in Units; unbekannte Arten gelten als Treppe (0, bleiben stehen).
fn width_of(w: &SiteWidths, kind: &str) -> f64 {
    w.widths.get(kind).copied().unwrap_or(0.0)
}

fn order(a: &HubSite, b: &HubSite) -> Ordering {
    let last = |s: &HubSite| s.kind == STORAGE;
    let far = a.offset_units.abs().total_cmp(&b.offset_units.abs());
    last(a).cmp(&last(b)).then(far)
}

/// Schiebt die Häuser einer Seite von der Burg nach außen. Ein Haus bleibt, wo es ist, wenn es schon genug Abstand hat.
fn spread_side(houses: &mut [&mut HubSite], w: &SiteWidths, side: f64) {
    houses.sort_by(|a, b| order(a, b));
    let mut edge = w.castle / 2.0;
    for s in houses {
        let half = width_of(w, &s.kind) / 2.0;
        let near = edge + w.gap + half;
        let at = if s.kind == STORAGE {
            near
        } else {
            s.offset_units.abs().max(near)
        };
        s.offset_units = side * at;
        edge = at + half;
    }
}

/// `spread` rückt die Häuser beider Seiten auseinander, die auf der Stufe stehen; die übrigen Plätze bleiben. `extra` ist
/// ein Haus, das nicht in der hub.json steht (Bauwerk des Einsiedlers), und rückt mit. Der Aufruf ist stabil: Ein zweiter
/// ändert nichts.
pub fn spread(h: &mut HubData, w: &SiteWidths, stands: Stands, mut extra: Option<&mut HubSite>) {
    for side in [-1.0, 1.0] {
        let own = h
            .sites
            .iter_mut()
            .chain(h.island_sites.iter_mut())
            .filter(|s| stands(s));
        let mut houses: Vec<&mut HubSite> = own
            .chain(extra.as_deref_mut())
            .filter(|s| s.offset_units * side > 0.0 && width_of(w, &s.kind) > 0.0)
            .collect();
        spread_side(&mut houses, w, side);
    }
}

/// Turm und Mauer der ersten Zone links und rechts: wie in der hub.json, aber hinter dem äußersten Haus der Seite.
pub fn ground(h: &HubData, w: &SiteWidths, stands: Stands) -> [Ground; 2] {
    let (tower, wall) = (width_of(w, "tower"), width_of(w, "wall"));
    let beside = (tower / 2.0 + w.gap + wall / 2.0).max(w.pay_gap);
    let p = &h.site_placement;
    [-1.0, 1.0].map(|side| {
        let sites = h.sites.iter().chain(&h.island_sites).filter(|s| stands(s));
        let edge = sites
            .filter(|s| s.offset_units * side > 0.0 && width_of(w, &s.kind) > 0.0)
            .map(|s| s.offset_units.abs() + width_of(w, &s.kind) / 2.0)
            .fold(w.castle / 2.0, f64::max);
        let at = p.zone1_tower_units.max(edge + w.gap + tower / 2.0);
        Ground {
            tower: at,
            wall: p.zone1_wall_units.max(at + beside),
        }
    })
}

#[cfg(test)]
#[path = "hub_layout_tests.rs"]
mod tests;
