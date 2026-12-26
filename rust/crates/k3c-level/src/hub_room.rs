//! Platz für die Häuser im Hub (B-1437, nur mit den nativen Regeln, Go kennt ihn nicht): Turm und Mauer der ersten Zone
//! rücken je Seite hinter das äußerste Haus, gewürfelte Mauern und Türme, die dann davor stünden, hinter diese Mauer.
//! Ohne Zufall und nach dem Generator: Das übrige Level bleibt gleich, und `Layout::moved` nennt den alten Ort jedes
//! gerückten Platzes, damit alte Spielstände ihn finden.

use crate::level::HARBOR_KIND;
use crate::rules::Rules;
use crate::types::{Layout, MovedSite, WallSite};

/// Abstand von Turm und Mauer der ersten Zone zur Hub-Mitte auf einer Seite.
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct Ground {
    pub tower: f64,
    pub wall: f64,
}

/// Dinge des Levels, von denen jeder Bauplatz Abstand hält.
fn blocks(kind: &str) -> bool {
    matches!(kind, "portal" | "exit" | "chest" | "recruitCamp" | "lair")
        || kind == HARBOR_KIND
        || kind.ends_with("Vein")
}

/// Alles, wovon ein gerückter Platz Abstand hält. Auch die alten Orte der Plätze zählen: Kein neuer Ort ist der alte eines
/// anderen, sonst wäre ein gespeicherter Platz nicht eindeutig.
fn taken(l: &Layout) -> Vec<f64> {
    let things = l.entities.iter().filter(|e| blocks(&e.kind)).map(|e| e.x);
    let ruins = l.ruins.iter().map(|r| r.x);
    things.chain(ruins).chain(l.sites.iter().map(|s| s.x)).collect()
}

/// So weit außen darf ein Platz der Seite höchstens stehen: vor dem nächsten Portal, Ausgang oder Rand.
fn limit(l: &Layout, side: f64, margin: f64) -> f64 {
    let ends = l.entities.iter().filter(|e| e.kind == "portal" || e.kind == "exit");
    let ends = ends.map(|e| (e.x - l.hub_center_units) * side).filter(|d| *d > 0.0);
    ends.fold(l.width_units / 2.0, f64::min) - margin
}

fn lava_at(l: &Layout, x: f64) -> bool {
    let end = |start: f64| start + l.chunk_width_units;
    l.chunks
        .iter()
        .any(|c| c.kind == "lava" && x >= c.start_units && x < end(c.start_units))
}

/// Der feste Baugrund der ersten Zone (Mauer oder Turm), wie ihn der Generator setzt.
fn fixed(l: &Layout, s: &WallSite, rules: &Rules) -> bool {
    let p = &rules.site_placement;
    let at = if s.kind == "wall" {
        p.zone1_wall_units
    } else {
        p.zone1_tower_units
    };
    s.zone == 1 && matches!(s.kind.as_str(), "wall" | "tower") && s.x == l.hub_center_units + s.side as f64 * at
}

/// Der nächste freie Ort ab `from` nach außen; `None`, wenn die Seite voll ist.
fn next_free(l: &Layout, side: f64, from: f64, taken: &[f64], rules: &Rules) -> Option<f64> {
    let end = limit(l, side, rules.site_placement.edge_margin_units);
    let steps = (0..).map(|i| from + f64::from(i)).take_while(|d| *d < end);
    steps.map(|d| l.hub_center_units + side * d).find(|x| {
        let far = taken.iter().all(|t| (t - x).abs() >= rules.pay_gap_units);
        far && !lava_at(l, *x)
    })
}

fn move_to(l: &mut Layout, i: usize, x: f64) {
    let s = &mut l.sites[i];
    if s.x != x {
        l.moved.push(MovedSite {
            kind: s.kind.clone(),
            from: s.x,
            to: x,
        });
        s.x = x;
    }
}

/// `make_room` stellt die Mauer- und Turm-Plätze beider Seiten (links, rechts) hinter die Häuser.
pub fn make_room(l: &mut Layout, ground: [Ground; 2], rules: &Rules) {
    let mut taken = taken(l);
    for (side, g) in [-1.0, 1.0].into_iter().zip(ground) {
        let own: Vec<usize> = (0..l.sites.len()).filter(|&i| l.sites[i].side as f64 == side).collect();
        let (base, others): (Vec<usize>, Vec<usize>) = own.into_iter().partition(|&i| fixed(l, &l.sites[i], rules));
        for i in base {
            let at = if l.sites[i].kind == "wall" { g.wall } else { g.tower };
            let x = l.hub_center_units + side * at;
            move_to(l, i, x);
            taken.push(x);
        }
        let from = g.wall + rules.pay_gap_units;
        for i in others {
            if (l.sites[i].x - l.hub_center_units) * side >= from {
                continue;
            }
            if let Some(x) = next_free(l, side, from, &taken, rules) {
                move_to(l, i, x);
                taken.push(x);
            }
        }
    }
}

#[cfg(test)]
#[path = "hub_room_tests.rs"]
mod hub_room_tests;
