//! HB1.4 (B-1187): An der Lichtung eines Landstreicher-Lagers stehen 2 bis 3 Wächter-Bäume (B-1498: nie im Lager selbst). Sind diese Bäume gefällt, ist das Lager zerstört;
//! an der Stelle bleibt nichts zurück (B-1448: Tavernen stehen nur im Hub). Bäume zählen nur in Biomen mit Holz als Hauptrohstoff (Wald). B-1392: Ebenso fällt ein Lager,
//! sobald es innerhalb einer fertigen Mauer liegt; unter Tage gibt es keine (`world::place_entities`).
//! Ohne Zufallsstrom: Zahl und Lage der Bäume folgen aus dem Ort des Lagers, die Sim-Würfel bleiben unberührt.

use serde_json::json;

use crate::state::common::{event, outer_wall, sign};
use crate::state::save::{HubSave, key};
use crate::state::{Camp, ResourceNode, World, WorldValues};
use crate::world::forest::CLEARING_RADIUS;
use crate::world::vals;

/// GUARD_RADIUS ist der Umkreis in Units, in dem die Wächter-Bäume eines Lagers stehen.
pub const GUARD_RADIUS: f64 = CLEARING_RADIUS + 3.0;
/// Höchstzahl der Wächter-Bäume je Lager; mindestens 2 stehen immer (`plant_camp_trees`).
pub const GUARD_MAX: usize = 3;
const GUARD_MIN: usize = 2;

fn wooded(w: &World, v: &WorldValues) -> bool {
    v.native_rules && w.biome.primary_resource == "wood"
}

