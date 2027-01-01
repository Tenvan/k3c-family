//! Der Ninja (B-1431), nur native Regeln: Ein freier Krieger holt sich das Katana aus dem Ninja-Dojo (`fetch_katana`). Nachts wartet er allein hinter einem Baum oder Busch vor der äußersten Mauer seiner
//! Seite. Dort bemerkt ihn kein Gegner (`Troop::hidden`), nur Flächenschläge treffen ihn. Ist einer an ihm vorbei, schlägt er
//! von hinten zu; der erste Schlag ist härter und verrät ihn, danach nimmt er das nächste freie Versteck. Am Tag, verletzt,
//! auf Befehl oder ohne Versteck steht er wie ein Krieger. Werte: `ninja.ambush` in data/troops.json. Kein rng.
//!
//! Achtung Namen: Der Gegner „Schattenkrieger“ in Sengoku ist die Art `wolf` mit Ninja-Aussehen, das Bauwerk des Einsiedlers dort heißt `dojo`.

use serde_json::json;

use super::aim::is_target;
use super::escort::escorts;
use super::flee::hears_foe;
use super::hammer::sword_rack;
use super::melee::{blow, slash};
use super::spot::{Duty, GAP, Key, stand};
use super::warrior::equip;
use super::{ARRIVE, post, walk_to};
use crate::combat::{squad_stance, troop_side};
use crate::state::common::{apply_damage, event, is_dangerous, outer_wall};
use crate::state::island_ref::IslandRef;
use crate::state::{Enemy, Job, Site, Troop, World, WorldValues};
use crate::weather::flood::in_zone;
use crate::world::lava::off_lava;

/// Die Truppe und ihr Haus.
pub const NINJA: &str = "ninja";
pub const DOJO: &str = "ninjaDojo";

/// Was das Waffenhaus `kind` schmiedet: die Figur, die daraus wird, und das Produkt in `craftSeconds`.
pub fn blade_of(kind: &str) -> (&'static str, &'static str) {
    if kind == DOJO {
        (NINJA, "katana")
    } else {
        ("warrior", "sword")
    }
}

/// Der Auftrag eines Kriegers, der ein Katana holt: aus dem Regal (`site_id`) oder vom Boden (`drop_id`).
pub const FETCH_KATANA: &str = "fetchKatana";

/// Ist der Krieger `ti` frei: ohne Gruppe, Banner, Schild und Heldenplatz, nicht im Angriff, kein Feind in Hörweite?
fn is_free(w: &World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize) -> bool {
    let t = &w.troops[ti];
    let near = v.troops.get("peasant").map_or(0.0, |p| p.fetch_enemy_distance);
    let bound = t.group != 0 || t.leader || t.shield_fetch || t.attacking || t.sortie != 0.0 || !t.hero.is_empty();
    t.kind == "warrior" && !bound && !hears_foe(w, ti, near) && escorts(w, v, isl, t).is_none()
}

