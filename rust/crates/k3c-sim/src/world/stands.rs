//! WD1.2 (B-1204): Waldstücke und die Rodungsregel. Bäume bilden ein Waldstück, bis eine größere Lichtung kommt
//! (Lücke über `CLEARING_GAP`, B-1484) oder der Hub. Je Seite eines Stücks sind höchstens `STAND_MARKS` Bäume zugleich
//! markiert; bei großen Stücken (ab `MIN_STAND_FRACTION` der Stufenbreite) nur die äußeren `OUTER` je Seite markierbar.
//! Nur mit nativen Regeln.

use crate::state::{ResourceNode, World, WorldValues};
use crate::world::forest::forest_active;

/// Ab dieser Lücke in Units trennt eine Lichtung den Wald; die erzeugten Lichtungen sind 12 Units breit.
pub const CLEARING_GAP: f64 = 8.0;

/// Größte Lücke in Units zwischen zwei Bäumen eines Waldstücks.
pub const STAND_GAP: f64 = 3.0;
/// Größte Lücke in Units innerhalb einer Baumreihe (etwa eine halbe Bildschirmbreite): Die Reihe zählt die Marken
/// (B-1455), eine Reihe kann mehrere Waldstücke umfassen.
pub const ROW_GAP: f64 = 20.0;
/// Zahl der markierbaren äußeren Bäume je Seite eines großen Waldstücks.
pub const OUTER: usize = 5;
/// Höchstzahl gleichzeitig markierter Bäume je Seite eines Waldstücks, für beide Spieler zusammen (B-1455, B-1484).
pub const STAND_MARKS: usize = 3;
/// Mindestlänge eines großen Waldstücks als Anteil der Stufenbreite.
pub const MIN_STAND_FRACTION: f64 = 0.25;

/// Ein Waldstück: Ausdehnung in x, ob groß, und die Bäume (IDs) von links nach rechts.
#[derive(Debug, Clone, PartialEq)]
pub struct Stand {
    pub start: f64,
    pub end: f64,
    pub big: bool,
    /// Alle stehenden Bäume des Stücks, nach x.
    pub trees: Vec<i64>,
    /// Die Bäume an Rand großer Stücke (die äußeren 5 je Seite); bei kleinen leer, dort zählt nur `STAND_MARKS`.
    pub outer: Vec<i64>,
}

/// Bäume, die zählen: stehend, nicht aus der Plantage.
fn live_trees(w: &World) -> Vec<&ResourceNode> {
    let mut t: Vec<&ResourceNode> = w
        .nodes
        .iter()
        .filter(|n| n.kind == "tree" && !n.plant && !n.gone)
        .collect();
    t.sort_by(|a, b| a.x.total_cmp(&b.x).then(a.id.cmp(&b.id)));
    t
}

/// Gehören die Nachbarbäume bei `a` und `b` zum selben Waldstück?
fn joined(w: &World, a: f64, b: f64) -> bool {
    b - a <= CLEARING_GAP && !(a < w.hub_x && w.hub_x < b)
}

/// Alle Waldstücke der Stufe (große und kleine Gruppen), nach x. Leer, wenn die Regel nicht gilt.
pub fn stands(w: &World, v: &WorldValues) -> Vec<Stand> {
    if !forest_active(w, v) {
        return Vec::new();
    }
    let min_len = w.level.width_units * MIN_STAND_FRACTION;
    let trees = live_trees(w);
    let mut out: Vec<Stand> = Vec::new();
    let mut i = 0;
    while i < trees.len() {
        let mut j = i;
        while j + 1 < trees.len() && joined(w, trees[j].x, trees[j + 1].x) {
            j += 1;
        }
        let ids: Vec<i64> = trees[i..=j].iter().map(|n| n.id).collect();
        let (start, end) = (trees[i].x, trees[j].x);
        let big = end - start >= min_len;
        let outer = if big {
            let n = ids.len();
            ids.iter()
                .enumerate()
                .filter(|(k, _)| *k < OUTER || *k + OUTER >= n)
                .map(|(_, id)| *id)
                .collect()
        } else {
            Vec::new()
        };
        out.push(Stand {
            start,
            end,
            big,
            trees: ids,
            outer,
        });
        i = j + 1;
    }
    out
}

/// Darf der Baum `n` gerade markiert werden (Regel dieses Moduls)? Bäume anderer Art und Plantage-Bäume: `true` (Aufrufer
/// prüft sie nicht hier).
pub fn tree_markable(w: &World, v: &WorldValues, n: &ResourceNode) -> bool {
    if n.kind != "tree" || n.plant || !forest_active(w, v) {
        return true;
    }
    let all = stands(w, v);
    let Some(st) = all.iter().find(|s| s.trees.contains(&n.id)) else {
        return true;
    };
    (!st.big || st.outer.contains(&n.id)) && marked_on_side(w, st, n.id) < STAND_MARKS
}

/// Zahl der markierten Bäume auf der Seite (linke oder rechte Hälfte) des Stücks, auf der der Baum `id` steht.
fn marked_on_side(w: &World, st: &Stand, id: i64) -> usize {
    let half = st.trees.len().div_ceil(2);
    let left = st.trees.iter().take(half).any(|t| *t == id);
    let side = if left { &st.trees[..half] } else { &st.trees[half..] };
    w.nodes.iter().filter(|n| n.marked && side.contains(&n.id)).count()
}

#[cfg(test)]
#[path = "stands_tests.rs"]
mod stands_tests;
