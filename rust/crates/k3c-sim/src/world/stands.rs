//! WD1.2 (B-1204): Waldstücke und die Rodungsregel. Bäume bilden ein Waldstück, bis eine größere Lichtung kommt
//! (Lücke über `CLEARING_GAP`, B-1484) oder der Hub. Markierbar sind nur die äußersten `OUTER` Bäume je Waldrand
//! (B-1505); fällt einer, rückt der nächste nach. Nie ein Baum mittendrin.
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
/// Markierbar sind nur die äußersten Bäume eines Waldstücks vom Rand aus, so viele je Seite (B-1455, B-1505).
/// Vorgabe; `markableEdgeTrees` in economy.json gilt (B-1550).
pub const OUTER: usize = 5;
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
    /// Die Bäume am Waldrand (die äußersten je Seite): nur sie dürfen markiert werden.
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
    let edge = usize::try_from(v.economy.markable_edge_trees)
        .ok()
        .filter(|n| *n > 0)
        .unwrap_or(OUTER);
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
        // eine Seite am Weltende ist kein Waldrand: dort kommt niemand heran
        let (left, right) = (start > CLEARING_GAP, end < w.level.width_units - CLEARING_GAP);
        let n = ids.len();
        let outer = ids
            .iter()
            .enumerate()
            .filter(|(k, _)| (left && *k < edge) || (right && *k + edge >= n))
            .map(|(_, id)| *id)
            .collect();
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
    st.outer.contains(&n.id)
}

#[cfg(test)]
#[path = "stands_tests.rs"]
mod stands_tests;
