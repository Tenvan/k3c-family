//! Wo die Lager stehen (B-1524, B-1525). Mit den nativen Regeln und `hub.json › campOffsetUnits` steht oben je genau
//! ein Lager links und rechts der Burg, in jedem Spiel an derselben Stelle; sonst dort, wo das Level es würfelt.
//! Ursache von B-1524: Der Generator wählt 1 bis 2 Camp-Chunks ohne Blick auf die Seite (`level_gen.rs › place_events`).

use k3c_level::types::Entity;

use crate::state::{Camp, World, WorldValues};
use crate::unit::arrivals::per_day;
use crate::unit::hammer::spawn_vagrant_with;

const CAMP: &str = "recruitCamp";

fn offset(v: &WorldValues) -> f64 {
    v.hub.camp_offset_units.unwrap_or(0.0)
}

fn fixed(w: &World, v: &WorldValues) -> bool {
    v.native_rules && w.biome.depth == 0 && offset(v) > 0.0
}

/// Gelten die Lager des Levels? Unter Tage gibt es mit den nativen Regeln keine (B-1532).
pub(crate) fn level_camps(w: &World, v: &WorldValues) -> bool {
    (w.biome.depth == 0 || !v.native_rules) && !fixed(w, v)
}

/// Stellt die festen Lager auf.
pub(crate) fn add_fixed_camps(w: &mut World, v: &WorldValues) {
    if fixed(w, v) {
        let off = offset(v);
        // Bild und Lichtung folgen den Level-Einträgen: die gewürfelten Lager weichen den festen
        w.level.entities.retain(|e| e.kind != CAMP);
        for x in [w.hub_x - off, w.hub_x + off] {
            w.level.entities.push(Entity {
                kind: CAMP.into(),
                x,
                variant: String::new(),
            });
            add_camp(w, v, x);
        }
    }
}

/// Ein Lager bei `x`; ohne Nachwuchs je Tag ist es gleich voll.
pub(crate) fn add_camp(w: &mut World, v: &WorldValues, x: f64) {
    let camp = &v.economy.recruit_camp;
    w.camps.push(Camp {
        x,
        respawn_in: camp.respawn_seconds,
        ..Camp::default()
    });
    if per_day(v) == 0 {
        for i in 0..camp.max_vagrants {
            spawn_vagrant_with(w, v, x, x + (i as f64 - 0.5) * 3.0);
        }
    }
}
