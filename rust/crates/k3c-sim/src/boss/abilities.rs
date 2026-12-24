//! Fähigkeiten der Minibosse von Eisenstollen und Kristallhöhle (Port von `engine/sim/boss_abilities.go`,
//! docs/rules/bosse.md § 1.1, K2.1b):
//! Flammenspur (`flame_trail`, Lava-Golem): Der Boss legt alle `interval_seconds` eine Bodenfläche an seinen Ort, solange
//! dort noch keine liegt (so entsteht die Spur beim Gehen, ein stehender Boss stapelt keine Flächen). Wer in einer
//! Fläche steht (Spieler, Truppen, Gebäude außer der Burg), nimmt einmal je Sekunde den Schaden einer Sekunde; die
//! Fläche läuft nach `duration_seconds` aus.
//! Splitter-Wurf (`shard_throw`, Splitter-Titan): Der Boss kämpft auf Reichweite (`range` aus den Daten, Verhalten wie
//! `ranged`); jeder Angriff ist ein Geschoss mit Splash, dessen Einschlag alle Ziele im Radius trifft.
//! Beides verbraucht kein rng.

use k3c_data::bosses::BossAbility;
use serde_json::json;

use crate::enemies::target::{TargetKind, blocking_wall, choose_target};
use crate::enemies::traits::aoe_targets;
use crate::enemies::windup::{EPS, announce, begin};
use crate::state::common::{apply_damage_by, event, sign};
use crate::state::links::{MERCHANT_ID, arrow_event, emit, is_on_tower, merchant_x, moon_damage, unit_x, values};
use crate::state::{AreaStrike, Enemy, GroundShot, Hazard, IslandRef, Projectile, World, WorldValues};

/// Go: `shardSpeed`: Tempo des Splitters in Units/s (wie die Geschosse der Fernkämpfer, enemies.go); die Anzeige
/// legt danach den Abwurf in die Geste.
pub const SHARD_SPEED: f64 = 20.0;
/// Spielraum beim Vergleich von Spielzeiten (die Uhr ist eine Summe der Takte).
const TIME_EPS: f64 = 1e-6;

/// Go: `armBoss`: stellt die Fähigkeit beim Erscheinen ein: Wartezeit bis zum ersten Einsatz; der Splitter-Wurf ist sofort
/// bereit und macht den Boss zum Fernkämpfer.
pub fn arm_boss(e: &mut Enemy, a: &BossAbility) {
    e.windup = None; // B-1370: ein Phasenwechsel mit neuer Fähigkeit verwirft das laufende Ausholen
    e.aoe_in = a.interval_seconds;
    if a.r#type == "shardThrow" {
        e.aoe_in = 0.0;
        e.traits = vec!["ranged".to_string()];
    }
}

/// Go: `flameTrail`: legt eine Fläche an den Ort des Bosses `ei`, wenn dort noch keine liegt.
pub fn flame_trail(w: &mut World, v: &WorldValues, ei: usize, a: &BossAbility) {
    let e = &mut w.enemies[ei];
    e.aoe_in = a.interval_seconds;
    let x = e.x;
    if w.hazards.iter().any(|h| (h.x - x).abs() < h.radius) {
        return;
    }
    let warn = if v.native_rules { a.windup_seconds } else { 0.0 };
    w.hazards.push(Hazard {
        x,
        radius: a.radius,
        damage_per_second: a.damage_per_second,
        seconds_left: a.duration_seconds,
        warn_in: warn,
        warn_until: w.time + warn,
        cause: w.enemies[ei].kind.clone(), // je Fläche eine Art; Flächen entstehen höchstens einmal je Intervall
        ..Hazard::default()
    });
    if warn > 0.0 {
        announce(w, ei, x, a.radius, warn, "flameTrail"); // der Boss bleibt nicht stehen
    }
}

/// Go: `shardThrow`: wirft einen Splitter auf das Ziel, das der Boss auch sonst wählen würde. Die Abklingzeit des
/// Angriffs läuft mit dem Intervall, damit der Boss keinen Angriff ohne Splash macht.
pub fn shard_throw(w: &mut World, v: &WorldValues, ei: usize, a: &BossAbility) {
    let e = &w.enemies[ei];
    let dir = match sign(w.hub_x - e.x) {
        0.0 => 1.0,
        d => d,
    };
    let wall = blocking_wall(w, e, dir);
    let Some(t) = choose_target(w, v, ei, dir, wall) else {
        return;
    };
    let e = &mut w.enemies[ei];
    e.aoe_in = a.interval_seconds;
    e.cooldown = a.interval_seconds;
    if v.native_rules && a.windup_seconds > 0.0 {
        begin(w, ei, AreaStrike::ShardThrow, t.x, a.radius, a.windup_seconds);
        if let Some(wu) = w.enemies[ei].windup.as_mut() {
            wu.target = t.id;
        }
        throw_if_due(w, ei);
        return;
    }
    let (x, damage, eid, cause) = (e.x, e.damage, e.id, e.kind.clone()); // ein Wurf je Intervall
    let p = Projectile {
        id: w.new_id(),
        x,
        target_id: t.id,
        team: "enemy".into(),
        damage: moon_damage(w, damage),
        speed: SHARD_SPEED,
        cause,
        splash: a.radius,
        ground: None,
    };
    arrow_event(w, &p, eid);
    w.projectiles.push(p);
}

