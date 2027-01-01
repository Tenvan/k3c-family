//! Welt-Reittiere (RU62.8, B-970, B-1423, docs/rules/monarch.md § 7; Entscheidung 013: neue Mechanik nur in Rust, ohne
//! Go-Orakel, nur mit `WorldValues::native_rules`): Die Oberfläche jeder Insel und einzelne Tiefen haben ein Gatter mit einem
//! Tier; wer dort `price` Münzen einwirft, reitet es bis zum Ende der Welt. Daten: data/mounts.json (`k3c-data/mounts.rs`).
//!
//! Das gekaufte Reittier steht je Spieler (`Player::mount`, Katalog-ID; leer = Standard-Pferd) und im Spielstand
//! (`ISLAND_SAVE_VERSION` 11); das Gatter wird aus dem Insel-Seed berechnet (`k3c-rng`), nie gespeichert und ohne Eingriff
//! in den Level-Generator.
//!
//! - `mod.rs`: Tempo, Sprint und Ausdauer des Spielers.
//! - `gate.rs`: welches Tier wo steht.
//! - `ability.rs`: die Fähigkeiten der Tiere.
//! - `buy.rs`: der Kauf am Gatter (Spielerschritt in `economy/players.rs`).
use k3c_data::mounts::MountAbility;

use crate::state::{World, WorldValues};

pub mod ability;
pub mod buy;
mod gate;

#[cfg(test)]
mod ability_tests;
#[cfg(test)]
mod buy_tests;
#[cfg(test)]
mod gate_tests;
#[cfg(test)]
mod keep_tests;
#[cfg(test)]
mod places_tests;
#[cfg(test)]
mod save_tests;
#[cfg(test)]
mod stamina_tests;
#[cfg(test)]
mod testutil;

/// Tempofaktor und Sprintfaktor des Monarchen `pi`: die Werte seines gekauften Welt-Reittiers, sonst die des
/// Standard-Reittiers aus den Daten der Welt. Ein unbekanntes Reittier zählt nicht.
pub fn mount_factors(w: &World, v: &WorldValues, pi: usize) -> (f64, f64) {
    if let Some(e) = ability::powers(w, pi) {
        return (e.speed_factor * ability::night_run(w, pi), e.sprint_factor);
    }
    let m = crate::monarch::mount_of(v, pi);
    (m.speed_factor, m.sprint_factor)
}

/// Ausdauer des Galopps von Monarch `pi` (AU1, B-1228): Höchstwert (Reittier oder Vorgabe), Verbrauch, Aufladung,
/// Wiedereinstieg. Die Vorgabe gilt in jeder Welt, auch ohne eigenes Reittier (`World::stamina`).
pub fn stamina_of(w: &World, pi: usize) -> (f64, f64, f64, f64) {
    let s = &w.stamina;
    let max = ability::powers(w, pi)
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
    let (tireless, rest) = match ability::of(w, pi) {
        Some(MountAbility::TirelessNight {}) => (w.cycle.phase == "night", 1.0),
        Some(MountAbility::ForestRest { factor }) if ability::in_forest(w, w.players[pi].x) => (false, *factor),
        _ => (false, 1.0),
    };
    let (drain, regen) = (if tireless { 0.0 } else { drain }, regen * rest);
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
    p.exhausted &= !tireless;
    let mut active = gallop && !p.exhausted;
    if active {
        p.stamina_used += drain * dt;
        if p.stamina_used >= max && !tireless {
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
