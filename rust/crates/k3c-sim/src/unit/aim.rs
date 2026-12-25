//! Zielwahl der Kämpfer (NW10.3, B-1398), nur native Regeln: erst der Kronendieb, dann Träger von Ausrüstung oder Gold, dann
//! der Nächste. Besiegte und Unverwundbare wählt niemand. Schützen verteilen ihre Pfeile auf mehrere Ziele. Kein rng.

use crate::enemies::traits::invulnerable_in;
use crate::state::{Enemy, World, WorldValues};

/// Je kleiner, desto eher das Ziel.
fn rank(e: &Enemy) -> u8 {
    match e {
        _ if e.crown.is_some() => 0,
        _ if e.carried.is_some() || e.carried_gold > 0 => 1,
        _ => 2,
    }
}

/// Zählt der Gegner als Ziel?
pub(super) fn is_target(w: &World, v: &WorldValues, e: &Enemy) -> bool {
    e.hp > 0.0 && !invulnerable_in(v, w.time, e)
}

/// Das Ziel eines Kämpfers, der `reach` Units weit wirkt: von sich aus oder von der Front seiner Reihe (`from`). Im gleichen
/// Rang geht vor, wen er selbst erreicht, dann der Nächste, dann die kleinere ID.
fn best<'a>(from: [f64; 2], reach: f64, enemies: impl Iterator<Item = &'a Enemy>) -> Option<(u8, i64, f64, i64)> {
    let mut best = None;
    for e in enemies {
        let dist = from.map(|x| (e.x - x).abs());
        let Some(place) = dist.iter().position(|d| *d <= reach) else {
            continue;
        };
        let key = (rank(e), place as i64, dist[place], e.id);
        if best.is_none_or(|b| key < b) {
            best = Some(key);
        }
    }
    best
}

/// Das Ziel eines Kriegers.
pub(super) fn strike(w: &World, v: &WorldValues, from: [f64; 2], reach: f64) -> Option<i64> {
    let targets = w.enemies.iter().filter(|e| is_target(w, v, e));
    best(from, reach, targets).map(|k| k.3)
}

/// Das Ziel eines Schützen: Wen die Pfeile, die schon zu ihm fliegen, besiegen, lässt er aus. Bleibt keiner übrig, schießt er
/// auf den Nächsten.
pub(super) fn shoot(w: &World, v: &WorldValues, from: [f64; 2], reach: f64) -> Option<i64> {
    let mut flying: Vec<(i64, f64)> = Vec::new(); // Schaden unterwegs je Ziel
    for p in w.projectiles.iter().filter(|p| p.team == "player") {
        match flying.iter_mut().find(|f| f.0 == p.target_id) {
            Some(f) => f.1 += p.damage,
            None => flying.push((p.target_id, p.damage)),
        }
    }
    let open = |e: &&Enemy| !flying.iter().any(|f| f.0 == e.id && f.1 >= e.hp);
    let targets = || w.enemies.iter().filter(|e| is_target(w, v, e));
    if let Some(k) = best(from, reach, targets().filter(open)) {
        return Some(k.3);
    }
    let near = |e: &Enemy| from.map(|x| (e.x - x).abs()).into_iter().fold(f64::INFINITY, f64::min);
    let rest = targets().filter(|e| near(e) <= reach);
    rest.min_by(|a, b| near(a).total_cmp(&near(b)).then(a.id.cmp(&b.id)))
        .map(|e| e.id)
}