fn katana_job(t: &Troop) -> Option<&Job> {
    t.job.as_ref().filter(|j| j.r#type == FETCH_KATANA)
}

/// Schickt je Takt höchstens einen freien Krieger los, den nächsten, und nie mehr, als Katanas daliegen. Nicht nachts und
/// nicht während einer Welle.
pub(crate) fn call_warrior(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>) {
    let shelves = w
        .sites
        .iter()
        .filter(|s| s.kind == DOJO && s.state == "built" && s.swords > 0);
    let ground = w.drops.iter().filter(|d| d.kind == NINJA);
    let all = shelves
        .map(|s| (s.id, 0, s.swords, s.x))
        .chain(ground.map(|d| (0, d.id, 1, d.x)));
    let on_way = |site: i64, drop: i64| {
        let same = |t: &&Troop| katana_job(t).is_some_and(|j| j.site_id == site && j.drop_id == drop);
        w.troops.iter().filter(same).count() as i64
    };
    let open = all.into_iter().find(|(site, drop, n, _)| on_way(*site, *drop) < *n);
    let Some((site_id, drop_id, _, x)) = open.filter(|_| v.native_rules && !is_dangerous(w)) else {
        return;
    };
    let free = (0..w.troops.len()).filter(|&ti| w.troops[ti].job.is_none() && is_free(w, v, isl, ti));
    let near = |ti: &usize| (w.troops[*ti].x - x).abs();
    if let Some(ti) = free.min_by(|a, b| near(a).total_cmp(&near(b))) {
        w.troops[ti].job = Some(Job {
            r#type: FETCH_KATANA.into(),
            site_id,
            drop_id,
            ..Job::default()
        });
    }
}

/// Der Weg des Kriegers `ti` zum Katana; `false`: Er hat keinen Auftrag (mehr). Mit dem Katana in der Hand wird er Ninja.
pub(super) fn fetch_katana(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize, dt: f64) -> bool {
    let Some((site_id, drop_id)) = katana_job(&w.troops[ti]).map(|j| (j.site_id, j.drop_id)) else {
        return false;
    };
    let shelf = w.site(site_id).filter(|s| s.state == "built" && s.swords > 0);
    let drop = w.drops.iter().position(|d| d.id == drop_id);
    let x = shelf.map(|s| s.x).or(drop.map(|di| w.drops[di].x));
    let Some(x) = x.filter(|_| !is_dangerous(w) && is_free(w, v, isl, ti)) else {
        w.troops[ti].job = None;
        return false;
    };
    if !walk_to(w, v, ti, x, dt) {
        return true;
    }
    if let Some(di) = drop {
        w.drops.remove(di);
    } else if let Some(s) = w.site_mut(site_id) {
        s.swords -= 1;
    }
    equip(w, v, ti, NINJA, 0);
    return_sword(w, v, x);
    true
}

/// Das Schwert des neuen Ninjas geht in das nächste Schwertregal mit Platz; sind alle voll, verfällt es. Ein Schwert, das
/// gerade bezahlt oder geschmiedet wird, belegt seinen Platz schon.
fn return_sword(w: &mut World, v: &WorldValues, x: f64) {
    let room = |s: &&mut Site| {
        let coming = i64::from(s.sword_done > 0.0) + i64::from(s.sword_paid_gold > 0);
        s.kind == "smithy" && s.state == "built" && s.swords + coming < sword_rack(v, &s.kind)
    };
    let racks = w.sites.iter_mut().filter(room);
    if let Some(s) = racks.min_by(|a, b| (a.x - x).abs().total_cmp(&(b.x - x).abs())) {
        s.swords += 1;
    }
}

/// Alles, wohinter sich jemand verstecken kann: Bäume und die Büsche des Levels.
fn covers(w: &World) -> impl Iterator<Item = f64> + '_ {
    let trees = w.nodes.iter().filter(|n| n.kind == "tree" && !n.gone).map(|n| n.x);
    trees.chain(w.level.entities.iter().filter(|e| e.kind == "bush").map(|e| e.x))
}

/// Liegt `x` kurz vor der Mauer bei `wall`, trocken und nicht in Lava?
fn in_reach(w: &World, v: &WorldValues, side: f64, wall: f64, x: f64) -> bool {
    let before = (x - wall) * side;
    let near = v.ambush.min_units <= before && before <= v.ambush.max_units;
    near && off_lava(w, x) && !in_zone(&w.flood_zones, x)
}

fn awake(e: &&Enemy) -> bool {
    e.hp > 0.0 && !e.fleeing
}

/// Ist zwischen `from` und `to` samt `quietUnits` davor und dahinter kein Gegner?
fn quiet(w: &World, v: &WorldValues, from: f64, to: f64) -> bool {
    let (lo, hi) = (from.min(to) - v.ambush.quiet_units, from.max(to) + v.ambush.quiet_units);
    !w.enemies.iter().filter(awake).any(|e| (lo..=hi).contains(&e.x))
}

