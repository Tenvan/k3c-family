//! Wo Kämpfer mit nativen Regeln stehen (B-1396) und wie sie zum Endboss kommen (B-1397): hinter der äußersten Mauer ihrer
//! Seite, im Trupp vor dem Ziel oder beim Monarchen, am Endboss oder auf dem Weg dorthin vor einem Gegner. Jeder dieser Orte
//! ist eine Reihe (`spot::Row`); ihre Front ist der Posten, den vor B-1396 alle teilten.

use super::archer::archer_reach;
use super::escort::{escort_post_at, escorts};
use super::sally::sally;
use super::spot::{Duty, GAP, Key, LOOSE, Row, in_row};
use super::walk::pace_to;
use super::{ARRIVE, cover, ninja, rest, walk_to};
use crate::combat::{is_soldier, squad_stance, troop_side};
use crate::enemies::BODY;
use crate::state::common::outer_wall;
use crate::state::island_ref::IslandRef;
use crate::state::{Troop, World, WorldValues};
use crate::world::lava::off_lava;

/// So weit hinter der Mauer beginnen Krieger und Schützen. An der Mauer selbst bleibt Platz für den, der sie repariert.
const SOLDIERS: f64 = 1.0;
pub(super) const ARCHERS: f64 = 2.0;
/// Posten ohne Mauer: Abstand zum Hub.
const OPEN: f64 = 10.0;

/// Läuft auf den Platz der Truppe `ti`, bei einem angekündigten Flächenschlag erst aus der Fläche (`cover`). Wer ein Schild holt, geht geradewegs zur Burg und belegt keinen.
pub(super) fn go(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize, dt: f64) {
    if let Some((x, factor)) = cover::escape(w, v, ti) {
        w.troops[ti].spot.live = true; // sein Platz bleibt ihm
        pace_to(w, v, ti, x, factor, dt);
        return;
    }
    let x = if let Some(x) = rest::place(w, v, ti).or_else(|| ninja::hide(w, v, isl, ti)) {
        x
    } else {
        match row(w, v, isl, ti) {
            Some(r) => in_row(w, ti, r),
            None => w.hub_x,
        }
    };
    let x = cover::stop_short(w, v, ti, x);
    walk_to(w, v, ti, x, dt);
}

/// Steht die Truppe `ti` gerade im Angriff oder beim Endboss? Dann verlässt der Schütze seinen Turm.
pub(super) fn away(w: &World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize) -> bool {
    let t = &w.troops[ti];
    escorts(w, v, isl, t).is_some() || t.shield_fetch || squad_stance(w, v, t).is_some()
}

fn row(w: &World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize) -> Option<Row> {
    let t = &w.troops[ti];
    if let Some((id, x)) = escorts(w, v, isl, t) {
        return Some(to_boss(w, v, t, id, x));
    }
    if t.shield_fetch {
        return None;
    }
    Some(squad(w, v, t).or_else(|| sally(w, v, t)).unwrap_or_else(|| gate(w, t)))
}

/// Die Reihe hinter der äußersten Mauer der eigenen Seite; sie wächst nach innen, über die Burg hinaus.
fn gate(w: &World, t: &Troop) -> Row {
    let side = troop_side(w, t);
    let start = if is_soldier(t) { SOLDIERS } else { ARCHERS };
    let (base, front) = match outer_wall(w, side) {
        Some(wall) if is_soldier(t) => (wall.x, wall.x),
        Some(wall) => (wall.x, wall.x - side * ARCHERS),
        None => (w.hub_x + side * (OPEN + SOLDIERS), w.hub_x + side * OPEN),
    };
    Row {
        key: Key {
            back: -side,
            ..Key::new(Duty::Gate)
        },
        base,
        start,
        front,
    }
}

/// Die Reihe des Trupps vor seinem Ziel oder beim Monarchen. Die Führer der Seite stehen vorn, denn von ihnen aus sucht die
/// Gruppe ihr Ziel (`squad_target`).
fn squad(w: &World, v: &WorldValues, t: &Troop) -> Option<Row> {
    let s = squad_stance(w, v, t)?;
    let ahead = |l: &&Troop| l.leader && l.sortie != 0.0 && l.sortie == -s.back;
    let before = if s.follows {
        GAP // der Erste steht frei neben dem Pferd des Monarchen
    } else if t.leader {
        0.0
    } else {
        w.troops.iter().filter(ahead).count() as f64 * (GAP + LOOSE)
    };
    Some(Row {
        key: Key {
            duty: if s.follows { Duty::Follow } else { Duty::Squad },
            back: s.back,
            of: t.group,
        },
        base: s.base,
        start: s.start + before,
        front: s.post(),
    })
}

/// Die Reihe am Endboss oder, solange unterwegs ein Gegner im Weg ist, davor (B-1397).
fn to_boss(w: &World, v: &WorldValues, t: &Troop, id: i64, boss_x: f64) -> Row {
    let post = escort_post_at(w, v, t, boss_x);
    let back = if post < boss_x { -1.0 } else { 1.0 };
    if let Some(front) = halt(w, v, t, (id, boss_x), -back) {
        return Row {
            key: Key {
                back,
                ..Key::at(Duty::Halt, front)
            },
            base: front,
            start: 0.0,
            front,
        };
    }
    Row {
        key: Key {
            back,
            ..Key::new(Duty::Boss)
        },
        base: boss_x,
        start: (post - boss_x).abs(),
        front: post,
    }
}

/// B-1397: der Ort, vor dem die Truppe auf dem Weg zum Endboss hält, weil von dort ein Gegner in ihrer Reichweite ist; `None`:
/// Sie geht weiter. Sie hält, wo sie gerade ist, oder schließt hinter dem nächsten auf, der vor ihr schon hält. Niemand läuft
/// einem Gegner nach: Verlässt er die Reichweite, geht es weiter zum Boss. Fliehende halten keinen auf.
fn halt(w: &World, v: &WorldValues, t: &Troop, (id, boss_x): (i64, f64), ahead: f64) -> Option<f64> {
    let reach = if is_soldier(t) {
        v.troops.get(t.data_kind()).map_or(0.0, |d| d.range) + BODY + 0.1
    } else {
        archer_reach(w, v, t)
    };
    let at_place = (t.x - t.spot.x).abs() < ARRIVE;
    if (boss_x - t.x).abs() <= reach || (t.spot.key.duty == Duty::Boss && at_place) {
        return None; // am Boss: kämpft dort wie bisher
    }
    let foe = |x: f64| {
        let stops = |e: &crate::state::Enemy| e.id != id && e.hp > 0.0 && !e.fleeing;
        w.enemies.iter().any(|e| (e.x - x).abs() <= reach && stops(e))
    };
    let held = Some(t.spot.front).filter(|f| t.spot.key.duty == Duty::Halt && foe(*f));
    let coming = !at_place && (t.spot.x - t.x) * ahead > 0.0;
    if held.is_some() && !coming {
        return held;
    }
    if foe(t.x) && off_lava(w, t.x) {
        return Some(t.x);
    }
    held.or_else(|| {
        let mut best: Option<f64> = None;
        for o in w.troops.iter().filter(|o| o.spot.key.duty == Duty::Halt) {
            let d = (o.spot.front - t.x) * ahead;
            let nearer = d > 0.0 && best.is_none_or(|b| d < (b - t.x) * ahead);
            if nearer && is_soldier(o) == is_soldier(t) && foe(o.spot.front) {
                best = Some(o.spot.front);
            }
        }
        best
    })
}