fn live_trees_near(w: &World, x: f64) -> Vec<(f64, i64)> {
    let mut near: Vec<(f64, i64)> = w
        .nodes
        .iter()
        .filter(|n| n.kind == "tree" && !n.plant && !n.gone && (n.x - x).abs() <= GUARD_RADIUS)
        .map(|n| ((n.x - x).abs(), n.id))
        .collect();
    near.sort_by(|a, b| a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
    near
}

/// nearest_variant ist die Baumart des Level-Baums, der dem Lager am nächsten steht (sonst leer).
pub(crate) fn nearest_variant(w: &World, x: f64) -> String {
    w.nodes
        .iter()
        .filter(|n| n.kind == "tree" && !n.plant)
        .min_by(|a, b| (a.x - x).abs().total_cmp(&(b.x - x).abs()))
        .map(|n| n.variant.clone())
        .unwrap_or_default()
}

/// plant_camp_trees stellt neben jedes Lager im Wald so viele Bäume, dass mindestens 2 im Umkreis stehen (zählt
/// Bäume des Levels mit); Lage und Zahl (2 oder 3) kommen aus dem Ort des Lagers.
pub fn plant_camp_trees(w: &mut World, v: &WorldValues) {
    if !wooded(w, v) {
        return;
    }
    let xs: Vec<f64> = w.camps.iter().map(|c| c.x).collect();
    for x in xs {
        let want = GUARD_MIN + (x.abs() as i64 % 2) as usize;
        // nur Bäume in der Lichtung zählen: am Waldrand pflanzt das Lager seine Wächter selbst
        let inside = live_trees_near(w, x).iter().filter(|t| t.0 < CLEARING_RADIUS).count();
        let have = inside.min(GUARD_MAX);
        for i in have..want {
            let side = if i % 2 == 0 { -1.0 } else { 1.0 };
            let variant = nearest_variant(w, x);
            let id = w.new_id();
            w.nodes.push(ResourceNode {
                id,
                kind: "tree".into(),
                variant,
                x: x + side * (CLEARING_RADIUS + 0.9 * i as f64),
                ..ResourceNode::default()
            });
        }
    }
}

/// Liegt `x` zwischen der Burg und der äußersten gebauten Mauer seiner Seite?
fn inside_walls(w: &World, x: f64) -> bool {
    let from_hub = |at: f64| (at - w.hub_x).abs();
    outer_wall(w, sign(x - w.hub_x)).is_some_and(|wall| from_hub(wall.x) > from_hub(x))
}

/// step_native_rules wählt je Lager im Wald einmal seine Wächter-Bäume (die nächsten, höchstens `GUARD_MAX`) und zerstört
/// das Lager, sobald keiner mehr steht oder es innerhalb der Mauern liegt.
pub fn step_native_rules(w: &mut World, v: &WorldValues) {
    if !v.native_rules || w.camps.is_empty() {
        return;
    }
    let wooded = wooded(w, v);
    for ci in 0..w.camps.len() {
        if wooded && !w.camps[ci].armed {
            let x = w.camps[ci].x;
            let mut near: Vec<(f64, i64)> = (live_trees_near(w, x).into_iter().take(GUARD_MAX))
                .filter_map(|t| w.nodes.iter().find(|n| n.id == t.1).map(|n| (n.x, n.id)))
                .collect();
            near.sort_by(|a, b| a.0.total_cmp(&b.0));
            // B-1558: die beiden äußersten Bäume halten das Lager
            if near.len() > 2 {
                near.drain(1..near.len() - 1);
            }
            let guards: Vec<i64> = near.into_iter().map(|t| t.1).collect();
            w.camps[ci].guards = guards;
            w.camps[ci].armed = true;
        }
    }
    let camps = std::mem::take(&mut w.camps);
    let guarded = |c: &Camp| c.guards.iter().any(|g| w.nodes.iter().any(|n| n.id == *g));
    let (kept, lost): (Vec<_>, Vec<_>) = camps
        .into_iter()
        .partition(|c| (!wooded || guarded(c)) && !inside_walls(w, c.x));
    w.camps = kept;
    for c in lost {
        destroy_camp(w, c.x);
    }
}

/// Ein Lager im Spielstand, das Wächter verloren hat: sein Ort und die Orte der stehenden Bäume.
#[derive(Clone, Debug, Default, PartialEq, serde::Serialize, serde::Deserialize)]
#[serde(default)]
pub struct CampGuards {
    pub x: f64,
    pub trees: Vec<f64>,
}

/// B-1501: die Lager, denen Wächter fehlen; unversehrte wählen nach dem Laden wie im neuen Spiel.
pub(crate) fn save_guards(w: &World) -> Vec<CampGuards> {
    let standing = |id: &i64| w.nodes.iter().find(|n| n.id == *id && !n.gone);
    w.camps
        .iter()
        .filter(|c| c.armed && c.guards.iter().any(|g| standing(g).is_none()))
        .map(|c| CampGuards {
            x: c.x,
            trees: c.guards.iter().filter_map(standing).map(|n| n.x).collect(),
        })
        .collect()
}

/// destroy_camp meldet das Ende des Lagers und merkt es sich für den Spielstand.
fn destroy_camp(w: &mut World, x: f64) {
    w.events.push(event(json!({"type": "campDestroyed", "x": x})));
    w.camps_gone.push(x);
}

/// Beim Laden: Die gefallenen Lager des Stands kommen nicht wieder.
pub(crate) fn restore_fallen(w: &mut World, h: &HubSave) {
    if !vals(w).native_rules {
        return;
    }
    for saved in &h.camp_guards {
        let tree = |&x: &f64| {
            let found = w.nodes.iter().find(|n| n.kind == "tree" && key("", n.x) == key("", x));
            found.map(|n| n.id)
        };
        let guards: Vec<i64> = saved.trees.iter().filter_map(tree).collect();
        if let Some(c) = w.camps.iter_mut().find(|c| key("", c.x) == key("", saved.x)) {
            (c.guards, c.armed) = (guards, true);
        }
    }
    for &x in &h.camps_gone {
        if let Some(ci) = w.camps.iter().position(|c| key("", c.x) == key("", x)) {
            w.camps.remove(ci);
            w.camps_gone.push(x);
        }
    }
}
