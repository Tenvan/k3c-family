//! Welt-Reittiere (RU62.8, B-970, docs/rules/monarch.md § 7; Entscheidung 013: neue Mechanik nur in Rust, ohne Go-Orakel):
//! Eine Welt mit `features.mount` hat ein eigenes Reittier mit einer Stärke. Auf der Oberfläche jeder Insel steht
//! ein Gatter; wer dort `price` Münzen einwirft, reitet das Reittier bis zum Ende der Welt. Daten: data/mounts.json
//! (`k3c-data/mounts.rs`).
//!
//! Das gekaufte Reittier steht je Spieler (`Player::mount`, Katalog-ID; leer = Standard-Pferd) und im Spielstand
//! (`ISLAND_SAVE_VERSION` 11); das Gatter wird aus dem Insel-Seed berechnet (`k3c-rng`), nie gespeichert und ohne Eingriff
//! in den Level-Generator. `standard` und Welten ohne Eintrag haben weder Gatter noch Katalog (Verhalten wie heute).
//!
//! - `mod.rs`: Einschalten der Insel, Platz des Gatters, Tempo- und Sprintfaktor des Spielers.
//! - `buy.rs`: der Kauf am Gatter (Spielerschritt in `economy/players.rs`).
use std::sync::Arc;

use k3c_data::Data;
use k3c_rng::Rng;

use crate::island::Island;
use crate::state::mount_view::MountGate;
use crate::state::{World, WorldValues};

pub mod buy;

#[cfg(test)]
mod buy_tests;
#[cfg(test)]
mod gate_tests;
#[cfg(test)]
mod keep_tests;
#[cfg(test)]
mod save_tests;
#[cfg(test)]
mod stamina_tests;
#[cfg(test)]
mod testutil;

/// Abstand des Gatters zum Rand der Welt in Units.
pub const EDGE_MARGIN_UNITS: f64 = 10.0;

/// Tempofaktor und Sprintfaktor des Monarchen `pi`: die Werte seines gekauften Welt-Reittiers, sonst die des
/// Standard-Reittiers aus den Daten der Welt. Ein unbekanntes oder in dieser Stufe nicht geführtes Reittier zählt nicht.
pub fn mount_factors(w: &World, v: &WorldValues, pi: usize) -> (f64, f64) {
    let own = &w.players[pi].mount;
    if !own.is_empty()
        && let Some(e) = w.mounts_cfg.as_ref().and_then(|c| c.entry(own))
    {
        return (e.speed_factor, e.sprint_factor);
    }
    let m = crate::monarch::mount_of(v, pi);
    (m.speed_factor, m.sprint_factor)
}

/// Ausdauer des Galopps von Monarch `pi` (AU1, B-1228): Höchstwert (Reittier oder Vorgabe), Verbrauch, Aufladung,
/// Wiedereinstieg. Die Vorgabe gilt in jeder Welt, auch ohne eigenes Reittier (`World::stamina`).
pub fn stamina_of(w: &World, pi: usize) -> (f64, f64, f64, f64) {
    let s = &w.stamina;
    let max = w
        .mounts_cfg
        .as_ref()
        .and_then(|c| c.entry(&w.players[pi].mount))
        .map(|e| e.stamina_max)
        .filter(|m| *m > 0.0)
        .unwrap_or(s.max);
    (max, s.drain_per_sec, s.regen_per_sec, s.resume_at)
}

/// Langsamer (Units je Sekunde) steht das Pferd; so viel schneller erholt es sich dann auf Gras.
const GRAZE_SPEED: f64 = 0.1;
const GRAZE_FACTOR: f64 = 3.0;

/// Schritt der Ausdauer (AU1): Galopp (`gallop`) verbraucht, sonst lädt sie auf; leer sperrt den Galopp bis `resumeAt`.
/// Gibt zurück, ob der Galopp in diesem Schritt gilt (nicht gesperrt).
pub fn step_stamina(w: &mut World, pi: usize, gallop: bool, dt: f64) -> bool {
    let (max, drain, regen, resume) = stamina_of(w, pi);
    let grass = w.biome.depth == 0;
    let full_after = w.stamina.graze_full_seconds;
    let p = &mut w.players[pi];
    // B-1515: Im Stand auf Gras grast das Pferd und erholt sich schneller
    let grazing = grass && !gallop && p.vx.abs() < GRAZE_SPEED;
    p.graze_for = if grazing { p.graze_for + dt } else { 0.0 };
    // B-1547: wer lange genug grast, ist sofort wieder voll
    if full_after > 0.0 && p.graze_for >= full_after {
        p.stamina_used = 0.0;
        p.exhausted = false;
    }
    let regen = if grazing { regen * GRAZE_FACTOR } else { regen };
    let mut active = gallop && !p.exhausted;
    if active {
        p.stamina_used += drain * dt;
        if p.stamina_used >= max {
            p.stamina_used = max;
            p.exhausted = true;
        }
    } else {
        p.stamina_used = (p.stamina_used - regen * dt).max(0.0);
        if p.exhausted && max - p.stamina_used >= resume {
            p.exhausted = false;
        }
        active = false;
    }
    p.stamina_used = p.stamina_used.min(max);
    active
}

