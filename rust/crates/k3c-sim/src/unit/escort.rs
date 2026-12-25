//! Begleitschutz für den Endboss-Kampf (Port von `engine/sim/unit_escort.go`, B-647 Weg A): Der Endboss steht an seinem
//! Bau (speed 0), weit vom Hub, und kein Kämpfer erreichte ihn je; nur der Monarch konnte ihn schlagen. Solange der
//! Endboss kämpft und ein lebender Monarch näher als `lair.escortUnits` am Boss ist, verlassen die Kämpfer der Stufe
//! (Schützen, Krieger und ihre Elite) ihre Posten und marschieren zu ihm, die Schützen bis in ihre Reichweite, die Krieger
//! in den Nahkampf. Der Begleitschutz rastet ein, weil ein Monarch dem Boss sonst allein entgegenrennt und fällt, bevor
//! die Truppen ankommen; er endet mit dem Tod des Bosses. Kein rng.
//!
//! `escortCheck` (`boss::endboss::escort_check`) und `escort_post` lesen den Endboss-Kampf der Insel (`EndbossFight`,
//! RU15.2). Hier stehen `escort_post` und der Ort, an dem der Kämpfer den Boss angreift. Mit nativen Regeln stehen sie dort
//! nebeneinander und kämpfen schon auf dem Weg (`post::to_boss`, B-1396, B-1397).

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
pub(super) fn escort_boss(w: &World, isl: Option<&IslandRef>) -> Option<(i64, f64)> {
    let f = isl?.endboss.as_ref().filter(|f| f.home == isl.map_or(0, |i| i.stage))?;
    let boss = w.enemies.iter().find(|e| e.id == f.boss_id).or(f.parked.as_ref())?; // nach einem Burgfall liegt der Boss geparkt im Kampf
    let b = w.lair_boss.as_ref()?;
    if boss.hp <= 0.0 || b.lair.escort_units <= 0.0 || !f.escort {
        return None;
    }
    Some((boss.id, boss.x))
}

/// Go: `escortPost`: der Ort, an dem der Kämpfer `t` den Endboss angreift; `None` wie `escort_boss`.
pub fn escort_post(w: &World, v: &WorldValues, isl: Option<&IslandRef>, t: &Troop) -> Option<f64> {
    escort_boss(w, isl).map(|(_, x)| escort_post_at(w, v, t, x))
}