/// B-1370: Wirft beim Ausholen den Splitter, sobald die Restzeit höchstens die Flugzeit ist; er schlägt damit genau am
/// Ende der Ausholzeit am angekündigten Ort ein.
pub(crate) fn throw_if_due(w: &mut World, ei: usize) {
    let e = &w.enemies[ei];
    let Some(wu) = e.windup.filter(|wu| wu.ability == AreaStrike::ShardThrow && !wu.thrown) else {
        return;
    };
    let dist = (wu.x - e.x).abs();
    if wu.left > dist / SHARD_SPEED + EPS {
        return;
    }
    let (x, damage, eid, cause) = (e.x, e.damage, e.id, e.kind.clone()); // ein Wurf je Intervall
    let p = Projectile {
        id: w.new_id(),
        x,
        target_id: wu.target,
        team: "enemy".into(),
        damage: moon_damage(w, damage),
        speed: if wu.left > 0.0 { dist / wu.left } else { SHARD_SPEED },
        cause,
        splash: wu.r,
        ground: Some(GroundShot {
            x: wu.x,
            left: wu.left,
            lands_at: w.time + wu.left,
            from: eid,
        }),
    };
    arrow_event(w, &p, eid);
    w.projectiles.push(p);
    if let Some(wu) = w.enemies[ei].windup.as_mut() {
        wu.thrown = true;
    }
}

/// B-1370: Takt eines Splitters auf den Boden; `false`: eingeschlagen. Er trifft alles, was dann im Radius steht.
pub(crate) fn step_ground_shot(w: &mut World, isl: Option<&IslandRef>, p: &mut Projectile) -> bool {
    let Some(g) = p.ground.as_mut() else {
        return true;
    };
    let left = g.lands_at - w.time;
    if left > TIME_EPS {
        g.left = left;
        p.x = g.x - sign(g.x - p.x) * p.speed * left;
        return true;
    }
    let x = g.x;
    let v = values(w);
    emit(w, "splash", event(json!({"x": unit_x(x), "r": p.splash})));
    for c in aoe_targets(w, &v, x, p.splash) {
        apply_damage_by(w, c.id, p.damage, &p.cause, isl);
    }
    // Händler und Turmschützen stehen nicht in `aoe_targets`, waren aber mögliche Ziele
    let at = if p.target_id == MERCHANT_ID {
        w.merchant.is_some().then(|| merchant_x(w, "buy"))
    } else {
        let archer = w.troops.iter().find(|t| t.id == p.target_id && is_on_tower(w, t));
        archer.map(|t| t.x)
    };
    if at.is_some_and(|at| (at - x).abs() <= p.splash) {
        apply_damage_by(w, p.target_id, p.damage, &p.cause, isl);
    }
    false
}

/// Go: `hitSplash`: Einschlag eines Geschosses mit Splash bei `x`: das Ziel und alle übrigen Ziele im Radius je einmal.
pub fn hit_splash(w: &mut World, isl: Option<&IslandRef>, p: &Projectile, x: f64) {
    let v = values(w);
    hit_splash_with(w, &v, isl, p, x);
}

/// `hit_splash` mit bereits geholtem Wertesatz.
pub fn hit_splash_with(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, p: &Projectile, x: f64) {
    apply_damage_by(w, p.target_id, p.damage, &p.cause, isl);
    for c in aoe_targets(w, v, x, p.splash) {
        if c.id != p.target_id {
            apply_damage_by(w, c.id, p.damage, &p.cause, isl);
        }
    }
}

/// Go: `stepHazards`: lässt die Flächen auslaufen und zieht allen Zielen darin einmal je Sekunde den Schaden einer
/// Sekunde ab (wie Lava, world_lava.go); ausgelaufene Flächen fallen in Listen-Reihenfolge heraus.
pub fn step_hazards(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, dt: f64) {
    if w.hazards.is_empty() {
        return;
    }
    let mut hazards = std::mem::take(&mut w.hazards); // burn braucht die Welt, aber nicht die Flächenliste
    hazards.retain_mut(|h| {
        if h.warn_in > 0.0 {
            let left = h.warn_until - w.time;
            if left > TIME_EPS {
                h.warn_in = left;
                return true; // angekündigt, schadet noch nicht (B-1370)
            }
            h.warn_in = 0.0;
        }
        h.seconds_left -= dt;
        if h.seconds_left <= 0.0 {
            return false;
        }
        h.tick_in -= dt;
        if h.tick_in <= 0.0 {
            h.tick_in += 1.0;
            burn(w, v, isl, h);
        }
        true
    });
    w.hazards = hazards;
}

/// Go: `burn`: Schaden an allen Zielen der Fläche außer der Burg und getrennten Monarchen.
fn burn(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, h: &Hazard) {
    for c in aoe_targets(w, v, h.x, h.radius) {
        if c.kind == TargetKind::Castle || c.player.is_some_and(|pi| w.players[pi].free) {
            continue;
        }
        apply_damage_by(w, c.id, h.damage_per_second, &h.cause, isl);
    }
}
