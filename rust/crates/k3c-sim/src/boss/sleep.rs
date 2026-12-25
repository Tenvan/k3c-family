//! Der freiwillige Endboss schläft wieder ein (B-1419, Entscheidung 🧑 2026-12-24, nur native Regeln): Ist `sleepSeconds` am
//! Stück kein Monarch mehr in der Nähe oder fällt die Burg der Stufe, geht er in seinen Bau zurück. Der nächste Besuch weckt
//! ihn mit vollem Leben. Es ist kein Sieg: keine Belohnung, kein Ereignis, kein rng außer dem Streuen getragener Münzen.

use super::endboss::EndbossFight;
use crate::portal::drop_loot;
use crate::state::World;

/// Zählt die Zeit, in der kein lebender Monarch näher als `sleepUnits` am freiwilligen Endboss ist; `true`: Er schläft jetzt
/// ein. Truppen zählen nicht. Wecken (`triggerUnits`) und Einschlafen liegen weit auseinander, darum pendelt nichts.
pub(super) fn step_quiet(w: &World, f: &mut EndbossFight, dt: f64) -> bool {
    let Some(b) = w.lair_boss.as_ref().filter(|b| b.lair.sleep_seconds > 0.0) else {
        return false;
    };
    let Some(boss) = w.enemies.iter().find(|e| e.id == f.boss_id && e.side && e.hp > 0.0) else {
        return false;
    };
    if monarch_near(w, boss.x, b.lair.sleep_units) {
        f.quiet = 0.0;
        return false;
    }
    f.quiet += dt;
    f.quiet >= b.lair.sleep_seconds
}

/// Ein lebender Monarch ist näher als `dist` an `x`, auch ohne Krone: Wer sie am Boss verliert, ist noch da. Geweckt
/// wird der Boss dagegen nur mit Krone (`player_near`).
pub(super) fn monarch_near(w: &World, x: f64, dist: f64) -> bool {
    w.players.iter().any(|p| !p.free && (p.x - x).abs() < dist)
}

/// Nimmt den freiwilligen Endboss samt Beschwörungen, Bodenflächen und Geschossen aus der Stufe. Krone, Ausrüstung und Gold,
/// die einer von ihnen trägt, fallen vorher; wer in diesem Takt schon besiegt ist, bleibt für `remove_dead_enemies`.
pub(super) fn fall_asleep(w: &mut World) {
    for ei in 0..w.enemies.len() {
        let e = &w.enemies[ei];
        if e.side && e.hp > 0.0 && (e.crown.is_some() || e.carried.is_some() || e.carried_gold > 0) {
            drop_loot(w, ei);
        }
    }
    w.enemies.retain(|e| !e.side || e.hp <= 0.0);
    if let Some(b) = w.lair_boss.as_ref() {
        w.hazards.retain(|h| h.cause != b.id);
        w.projectiles.retain(|p| p.cause != b.id);
    }
}
