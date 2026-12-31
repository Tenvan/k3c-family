//! HB1.5 (B-1188): Neue Spiele starten am Hafen, und der ganze Hafen-Chunk ist von Bäumen bewachsen, die gerodet werden
//! wollen. Nur mit den nativen Regeln (`WorldValues::native_rules`). Wo der Hafen steht, sagt allein die Insel in der
//! Welt-Datei (`plannedChunks`, B-1584).

use k3c_level::level::HARBOR_KIND;

use crate::state::{ResourceNode, World, WorldValues};

/// TREES_PER_UNIT ist die Baumdichte im Hafen-Chunk (Bäume je Unit; `0` = kahl).
pub const TREES_PER_UNIT: f64 = 0.8;
/// START_GAP ist der freie Streifen um den Steg in Units, in dem die Monarchen starten.
pub const START_GAP: f64 = 5.0;
/// SITE_GAP ist der freie Streifen um jeden Bauplatz im Hafen-Chunk.
const SITE_GAP: f64 = 1.0;

/// harbor_x ist die Mitte des Hafens der Stufe.
pub fn harbor_x(w: &World) -> Option<f64> {
    w.level.entities.iter().find(|e| e.kind == HARBOR_KIND).map(|e| e.x)
}

/// plant_harbor_trees bewächst den Hafen-Chunk (bis auf den Startstreifen am Steg) mit Bäumen.
pub fn plant_harbor_trees(w: &mut World, v: &WorldValues) {
    let Some(hx) = harbor_x(w) else {
        return;
    };
    if !v.native_rules || TREES_PER_UNIT <= 0.0 {
        return;
    }
    let half = w.biome.chunk_width_units / 2.0;
    let step = 1.0 / TREES_PER_UNIT;
    let mut dx = -half + step / 2.0;
    while dx < half {
        let x = hx + dx;
        let on_site = w.sites.iter().any(|s| (s.x - x).abs() < SITE_GAP);
        if dx.abs() > START_GAP.max(crate::world::forest::CLEARING_RADIUS) && !on_site {
            let variant = crate::unit::camp_guard::nearest_variant(w, hx + dx);
            let id = w.new_id();
            w.nodes.push(ResourceNode {
                id,
                kind: "tree".into(),
                variant,
                x: hx + dx,
                ..ResourceNode::default()
            });
        }
        dx += step;
    }
}

/// start_x ist der Startplatz eines neuen Monarchen am Steg (je Spieler-Index zu einer Seite), `None` ohne Hafen.
pub fn start_x(w: &World, v: &WorldValues, index: i64) -> Option<f64> {
    if !v.native_rules {
        return None;
    }
    harbor_x(w).map(|x| x + if index % 2 != 0 { 3.0 } else { -3.0 })
}