/// Das freie Versteck, das der Truppe `ti` am nächsten liegt. Nie das bei `not`; mit `safe` nur auf einem Weg ohne Gegner.
fn search(w: &World, v: &WorldValues, ti: usize, not: Option<f64>, safe: bool) -> Option<f64> {
    let t = &w.troops[ti];
    let side = troop_side(w, t);
    let wall = outer_wall(w, side)?.x;
    let own = |o: &Troop| o.id != t.id && o.spot.key.duty == Duty::Hide;
    let taken = |x: f64| w.troops.iter().any(|o| own(o) && (o.spot.x - x).abs() < GAP);
    let mut best: Option<f64> = None;
    for x in covers(w) {
        let nearer = best.is_none_or(|b| (x - t.x).abs() < (b - t.x).abs());
        if nearer && not != Some(x) && in_reach(w, v, side, wall, x) && !taken(x) && (!safe || quiet(w, v, t.x, x)) {
            best = Some(x);
        }
    }
    best
}

/// Darf sich die Truppe `ti` jetzt verstecken: nachts, gesund und ohne Befehl?
fn may_hide(w: &World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize) -> bool {
    let t = &w.troops[ti];
    let fit = t.hp >= t.max_hp * v.ambush.hurt_below;
    let ready = t.kind == NINJA && w.cycle.phase == "night" && fit && !t.shield_fetch;
    ready && v.ambush.max_units > 0.0 && escorts(w, v, isl, t).is_none() && squad_stance(w, v, t).is_none()
}

/// Das Versteck der Truppe `ti`. Sie behält es, solange der Baum steht. `None`: Sie steht mit den anderen hinter der Mauer.
pub(super) fn hide(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize) -> Option<f64> {
    if !may_hide(w, v, isl, ti) {
        return None;
    }
    let t = &w.troops[ti];
    let (side, old) = (troop_side(w, t), t.spot);
    let wall = outer_wall(w, side)?.x;
    let keeps = old.key.duty == Duty::Hide && in_reach(w, v, side, wall, old.x) && covers(w).any(|x| x == old.x);
    let x = if keeps { old.x } else { search(w, v, ti, None, true)? };
    stand(&mut w.troops[ti], Key::at(Duty::Hide, x), x);
    Some(x)
}

/// Der nächste Gegner in Reichweite, der schon an der versteckten Truppe `t` vorbei ist.
fn passed(w: &World, v: &WorldValues, t: &Troop, reach: f64) -> Option<i64> {
    let side = troop_side(w, t);
    let behind = |e: &&Enemy| (t.x - e.x) * side >= 0.0 && (t.x - e.x) * side <= reach && is_target(w, v, e);
    let near = w.enemies.iter().filter(behind);
    near.min_by(|a, b| (a.x - t.x).abs().total_cmp(&(b.x - t.x).abs()).then(a.id.cmp(&b.id)))
        .map(|e| e.id)
}

/// Der erste Schlag aus dem Versteck. Er verrät die Truppe: Sie nimmt das nächste andere Versteck, ohne eines bleibt sie.
fn ambush(w: &mut World, v: &WorldValues, ti: usize) {
    let b = blow(w, v, &w.troops[ti]);
    let Some(id) = passed(w, v, &w.troops[ti], b.reach) else {
        return;
    };
    apply_damage(w, id, b.damage * v.ambush.strike_factor);
    let (tid, x, old) = (w.troops[ti].id, w.troops[ti].x, w.troops[ti].spot.x);
    w.events.push(event(json!({"type": "ambush", "id": tid, "x": x})));
    w.troops[ti].cooldown = b.pause;
    w.troops[ti].hidden = false;
    if let Some(x) = search(w, v, ti, Some(old), false) {
        stand(&mut w.troops[ti], Key::at(Duty::Hide, x), x);
    }
}

/// Der Schritt des Ninjas. Verschwinden kann er nur, wenn kein Gegner nah genug ist, um es zu sehen.
pub(super) fn step_ninja(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize, dt: f64) {
    post::go(w, v, isl, ti, dt);
    let t = &w.troops[ti];
    let there = t.spot.key.duty == Duty::Hide && (t.x - t.spot.x).abs() < ARRIVE;
    let hidden = there && (t.hidden || quiet(w, v, t.x, t.x));
    let t = &mut w.troops[ti];
    t.hidden = hidden;
    t.cooldown = (t.cooldown - dt).max(0.0);
    if t.cooldown > 0.0 {
        return;
    }
    if hidden {
        ambush(w, v, ti);
    } else {
        slash(w, v, ti);
    }
}

#[cfg(test)]
#[path = "ninja_tests.rs"]
mod ninja_tests;
