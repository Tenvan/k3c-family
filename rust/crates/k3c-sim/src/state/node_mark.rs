//! Markieren von Ressourcen-Knoten (Port von `engine/sim/node_mark.go`).

use std::collections::BTreeMap;

use serde::Deserialize;

use super::links::{gather_of, values};
use super::save::key;
use super::{Player, ResourceNode, World, WorldValues};
use crate::world::vein::is_vein;

/// Go: `nodeMarkable`: Nimmt der Knoten gerade eine Markier-Münze? Sammelbar (Baum, Fels, Erz, Ader) und noch nicht markiert.
pub fn node_markable(w: &World, n: &ResourceNode) -> bool {
    let v = values(w);
    let ok = gather_of(&v, &n.kind).is_some();
    !n.marked && ok && crate::world::stands::tree_markable(w, &v, n) // WD1.2: Rodungsregel der Waldstücke
        && stone_slot_free(w, &v, n)
}

/// Stein-Knoten im Sinn der Markier-Grenze: alles Sammelbare außer Holz (Fels, Erz, Adern).
fn is_stone(v: &WorldValues, n: &ResourceNode) -> bool {
    gather_of(v, &n.kind).is_some_and(|g| g.resource != "wood")
}

/// B-1252: Je Stufe sind höchstens `maxMarkedStones` Stein-Knoten gleichzeitig markiert, für beide Spieler gemeinsam.
/// Adern zählen mit, bleiben aber für immer markiert; darum nehmen sie höchstens `maxMarkedStones - 1` Plätze, sonst
/// ließe sich der Fels, der eine Ader versperrt, nie mehr markieren.
fn stone_slot_free(w: &World, v: &WorldValues, n: &ResourceNode) -> bool {
    let max = v.max_marked_stones;
    if !v.native_rules || max <= 0 || !is_stone(v, n) {
        return true;
    }
    let marked = || w.nodes.iter().filter(|m| m.marked && !m.gone && is_stone(v, m));
    let veins = || marked().filter(|m| is_vein(v, m)).count();
    let below = |count: usize, limit: i64| i64::try_from(count).is_ok_and(|c| c < limit);
    below(marked().count(), max) && (!is_vein(v, n) || max == 1 || below(veins(), max - 1))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct EconomyFile {
    #[serde(rename = "maxMarkedStones", alias = "MaxMarkedStones")]
    max_marked_stones: i64,
}

/// Liest `maxMarkedStones` aus dem (übersteuerten) Inhalt von economy.json; 0 (keine Grenze), wenn das Feld fehlt.
pub fn read_max_marked_stones(economy_json: &str) -> Result<i64, String> {
    serde_json::from_str::<EconomyFile>(economy_json)
        .map(|f| f.max_marked_stones)
        .map_err(|e| format!("data/economy.json: {e}"))
}

/// Go: `markNode`: markiert einen Knoten und merkt den Spieler der letzten Markier-Münze.
pub fn mark_node(n: &mut ResourceNode, p: &Player) {
    n.marked = true;
    n.marked_by = Some(p.index);
}

/// Go: `markedByOf`: den Markierer je markiertem Knoten (`kind@x`) für den Spielstand; leer, wenn keiner bekannt ist.
pub fn marked_by_of(w: &World) -> BTreeMap<String, i64> {
    let mut out = BTreeMap::new();
    for n in &w.nodes {
        if let (true, Some(by)) = (n.marked, n.marked_by) {
            out.insert(key(&n.kind, n.x), by);
        }
    }
    out
}

/// Go: `applyMarkedBy`: setzt den gespeicherten Markierer eines markierten Knotens; fehlt er, bleibt er unbekannt.
pub fn apply_marked_by(n: &mut ResourceNode, saved: &BTreeMap<String, i64>) {
    if let Some(by) = saved.get(&key(&n.kind, n.x)).filter(|_| n.marked) {
        n.marked_by = Some(*by);
    }
}
