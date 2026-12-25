//! Die Ebenen der Tiefe im Ton (B-1351, B-1352): je Biom ein Musikstück, ein Klangteppich, der Hufschlag auf seinem Boden und
//! ein Raum, in dem Schläge und Zauber nachhallen. Dazu, was vor einem Wechsel der Ebene schon geladen sein muss.

use k3c_sim::state::World;
use k3c_sim::world::travel::exit_open;

use super::ambient::{HOOVES, LAYER_KEY, WIND};
use super::music::time_of_day;
use crate::view::frame::Frame;

/// Klang einer Ebene unter Tage.
#[derive(Debug, PartialEq, Eq)]
pub struct Level {
    /// `World::biome.id`, zugleich der Schlüssel des Raums in data/sounds.json › mischung › raeume
    pub biome: &'static str,
    pub music: &'static str,
    /// Schicht der Umgebung: Schlüssel und Slot
    pub carpet: (i64, &'static str),
    /// Hufschlag vom Schritt zum Galopp auf dem Boden der Ebene
    pub hooves: [&'static str; 3],
    /// Einzelklang, wenn ein Spieler hier ankommt
    pub arrival: &'static str,
}

/// Die Ebenen in der Reihenfolge ihrer Tiefe (1 = Höhle). Die Lage in der Liste ist auch die Nummer des Raums.
pub const LEVELS: [Level; 4] = [
    Level {
        biome: "cave",
        music: "music:tiefe:cave",
        carpet: (LAYER_KEY + 7, "ambient:tiefe:cave"),
        hooves: [
            "ambient:huf-schritt:cave",
            "ambient:huf-trab:cave",
            "ambient:huf-galopp:cave",
        ],
        arrival: "sfx:arrived:cave",
    },
    Level {
        biome: "mine",
        music: "music:tiefe:mine",
        carpet: (LAYER_KEY + 8, "ambient:tiefe:mine"),
        hooves: [
            "ambient:huf-schritt:mine",
            "ambient:huf-trab:mine",
            "ambient:huf-galopp:mine",
        ],
        arrival: "sfx:arrived:mine",
    },
    Level {
        biome: "ironhold",
        music: "music:tiefe:ironhold",
        carpet: (LAYER_KEY + 9, "ambient:tiefe:ironhold"),
        hooves: [
            "ambient:huf-schritt:ironhold",
            "ambient:huf-trab:ironhold",
            "ambient:huf-galopp:ironhold",
        ],
        arrival: "sfx:arrived:ironhold",
    },
    Level {
        biome: "crystal",
        music: "music:tiefe:crystal",
        carpet: (LAYER_KEY + 10, "ambient:tiefe:crystal"),
        hooves: [
            "ambient:huf-schritt:crystal",
            "ambient:huf-trab:crystal",
            "ambient:huf-galopp:crystal",
        ],
        arrival: "sfx:arrived:crystal",
    },
];

/// Die Ebene eines Bioms als Lage in `LEVELS`; ein unbekanntes Biom klingt wie seine Tiefe, die Oberfläche ist keine Ebene.
pub fn level_index(biome: &str, depth: i64) -> Option<usize> {
    if depth <= 0 {
        return None;
    }
    let by_name = LEVELS.iter().position(|l| l.biome == biome);
    by_name.or_else(|| usize::try_from(depth - 1).ok().map(|i| i.min(LEVELS.len() - 1)))
}

/// Die Ebene, in der die Welt liegt.
pub fn level_of(w: &World) -> Option<usize> {
    level_index(&w.biome.id, w.biome.depth)
}

/// Abstand zum Eingang oder zur Treppe in Units, ab dem die andere Ebene geladen wird: Vom Galopp bis zum Ende der zwei
/// Sekunden am Eingang bleiben so gut vier Sekunden.
const NEAR: f64 = 20.0;

/// Sammelt die Slots der Ebenen, vor deren Eingang ein Spieler steht: Beim Wechsel setzen sie dann ohne Lücke ein. Die Hufe
/// der eigenen Ebene bleiben immer dabei, damit jede Gangart sofort klingt.
pub fn ahead(f: &Frame, out: &mut Vec<&'static str>) {
    for s in &f.seats {
        let Some(m) = f.monarch(s.player) else { continue };
        let Some(w) = f.stage(s.stage).and_then(|st| st.world.as_deref()) else {
            continue;
        };
        if let Some(i) = level_of(w) {
            out.extend(LEVELS[i].hooves);
        }
        let near = |x: f64| (x - m.x).abs() <= NEAR;
        let stairs = |kind: &str| {
            let built = w.sites.iter().filter(|s| s.state == "built" && s.kind == kind);
            built.into_iter().any(|s| near(s.x))
        };
        let exit = exit_open(w) && w.level.entities.iter().any(|e| e.kind == "exit" && near(e.x));
        if exit || stairs("stairsDown") {
            load(w.biome.depth + 1, &w.cycle.phase, out);
        }
        if stairs("stairsUp") {
            load(w.biome.depth - 1, &w.cycle.phase, out);
        }
    }
}

fn load(depth: i64, phase: &str, out: &mut Vec<&'static str>) {
    let Ok(depth) = usize::try_from(depth) else { return };
    match depth.checked_sub(1) {
        None => {
            out.extend([time_of_day(phase).slot(), WIND.1]);
            out.extend(HOOVES);
        }
        Some(i) => {
            if let Some(l) = LEVELS.get(i) {
                out.extend([l.music, l.carpet.1]);
                out.extend(l.hooves);
            }
        }
    }
}

#[cfg(test)]
#[path = "depths_tests.rs"]
mod depths_tests;
