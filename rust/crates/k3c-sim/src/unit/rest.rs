//! Rast am Heilplatz (NW10.4, B-1398), nur native Regeln: Ohne Gefahr gehen verletzte Kämpfer in kleiner Zahl zum gebauten
//! Heilplatz ihrer Stufe und bleiben, bis sie gesund sind; verletzte Bürger tun es statt zu bummeln. Kein rng.

use super::escort::escorts;
use super::flee::enemy_within;
use super::spot::{Duty, Key, beside};
use super::warrior::is_fighter;
use crate::combat::troop_side;
use crate::state::common::{danger_for, sign};
use crate::state::island_ref::IslandRef;
use crate::state::{Troop, World, WorldValues};

/// So weit innerhalb des Heilkreises stehen die Ruhenden mindestens.
const RIM: f64 = 0.5;

/// Der gebaute Heilplatz, der `x` am nächsten liegt.
fn healer(w: &World, x: f64) -> Option<f64> {
    let built = w.sites.iter().filter(|s| s.kind == "healer" && s.state == "built");
    built
        .map(|s| s.x)
        .min_by(|a, b| (a - x).abs().total_cmp(&(b - x).abs()))
}

/// Anteil der Lebenspunkte.
fn health(t: &Troop) -> f64 {
    t.hp / t.max_hp.max(1.0)
}

/// Verletzt genug, um hinzugehen, oder schon dort und noch nicht gesund?
fn needs_rest(v: &WorldValues, t: &Troop) -> bool {
    t.hp < t.max_hp && (t.resting || health(t) < v.folk.rest_below)
}

/// Darf der Kämpfer `ti` jetzt ruhen? Ein Feind in Hörweite, bei ihm oder am Heilplatz, hält alle auf Posten.
fn is_free(w: &World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize) -> bool {
    let t = &w.troops[ti];
    let hearing = v.troops.get("peasant").map_or(0.0, |d| d.fetch_enemy_distance);
    let quiet = |x: f64| !enemy_within(w, x, hearing);
    let idle = t.group == 0 && t.job.is_none() && !t.shield_fetch && t.tower_id.is_none();
    idle && !danger_for(w, ti)
        && healer(w, t.x).is_some_and(|x| quiet(t.x) && quiet(x))
        && escorts(w, v, isl, t).is_none()
}

/// Bestimmt einmal je Takt, wer ruht (`Troop::resting`). Je Seite höchstens der Anteil `folk.restShare` ihrer Kämpfer,
/// mindestens einer: Wer schon ruht, bleibt; dann gehen die am stärksten Verletzten, bei Gleichstand die kleinere ID.
pub(super) fn choose(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>) {
    if !v.native_rules {
        return;
    }
    let mut rest = vec![false; w.troops.len()];
    for side in [-1.0, 1.0] {
        let (mut all, mut hurt) = (0, Vec::new());
        for (ti, t) in w.troops.iter().enumerate() {
            if !is_fighter(&v.troops, &t.kind) || troop_side(w, t) != side {
                continue;
            }
            all += 1;
            if needs_rest(v, t) && is_free(w, v, isl, ti) {
                hurt.push((!t.resting, health(t), t.id, ti));
            }
        }
        hurt.sort_unstable_by(|a, b| a.0.cmp(&b.0).then(a.1.total_cmp(&b.1)).then(a.2.cmp(&b.2)));
        let limit = (f64::from(all) * v.folk.rest_share).max(1.0) as usize;
        hurt.iter().take(limit).for_each(|h| rest[h.3] = true);
    }
    for (ti, t) in w.troops.iter_mut().enumerate() {
        t.resting = rest[ti] || (t.serving() && needs_rest(v, t));
    }
}

/// Der Platz der ruhenden Truppe `ti` im Heilkreis; `None`: Sie ruht nicht. Für Bürger gilt das nur ohne Arbeit und Gefahr.
pub(super) fn place(w: &mut World, v: &WorldValues, ti: usize) -> Option<f64> {
    if !w.troops[ti].resting {
        return None;
    }
    let x = healer(w, w.troops[ti].x)?;
    let radius = v.buildings.get("healer").map_or(0.0, |b| b.heal.radius_units);
    // zur Burg hin zuerst: Der Bauplatz selbst bleibt frei
    let want = x + sign(w.hub_x - x);
    Some(beside(w, ti, Key::new(Duty::Rest), want, (radius - 1.0 - RIM).max(0.0)))
}
