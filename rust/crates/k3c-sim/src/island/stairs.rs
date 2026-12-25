//! Treppen in beide Richtungen (B-1385): Wird eine Treppe fertig, steht auf der Nachbarstufe die Gegentreppe. Im Spiel
//! löst das nur das Ereignis `built` aus: Eine später zerstörte Treppe bleibt weg, bis sie neu gebaut wird, nur ihre
//! Richtung fehlt. Der Dev-Bau meldet kein Ereignis und ruft `pair_stairs`.
//! Alle Stufen einer Insel entstehen gemeinsam, die Gegentreppe liegt danach wie jeder Platz im Spielstand der Stufe.
//! Nur mit den nativen Regeln (`WorldValues::native_rules`).

use super::Island;
use super::errand::built_stairs;
use crate::state::World;
use crate::unit::jobs::release_job;
use crate::world::vals;

/// Fertige Art, Gegenstück und Richtung der Nachbarstufe.
const PAIRS: [(&str, &str, i64); 2] = [("stairsDown", "stairsUp", 1), ("stairsUp", "stairsDown", -1)];

/// Nach den Stufenschritten: setzt zu jeder in diesem Takt fertigen Treppe die Gegentreppe.
pub(super) fn step_stairs(isl: &mut Island) {
    open_counterparts(isl, just_built);
}

/// Setzt zu jeder stehenden Treppe der Insel die Gegentreppe (nach dem Dev-Bau, `dev/build.rs`).
pub fn pair_stairs(isl: &mut Island) {
    open_counterparts(isl, |w, kind| built_stairs(w, kind).is_some());
}

fn open_counterparts(isl: &mut Island, ready: fn(&World, &str) -> bool) {
    if !isl.values().native_rules {
        return;
    }
    for i in 0..isl.stages.len() {
        for (kind, other, step) in PAIRS {
            if !ready(&isl.stages[i], kind) {
                continue;
            }
            if let Some(j) = isl.stage_by_depth(isl.stages[i].biome.depth + step) {
                open(&mut isl.stages[j], other);
            }
        }
    }
}

fn just_built(w: &World, kind: &str) -> bool {
    let is = |e: &crate::state::Event, key: &str, val: &str| e.get(key).and_then(|v| v.as_str()) == Some(val);
    w.events.iter().any(|e| is(e, "type", "built") && is(e, "kind", kind))
}

/// Stellt den Platz der Art `kind` fertig hin, unabhängig von Hub-Stufe und Zahlstand. Wer gerade daran baut, hört auf.
fn open(w: &mut World, kind: &str) {
    let Some(si) = w.sites.iter().position(|s| s.kind == kind && s.state != "built") else {
        return;
    };
    let hp = vals(w).buildings.get(kind).map_or(0.0, |b| b.hp);
    let id = w.sites[si].id;
    for ti in 0..w.troops.len() {
        if w.troops[ti]
            .job
            .as_ref()
            .is_some_and(|j| j.r#type == "build" && j.site_id == id)
        {
            release_job(w, ti);
        }
    }
    let s = &mut w.sites[si];
    s.state = "built".into();
    s.build_progress = 1.0;
    s.hp = hp;
    s.max_hp = hp;
    s.worker_id = None;
}

#[cfg(test)]
#[path = "stairs_tests.rs"]
mod stairs_tests;
