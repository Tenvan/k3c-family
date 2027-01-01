//! Fähigkeiten der Reittiere (B-1423): Jede wirkt nur beim Reiter dieses Tiers und nur mit nativen Regeln, Werte aus
//! data/mounts.json › `ability`. Erholung und Ausdauer rechnet `step_stamina`, das Tempo `mount_factors`; hier steht, was auf andere wirkt. Kein Zufall.
use k3c_data::mounts::{MountAbility, MountEntry};

use crate::crown::crowned;
use crate::enemies::BODY;
use crate::state::common::apply_damage;
use crate::state::mount_view::Ember;
use crate::state::{World, WorldValues};
use crate::world::vals;

/// Abstand der Treffer der Glut in Sekunden; ein Treffer je Takt wäre ein Ereignis je Takt.
const BURN_SECONDS: f64 = 0.5;

/// Die Werte des Tiers von Monarch `pi`, nur mit nativen Regeln. Tempo, Galopp und Ausdauer gelten auch ohne Krone: Wer sie
/// verliert, wird auf der Flucht nicht langsamer.
pub fn powers(w: &World, pi: usize) -> Option<&MountEntry> {
    let p = &w.players[pi];
    if p.mount.is_empty() || !vals(w).native_rules {
        return None;
    }
    w.mounts_cfg.as_ref()?.entry(&p.mount)
}

/// Die Fähigkeit, die Monarch `pi` durch sein Tier hat; ohne Krone ruht sie.
pub fn of(w: &World, pi: usize) -> Option<&MountAbility> {
    powers(w, pi).filter(|_| crowned(&w.players[pi]))?.ability.as_ref()
}

/// Um so viel schneller läuft das Tier von Monarch `pi` gerade (Reitwolf in der Nacht), sonst 1.
pub fn night_run(w: &World, pi: usize) -> f64 {
    match of(w, pi) {
        Some(MountAbility::NightRun { factor }) if w.cycle.phase == "night" => *factor,
        _ => 1.0,
    }
}

/// Steht `x` zwischen den Bäumen der Oberfläche?
pub fn in_forest(w: &World, x: f64) -> bool {
    let width = w.level.chunk_width_units;
    let mut chunks = w.level.chunks.iter();
    w.biome.depth == 0 && chunks.any(|c| c.kind == "forest" && (c.start_units..c.start_units + width).contains(&x))
}

/// Ein Takt aller Fähigkeiten, Reihenfolge der Spieler. Ohne Krone wirkt keine; auf der friedlichen Insel heilt nur das Einhorn.
pub fn step(w: &mut World, v: &WorldValues, dt: f64) {
    if !v.native_rules {
        return;
    }
    for pi in 0..w.players.len() {
        let p = &w.players[pi];
        if p.free {
            continue;
        }
        let (x, facing, gallops) = (p.x, p.facing as f64, p.galloping);
        match of(w, pi).cloned() {
            Some(MountAbility::Heal { per_second, range }) => heal(w, x, range, per_second * dt),
            Some(_) if w.peace => {}
            Some(MountAbility::Trample {
                damage,
                stun_seconds,
                range,
            }) if gallops => trample(w, x, range, damage, stun_seconds),
            Some(MountAbility::Chill { factor, seconds, range }) => chill(w, (x, facing), range, factor, seconds),
            Some(MountAbility::Embers {
                damage_per_second,
                seconds,
                radius,
            }) if gallops => lay_ember(
                w,
                Ember {
                    x,
                    radius,
                    damage_per_second,
                    seconds_left: seconds,
                },
            ),
            _ => {}
        }
    }
    step_embers(w, dt);
}

fn heal(w: &mut World, x: f64, range: f64, hp: f64) {
    let hurt = |t: &&mut crate::state::Troop| t.hp > 0.0 && t.hp < t.max_hp && !t.is_wild();
    for t in w.troops.iter_mut().filter(hurt).filter(|t| (t.x - x).abs() <= range) {
        t.hp = t.max_hp.min(t.hp + hp);
    }
}

/// Wirft Gegner um. Wer schon liegt, wird nicht noch einmal getroffen; ein Boss steht fest.
fn trample(w: &mut World, x: f64, range: f64, damage: f64, stun: f64) {
    for ei in 0..w.enemies.len() {
        let e = &mut w.enemies[ei];
        if e.hp > 0.0 && !e.boss && e.stun <= 0.0 && (e.x - x).abs() <= range {
            e.stun = stun;
            let id = e.id;
            apply_damage(w, id, damage);
        }
    }
}

/// Kalter Atem nach vorn; ein stärkeres Bremsen (Eiswand) bleibt.
fn chill(w: &mut World, (x, facing): (f64, f64), range: f64, factor: f64, seconds: f64) {
    for e in w.enemies.iter_mut().filter(|e| e.hp > 0.0) {
        let ahead = (e.x - x) * facing;
        if (-BODY..=range).contains(&ahead) && (e.slow_for <= 0.0 || factor <= e.slow) {
            let left = if e.slow == factor { e.slow_for } else { 0.0 };
            (e.slow, e.slow_for) = (factor, left.max(seconds));
        }
    }
}

/// Legt Glut unter den Reiter; liegt dort schon welche, brennt sie wieder so lange.
fn lay_ember(w: &mut World, new: Ember) {
    match w.embers.iter_mut().find(|e| (e.x - new.x).abs() < new.radius) {
        Some(e) => e.seconds_left = new.seconds_left,
        None => w.embers.push(new),
    }
}

/// Lässt die Glut altern und verbrennt Gegner darin; mehrere Stücke unter einem Gegner zählen einmal.
fn step_embers(w: &mut World, dt: f64) {
    if w.embers.is_empty() {
        w.ember_in = 0.0;
        return;
    }
    w.ember_in -= dt;
    if w.ember_in <= 0.0 {
        w.ember_in += BURN_SECONDS;
        for ei in 0..w.enemies.len() {
            let (id, x, hp) = (w.enemies[ei].id, w.enemies[ei].x, w.enemies[ei].hp);
            let hot = w.embers.iter().find(|e| (e.x - x).abs() <= e.radius);
            if let Some(damage) = hot.map(|e| e.damage_per_second * BURN_SECONDS)
                && hp > 0.0
                && !w.peace
            {
                apply_damage(w, id, damage);
            }
        }
    }
    w.embers.retain_mut(|e| {
        e.seconds_left -= dt;
        e.seconds_left > 0.0
    });
}