/// Der Ort des Gatters (Units): deterministisch aus Insel-Seed und Tiefe, mindestens `min_dist` vom Hub und
/// `EDGE_MARGIN_UNITS` vom Rand. Gibt es links und rechts vom Hub Platz, entscheidet die Länge der Streifen; passt keiner,
/// steht das Gatter am weiter entfernten Rand.
pub fn gate_x(seed: &str, depth: i64, width: f64, hub_x: f64, min_dist: f64) -> f64 {
    let (lo, hi) = (EDGE_MARGIN_UNITS, (width - EDGE_MARGIN_UNITS).max(EDGE_MARGIN_UNITS));
    let left = (hub_x - min_dist >= lo).then_some((lo, (hub_x - min_dist).min(hi)));
    let right = (hub_x + min_dist <= hi).then_some(((hub_x + min_dist).max(lo), hi));
    let len = |s: Option<(f64, f64)>| s.map_or(0.0, |(a, b)| (b - a).max(0.0));
    let total = len(left) + len(right);
    let mut rng = Rng::new(&format!("{seed}|mountGate|{depth}"));
    let r = rng.next();
    if total <= 0.0 {
        return match (left, right) {
            (Some((a, _)), _) => a,
            (_, Some((_, b))) => b,
            _ if (hub_x - lo).abs() >= (hi - hub_x).abs() => lo,
            _ => hi,
        };
    }
    let mut t = r * total;
    for (a, b) in [left, right].into_iter().flatten() {
        let l = (b - a).max(0.0);
        if t <= l {
            return a + t;
        }
        t -= l;
    }
    hi
}

/// So viel Platz bleibt hinter einer Mauer für das Lager frei (`island::houses`).
const STORAGE_ROOM: f64 = 14.0;

/// Der Platz des Gatters nahe `x`, an dem seine Reichweite `range` kein Zahlziel berührt (nur native Regeln, B-1391): Am
/// Gatter kauft die Zahltaste das Reittier, dort ließe sich sonst nichts bauen. Hinter jeder Mauer bleibt Platz fürs Lager.
fn clear_of_sites(w: &World, x: f64, range: f64, min_dist: f64) -> f64 {
    let reach = range + crate::world::vals(w).economy.pay_range_units;
    let taken: Vec<(f64, f64)> = (w.sites.iter())
        .map(|s| {
            let inside = if s.kind == "wall" { STORAGE_ROOM } else { reach };
            let (left, right) = if s.x < w.hub_x {
                (reach, inside)
            } else {
                (inside, reach)
            };
            (s.x - left, s.x + right)
        })
        .collect();
    let fits = |c: &f64| {
        let stage = EDGE_MARGIN_UNITS..=(w.width_units - EDGE_MARGIN_UNITS).max(EDGE_MARGIN_UNITS);
        let free = taken.iter().all(|(a, b)| *c <= *a || *c >= *b);
        free && stage.contains(c) && (c - w.hub_x).abs() >= min_dist
    };
    let ends = taken.iter().flat_map(|(a, b)| [*a, *b]);
    let near = std::iter::once(x).chain(ends).filter(fits);
    near.min_by(|a, b| (a - x).abs().total_cmp(&(b - x).abs())).unwrap_or(x)
}

impl Island {
    /// Rückt das Gatter von den Zahlzielen ab; Aufruf, wenn alle Plätze der Stufe stehen.
    pub fn clear_mount_gate(&mut self, data: &Data) {
        let min = data.mounts.mount_gate.min_hub_distance_units;
        for w in self.stages.iter_mut().filter(|w| crate::world::vals(w).native_rules) {
            if let Some(mut g) = w.mount_gate.take() {
                g.x = clear_of_sites(w, g.x, g.range, min);
                w.mount_gate = Some(g);
            }
        }
    }

    /// Schaltet die Welt-Reittiere der Insel ein (nur Welten mit `features.mount`; Aufruf beim Bauen der Insel): Katalog in alle
    /// Stufen, das Gatter in die Oberflächen-Stufe (Tiefe 0). Ohne Eintrag der Welt gilt nur die Ausdauer aus den Daten.
    pub fn enable_mounts(&mut self, data: &Data) {
        for w in &mut self.stages {
            w.stamina.clone_from(&data.mounts.stamina); // B-1388: in jeder Welt aus mounts.json, nicht aus dem Code
        }
        let Some(id) = self.world.features.mount.as_deref() else {
            return;
        };
        let Some(entry) = data.mounts.entry(id) else {
            return;
        };
        let cfg = Arc::new(data.mounts.clone());
        let gate = &data.mounts.mount_gate;
        let seed = self.seed.clone();
        for w in &mut self.stages {
            w.mounts_cfg = Some(Arc::clone(&cfg));
            if w.biome.depth == 0 {
                w.mount_gate = Some(MountGate {
                    x: gate_x(&seed, 0, w.width_units, w.hub_x, gate.min_hub_distance_units),
                    range: gate.range_units,
                    price: entry.price,
                    mount: entry.id.clone(),
                    sprite: entry.sprite.clone(),
                });
            }
        }
    }
}
