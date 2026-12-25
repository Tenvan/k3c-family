//! Zustands-Spiegel (Port von `engine/sim/world_state_mirror.go`): Boss-Phase, Warnkreis, Events der Nacht (und ihre
//! Ankündigung in der Dämmerung) und der Wechselpunkt der Insel stehen am Ende von `step_island` im Zustand der Stufe.
//! `WarnZone`, `ActiveEvent` und `SwitchState` stehen in `state/shared.rs`.
//!
//! Abweichung von Go: Die Insel steht nicht in der Stufe (Zustandsmodell, Entscheidung 4). `mirror_state` bekommt darum den
//! Index der Stufe und den laufenden Endboss-Kampf der Insel (Go: `w.island.endboss`); `mirror_switch` nimmt die Insel selbst.

use std::sync::Arc;

use super::links::event_active;
use super::vals;
use crate::boss::data::boss_by_id;
use crate::boss::endboss::{EndbossFight, boss_ability_of};
use crate::events::storm::{announced_at_dusk, takes_effect};
use crate::island::Island;
use crate::links::unit_x;
use crate::state::shared::{ActiveEvent, SwitchState, WarnZone, WorldValues};
use crate::state::{IslandRef, World};

/// Go: `mirrorState`: setzt Boss-Phase, Warnkreis und Nacht-Events der Stufe `stage` (Ende von `StepIsland`). `endboss` ist
/// der laufende Endboss-Kampf der Insel (`None` ohne Insel oder ohne Kampf).
pub fn mirror_state(w: &mut World, stage: usize, endboss: Option<&EndbossFight>) {
    let v = vals(w);
    for ei in 0..w.enemies.len() {
        if w.enemies[ei].boss {
            mirror_boss(w, &v, ei, stage, endboss);
        }
        if v.native_rules {
            w.enemies[ei].warn = announced(w, ei); // B-1370: nur während des Ausholens
        }
    }
    mirror_events(w, &v);
}

/// Die laufenden Nacht-Events, die in der Stufe wirken (B-1268), und in der Dämmerung die angekündigten Welt-Events.
fn mirror_events(w: &mut World, v: &WorldValues) {
    w.night_events.clear();
    w.dusk_events.clear();
    let seconds_left = w.cycle.seconds_left;
    for ev in &v.events {
        let active = event_active(w, ev) && takes_effect(w, &ev.id);
        if !active && !announced_at_dusk(w, ev) {
            continue;
        }
        let entry = ActiveEvent {
            id: ev.id.clone(),
            seconds_left,
        };
        if active {
            w.night_events.push(entry);
        } else {
            w.dusk_events.push(entry);
        }
    }
}

/// Go: `mirrorBoss`: Phase (ab 1, nur der laufende Endboss) und Warnkreis (nur bei der Fähigkeit `aoe`) des Gegners `ei`.
fn mirror_boss(w: &mut World, v: &Arc<WorldValues>, ei: usize, stage: usize, endboss: Option<&EndbossFight>) {
    let (id, kind, x, aoe_in) = {
        let e = &w.enemies[ei];
        (e.id, e.kind.clone(), e.x, e.aoe_in)
    };
    let phase = endboss
        .filter(|f| f.home == stage && f.boss_id == id)
        .map_or(0, |f| f.phase as i64 + 1);
    let mut warn = None;
    if let Some(b) = boss_by_id(&v.bosses, &kind) {
        // `boss_ability_of` liest die Phase aus der Insel; nur der Endboss braucht sie
        let isl = endboss.filter(|_| b.kind == "end").map(|f| IslandRef {
            endboss: Some(f.clone()),
            ..IslandRef::default()
        });
        let a = boss_ability_of(b, isl.as_ref());
        if a.r#type == "aoe" {
            warn = Some(WarnZone {
                x: unit_x(x),
                r: a.radius,
                r#in: aoe_in,
            });
        }
    }
    let e = &mut w.enemies[ei];
    e.phase = phase;
    e.warn = warn;
}

/// B-1370: die angekündigte Fläche des Gegners `ei`: sein fliegender Splitter, sonst sein Ausholen.
fn announced(w: &World, ei: usize) -> Option<WarnZone> {
    let e = &w.enemies[ei];
    let zone = |x: f64, r: f64, left: f64| WarnZone {
        x: unit_x(x),
        r,
        r#in: left,
    };
    let shot = w.projectiles.iter().filter(|_| e.boss).find_map(|p| {
        let g = p.ground.filter(|g| g.from == e.id)?;
        Some(zone(g.x, p.splash, g.left))
    });
    shot.or_else(|| e.windup.filter(|wu| !wu.thrown).map(|wu| zone(wu.x, wu.r, wu.left)))
}

/// Go: `mirrorSwitch`: setzt den Wechselzustand der Insel in allen Stufen (nach `step_island_switch`).
pub fn mirror_switch(isl: &mut Island) {
    let manual = isl.gate_open && isl.values().native_rules;
    let s = isl.gate_open.then(|| {
        let mut completed = isl.completed.clone();
        completed.push(isl.island_id.clone());
        SwitchState {
            open: true,
            progress: isl.switch_progress.min(1.0),
            ready: isl.switch_ready,
            targets: isl.targets(),
            // nativ zählt nur das bestätigte Ziel (B-1381)
            choice: if manual {
                isl.chosen.clone()
            } else {
                isl.chosen_target()
            },
            completed,
            manual,
            missing: manual && isl.someone_missing(),
        }
    });
    for w in &mut isl.stages {
        w.island_switch = s.clone();
    }
}
