//! Angekündigte Flächen (B-1370): wo gleich ein Schlag trifft, wie breit und wie nah. Quellen sind das Ausholen der Gegner
//! (`Enemy::warn`), fliegende Splitter (`Projectile::ground`) und Flammenflächen vor dem ersten Schaden (`Hazard::warn_in`).
//! Alles folgt aus der Welt des Frames; gezeichnet wird in `painted_hazards` und im Papierschnitt in `paint`.

use std::collections::BTreeMap;
use std::sync::OnceLock;

use k3c_data::Source;
use k3c_data::enemies::{self, EnemyData};
use k3c_sim::boss::data::boss_by_id;
use k3c_sim::state::{Enemy, Projectile, World};

use super::hazards::bosses;

/// Eine angekündigte Fläche: trifft alles in `x` ± `r` (Units).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Zone {
    pub x: f64,
    pub r: f64,
    /// Fortschritt der Ankündigung: 0 = eben begonnen, 1 = jetzt
    pub k: f32,
}

/// Die Gegner aus data/enemies.json; nicht lesbare Daten meldet das Laden des Spiels.
fn foes() -> &'static BTreeMap<String, EnemyData> {
    static F: OnceLock<BTreeMap<String, EnemyData>> = OnceLock::new();
    F.get_or_init(|| {
        let raw = Source::from_env().read(enemies::FILE).unwrap_or_default();
        enemies::load(&raw).unwrap_or_default()
    })
}

/// Längste Ausholzeit der Fähigkeiten des Bosses `kind`: der Flammenspur (`trail`) bzw. aller übrigen (s).
fn boss_windup(kind: &str, trail: bool) -> f64 {
    boss_by_id(bosses(), kind).map_or(0.0, |b| {
        let phases = b.phases.iter().filter_map(|p| p.ability.as_ref());
        let own = phases
            .chain([&b.ability])
            .filter(|a| (a.r#type == "flameTrail") == trail);
        own.map(|a| a.windup_seconds).fold(0.0, k3c_det::fmax)
    })
}

/// Ausholzeit des Gegners `e` laut Daten (s).
fn windup_of(e: &Enemy) -> f64 {
    if e.boss {
        return boss_windup(&e.kind, false);
    }
    foes().get(&e.kind).map_or(0.0, |d| d.aoe.windup_seconds)
}

/// Fortschritt bei `left` Sekunden Rest von `total`; ohne bekannte Dauer steht die Fläche am Anfang.
#[allow(clippy::cast_possible_truncation)]
fn progress(left: f64, total: f64) -> f32 {
    if total <= 0.0 {
        return 0.0;
    }
    (1.0 - left / total).clamp(0.0, 1.0) as f32
}

/// Ob die Fläche des Splitters `p` schon als Warnung eines Gegners dasteht.
fn told(w: &World, p: &Projectile, x: f64) -> bool {
    let same = |e: &Enemy| {
        e.warn
            .as_ref()
            .is_some_and(|z| (z.x - x).abs() < 0.05 && (z.r - p.splash).abs() < 1e-6)
    };
    w.enemies.iter().any(same)
}

/// Alle angekündigten Flächen der Welt. `lag` sind die Sekunden, die das gezeichnete Bild dem Takt der Welt nachläuft.
pub fn zones(w: &World, lag: f64) -> impl Iterator<Item = Zone> + '_ {
    let zone = move |x: f64, r: f64, left: f64, total: f64| Zone {
        x,
        r,
        k: progress(left + lag, total),
    };
    let foes = w.enemies.iter().filter_map(move |e| {
        let z = e.warn.as_ref()?;
        Some(zone(z.x, z.r, z.r#in, windup_of(e)))
    });
    // Stirbt der Werfer im Flug, bleibt nur der Splitter als Quelle
    let shots = w.projectiles.iter().filter_map(move |p| {
        let g = p.ground.filter(|g| !told(w, p, g.x))?;
        Some(zone(g.x, p.splash, g.left, boss_windup(&p.cause, false)))
    });
    let fires = w.hazards.iter().filter(|h| h.warn_in > 0.0);
    let fires = fires.map(move |h| zone(h.x, h.radius, h.warn_in, boss_windup(&h.cause, true)));
    foes.chain(shots).chain(fires)
}

#[cfg(test)]
#[path = "warnzones_tests.rs"]
mod warnzones_tests;
