//! „Mir nach!“ (NW10.1, B-1398): In Welten mit `groups` und nativen Regeln steht neben dem Horn ein Banner. Wer es bezahlt,
//! nimmt freie Kämpfer der Seite als Gefolge mit; ihr `Troop::group` ist dann die ID des Monarchen statt eines Führers (IDs
//! sind je Welt eindeutig). Horn-Gruppen laufen unabhängig daneben. Kein rng.

use super::data::{CombatMode, combat_mode};
use super::spots::{CombatSpot, SpotKind, clear_of_sites};
use super::squad::return_banner;
use super::{is_soldier, player_by_id, troop_side};
use crate::island::errand::built_stairs;
use crate::state::common::outer_wall;
use crate::state::links::crowned;
use crate::state::{Player, Site, Troop, World, WorldValues};
use crate::unit::warrior::is_fighter;

/// Gelten Horn und Banner nebeneinander?
pub fn both(v: &WorldValues) -> bool {
    v.native_rules && combat_mode(v) == CombatMode::Groups
}

/// Der Monarch mit Banner, dem `t` folgt: im Trupp (general) oder im Gefolge (`both`).
pub fn lord<'a>(w: &'a World, v: &WorldValues, t: &Troop) -> Option<&'a Player> {
    if combat_mode(v) == CombatMode::Groups && !both(v) {
        return None;
    }
    player_by_id(w, t.group).filter(|p| p.banner != 0)
}

/// Die Banner-Zahlstelle der Seite: vom Horn `horn_x` aus weiter außen, Bauplätzen ausweichend.
pub fn banner_spot(w: &World, v: &WorldValues, wall: &Site, side: f64, horn_x: f64) -> CombatSpot {
    CombatSpot {
        kind: SpotKind::Banner,
        side: side as i64,
        x: clear_of_sites(w, v, wall, side, horn_x + side * v.folk.banner_offset_units),
    }
}

/// Kann `t` ins Gefolge der Seite `side`? Schildholer, Gruppen und Leute mit Auftrag nie.
fn is_free(w: &World, v: &WorldValues, t: &Troop, side: f64) -> bool {
    is_fighter(&v.troops, &t.kind) && t.group == 0 && !t.shield_fetch && t.job.is_none() && troop_side(w, t) == side
}

/// Hat die Seite mindestens einen freien Kämpfer?
pub fn any_free(w: &World, v: &WorldValues, side: f64) -> bool {
    w.troops.iter().any(|t| is_free(w, v, t, side))
}

/// Pflegt die Banner: ohne Krone oder zurück hinter dem Tor gehen sie an ihren Platz, sonst füllt sich das Gefolge. Das
/// Auflösen ohne Banner übernimmt `squad::step_groups`.
pub fn step_retinues(w: &mut World, v: &WorldValues) {
    for pi in 0..w.players.len() {
        if w.players[pi].banner == 0 {
            continue;
        }
        if !crowned(&w.players[pi]) || came_home(w, v, &w.players[pi]) {
            return_banner(w, pi);
            continue;
        }
        change_side(w, pi);
        let side = w.players[pi].banner as f64;
        // unterwegs und ohne Tor (unter Tage) läuft niemand einzeln hinterher
        if !w.players[pi].banner_out && outer_wall(w, side).is_some() && !fill(w, v, pi) {
            // ausgerückt erst, wenn das Gefolge steht: wer das Banner von außen kauft, bekommt es trotzdem (B-1553)
            w.players[pi].banner_out = is_out(w, v, &w.players[pi]);
        }
    }
}

/// So weit steht `p` außerhalb des äußersten Tors der Seite (negativ: dahinter); ohne Tor `None`.
fn beyond_wall(w: &World, p: &Player, side: f64) -> Option<f64> {
    outer_wall(w, side).map(|wall| (p.x - wall.x) * side)
}

/// Wieder daheim: nach dem Ausrücken sofort hinter dem Bannerplatz (B-1553). Vor dem Ausrücken nur hinter dem Tor und in
/// einer Stufe ohne gebaute Treppe (B-1453): sonst geht das Gefolge durch den Hof mit in die andere Ebene. Eine fehlende
/// Mauer entlässt niemanden.
fn came_home(w: &World, v: &WorldValues, p: &Player) -> bool {
    if p.banner_out {
        return beyond_spot(w, v, p).is_some_and(|d| d < 0.0);
    }
    let stairs = ["stairsDown", "stairsUp"].iter().any(|k| built_stairs(w, k).is_some());
    !stairs && beyond_wall(w, p, p.banner as f64).is_some_and(|d| d <= 0.0)
}

/// Reitet der Monarch durch das andere Tor hinaus, wechselt die Seite des Banners mit ihm.
fn change_side(w: &mut World, pi: usize) {
    let p = &w.players[pi];
    if !p.banner_out && beyond_wall(w, p, -p.banner as f64).is_some_and(|d| d > 0.0) {
        w.players[pi].banner = -w.players[pi].banner;
    }
}

/// So weit steht `p` jenseits der Banner-Zahlstelle seiner Seite (negativ: dahinter); ohne Tor `None`.
fn beyond_spot(w: &World, v: &WorldValues, p: &Player) -> Option<f64> {
    let side = p.banner as f64;
    outer_wall(w, side).map(|wall| {
        let horn_x = super::gate_spot_x(w, v, wall, side);
        (p.x - banner_spot(w, v, wall, side, horn_x).x) * side
    })
}

/// Ausgerückt ist der Monarch erst ein Stück jenseits der Banner-Zahlstelle; bis dahin darf er mit Gefolge in den Hof.
fn is_out(w: &World, v: &WorldValues, p: &Player) -> bool {
    beyond_spot(w, v, p).is_some_and(|d| d > v.folk.banner_out_units)
}

/// Ergänzt das Gefolge des Monarchen `pi`, je Art einen je Tick: Leute am Boden vor Turmschützen, dann die Nächsten am
/// Tor. `true`, wenn jemand dazukam.
fn fill(w: &mut World, v: &WorldValues, pi: usize) -> bool {
    let mut added = false;
    let c = &v.economy.combat;
    let (pid, side) = (w.players[pi].id, w.players[pi].banner as f64);
    let gate_x = outer_wall(w, side).map_or(w.hub_x, |s| s.x);
    for (soldiers, limit) in [(true, c.troop_soldiers), (false, c.troop_archers)] {
        let kind = |t: &&Troop| is_soldier(t) == soldiers;
        let count = w.troops.iter().filter(kind).filter(|t| t.group == pid).count();
        if count as i64 >= limit {
            continue;
        }
        let mut best: Option<(usize, (bool, f64))> = None;
        for (ti, t) in w.troops.iter().enumerate() {
            if is_soldier(t) != soldiers || !is_free(w, v, t, side) {
                continue;
            }
            let rank = (t.tower_id.is_some(), (t.x - gate_x).abs());
            if best.is_none_or(|(_, b)| rank < b) {
                best = Some((ti, rank));
            }
        }
        if let Some((ti, _)) = best {
            w.troops[ti].group = pid;
            w.troops[ti].tower_id = None;
            added = true;
        }
    }
    added
}
