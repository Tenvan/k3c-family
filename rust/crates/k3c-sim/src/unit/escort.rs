//! Begleitschutz für den Endboss-Kampf (Port von `engine/sim/unit_escort.go`, B-647 Weg A): Der Endboss steht an seinem
//! Bau (speed 0), weit vom Hub, und kein Kämpfer erreichte ihn je; nur der Monarch konnte ihn schlagen. Solange der
//! Endboss kämpft und ein lebender Monarch näher als `lair.escortUnits` am Boss ist, verlassen die Kämpfer der Stufe
//! (Schützen, Krieger und ihre Elite) ihre Posten und marschieren zu ihm, die Schützen bis in ihre Reichweite, die Krieger
//! in den Nahkampf. Der Begleitschutz rastet ein, weil ein Monarch dem Boss sonst allein entgegenrennt und fällt, bevor
//! die Truppen ankommen; er endet mit dem Tod des Bosses. Kein rng.
//!
//! `escortCheck` (`boss::endboss::escort_check`) und `escort_post` lesen den Endboss-Kampf der Insel (`EndbossFight`,
//! RU15.2). Hier stehen `escort_post` und der Ort, an dem der Kämpfer den Boss angreift. Mit nativen Regeln stehen sie dort
//! nebeneinander und kämpfen schon auf dem Weg (`post::to_boss`, B-1396, B-1397), eine Wache bleibt daheim, und das Geleit
//! endet, wenn die Monarchen weg sind (`escorts`, NW10.2).

use super::spot::Duty;
use crate::combat::retinue::lord;
use crate::combat::{is_soldier, squad_active, troop_side};
use crate::state::island_ref::IslandRef;
use crate::state::{Troop, World, WorldValues};

/// Der Ort, an dem der Kämpfer `t` den Endboss bei `boss_x` angreift (Ende von Go `escortPost`, nach den Prüfungen
/// „Kampf läuft, Boss lebt, Begleitschutz eingerastet“): die Truppen kommen von der Seite des Hubs.
pub fn escort_post_at(w: &World, v: &WorldValues, t: &Troop, boss_x: f64) -> f64 {
    let side = if w.hub_x < boss_x { -1.0 } else { 1.0 };
    let range = v.troops.get(t.data_kind()).map_or(0.0, |d| d.range);
    boss_x + side * (range * 0.8).max(1.0)
}

/// Der Endboss (ID und Ort), zu dem die Kämpfer der Stufe gerade marschieren; `None`, wenn kein Begleitschutz gilt (kein Kampf
/// in dieser Stufe, Boss tot, `escortUnits` 0 oder noch nicht eingerastet).
fn escort_boss(w: &World, isl: Option<&IslandRef>) -> Option<(i64, f64)> {
    let f = isl?.endboss.as_ref().filter(|f| f.home == isl.map_or(0, |i| i.stage))?;
    let boss = w.enemies.iter().find(|e| e.id == f.boss_id).or(f.parked.as_ref())?; // nach einem Burgfall liegt der Boss geparkt im Kampf
    let b = w.lair_boss.as_ref()?;
    if boss.hp <= 0.0 || b.lair.escort_units <= 0.0 || !f.escort {
        return None;
    }
    Some((boss.id, boss.x))
}

/// Der Endboss, zu dem gerade der Kämpfer `t` marschiert; `None` wie `escort_boss` und für alle, die nicht mitgehen.
pub(super) fn escorts(w: &World, v: &WorldValues, isl: Option<&IslandRef>, t: &Troop) -> Option<(i64, f64)> {
    escort_boss(w, isl).filter(|(_, x)| !v.native_rules || !stays(w, v, t, *x))
}

/// Wer trotz Geleit nicht zum Boss bei `boss_x` geht (NW10.2): Turmschützen, das Gefolge eines Monarchen, der selbst noch nicht
/// dort ist, und je Seite die Wache.
fn stays(w: &World, v: &WorldValues, t: &Troop, boss_x: f64) -> bool {
    if let Some(p) = lord(w, v, t) {
        let near = w.lair_boss.as_ref().map_or(0.0, |b| b.lair.notice_units);
        return (p.x - boss_x).abs() >= near;
    }
    (t.tower_id.is_some() && !marches(t)) || on_guard(w, v, t)
}

/// Ist `t` schon am Endboss oder auf dem Weg dorthin? Wird daheim ein Turm frei, kehrt er dafür nicht um.
fn marches(t: &Troop) -> bool {
    matches!(t.spot.key.duty, Duty::Boss | Duty::Halt)
}

/// Gehört `t` zur Wache? Das sind je Seite höchstens `folk.homeWarriors` und höchstens die Hälfte ihrer Krieger: wer noch
/// daheim ist, zuerst ohne Gruppe, dann nach ID. Nimmt eine Gruppe am Boss eine Wache auf, bleibt sie so trotzdem da. Wer
/// gerade angreift oder einem Monarchen folgt, ist keine.
fn on_guard(w: &World, v: &WorldValues, t: &Troop) -> bool {
    let fits = |o: &Troop| o.group == 0 || !squad_active(w, v, o);
    if !is_soldier(t) || !fits(t) {
        return false;
    }
    let key = |o: &Troop| (marches(o), o.group != 0, o.id);
    let (side, own) = (troop_side(w, t), key(t));
    let (mut all, mut before) = (0, 0);
    for o in w.troops.iter().filter(|o| is_soldier(o) && troop_side(w, o) == side) {
        all += 1;
        before += i64::from(key(o) < own && fits(o));
    }
    before < v.folk.home_warriors.min(all / 2)
}

/// Go: `escortPost`: der Ort, an dem der Kämpfer `t` den Endboss angreift; `None` wie `escorts`.
pub fn escort_post(w: &World, v: &WorldValues, isl: Option<&IslandRef>, t: &Troop) -> Option<f64> {
    escorts(w, v, isl, t).map(|(_, x)| escort_post_at(w, v, t, x))
}
