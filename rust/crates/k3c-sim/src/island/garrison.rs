//! B-1533, B-1556, nur native Regeln: Die Kämpfer verteilen sich gleichmäßig auf alle gebauten Mauern aller Ebenen, Krieger
//! und Schützen je für sich. Eine Seite ohne Tor (kein Portal mehr) braucht keine Besatzung. Höchstens einer je Art und
//! Sekunde, nie bei Gefahr; verschoben wird erst ab zwei Mann Unterschied, darum pendelt niemand. Kein rng.

use super::Island;
use super::crew::{MOVE_DOWN, MOVE_UP, reachable, target};
use super::watch::is_free;
use crate::combat::{is_soldier, troop_side};
use crate::state::common::{is_dangerous, outer_wall};
use crate::state::{Job, Troop, World};

/// Eine zu besetzende Mauer: Stufe und Seite.
type Post = (usize, f64);

fn posts(isl: &Island) -> Vec<Post> {
    let mut out = Vec::new();
    for (i, w) in isl.stages.iter().enumerate() {
        for side in [-1.0, 1.0] {
            let gate = w.portals.iter().any(|x| (x - w.hub_x) * side > 0.0);
            if gate && outer_wall(w, side).is_some() && reachable(isl, 0, i) {
                out.push((i, side));
            }
        }
    }
    out
}

/// Kämpfer der Art, die zur Burg gehören (kein Gefolge eines Monarchen).
fn counts_as(w: &World, t: &Troop, warrior: bool) -> bool {
    !t.serving() && !t.is_wild() && is_soldier(t) == warrior && !w.players.iter().any(|p| p.id == t.group)
}

/// Besatzung je Mauer; wer unterwegs ist, zählt an der schwächsten Mauer seines Ziels.
fn manned(isl: &Island, posts: &[Post], warrior: bool) -> Vec<i64> {
    let mut n = vec![0i64; posts.len()];
    for (i, w) in isl.stages.iter().enumerate() {
        for t in w
            .troops
            .iter()
            .filter(|t| counts_as(w, t, warrior) && target(t).is_none())
        {
            if let Some(k) = posts.iter().position(|p| *p == (i, troop_side(w, t))) {
                n[k] += 1;
            }
        }
    }
    for w in &isl.stages {
        for t in w.troops.iter().filter(|t| counts_as(w, t, warrior)) {
            let Some(to) = target(t) else { continue };
            if let Some(k) = (0..posts.len()).filter(|&k| posts[k].0 == to).min_by_key(|&k| n[k]) {
                n[k] += 1;
            }
        }
    }
    n
}

/// Wird der Kämpfer an keiner Mauer gebraucht? Auf einer Seite ohne Tor immer. Steht dort ein Tor ohne Mauer, hält er oben
/// die Lücke; unter Tage geht er, sobald die Stufe irgendwo eine Mauer hat (sonst bliebe die Wache bei den Arbeitern).
fn spare(isl: &Island, posts: &[Post], i: usize, t: &Troop) -> bool {
    let w = &isl.stages[i];
    let side = troop_side(w, t);
    let gate = w.portals.iter().any(|x| (x - w.hub_x) * side > 0.0);
    !gate || (i > 0 && posts.iter().any(|p| p.0 == i))
}

/// Wer gehen kann: zuerst, wer an keiner Mauer gebraucht wird, sonst einer von der vollsten; `to` ist die leerste.
fn pick(isl: &Island, posts: &[Post], n: &[i64], to: usize, warrior: bool) -> Option<(usize, usize)> {
    let at = |i: usize, t: &Troop| posts.iter().position(|p| *p == (i, troop_side(&isl.stages[i], t)));
    let mut best: Option<(i64, usize, usize)> = None;
    for (i, w) in isl.stages.iter().enumerate() {
        if is_dangerous(w) {
            continue;
        }
        for (ti, t) in w.troops.iter().enumerate() {
            if !counts_as(w, t, warrior) || !is_free(w, ti) || !reachable(isl, i, posts[to].0) {
                continue;
            }
            let surplus = at(i, t).map_or_else(|| if spare(isl, posts, i, t) { i64::MAX } else { 0 }, |k| n[k] - n[to]);
            if surplus >= 2 && best.is_none_or(|(s, _, _)| surplus > s) {
                best = Some((surplus, i, ti));
            }
        }
    }
    best.map(|(_, i, ti)| (i, ti))
}

/// Hat die Stufe eine Mauer zu besetzen? Dann ersetzt die Verteilung dort die Wache bei den Arbeitern (`watch`).
pub(super) fn covers(isl: &Island, stage: usize) -> bool {
    posts(isl).iter().any(|p| p.0 == stage)
}

/// Ein Schritt nach `crew::step_crew`.
pub(super) fn step_garrison(isl: &mut Island, dt: f64) {
    let time = isl.stages.first().map_or(0.0, |w| w.time);
    if !isl.values().native_rules || time.floor() == (time - dt).floor() {
        return;
    }
    let posts = posts(isl);
    for warrior in [true, false] {
        let n = manned(isl, &posts, warrior);
        // die leerste Mauer, bei Gleichstand die obere, linke
        let Some(to) = (0..posts.len()).min_by_key(|&k| n[k]) else {
            return;
        };
        let Some((i, ti)) = pick(isl, &posts, &n, to, warrior) else {
            continue;
        };
        let (stage, side) = posts[to];
        let w = &mut isl.stages[i];
        if stage == i {
            w.troops[ti].anchor_x = w.hub_x + side;
        } else {
            w.troops[ti].job = Some(Job {
                r#type: if i < stage { MOVE_DOWN } else { MOVE_UP }.into(),
                site_id: stage as i64,
                ..Job::default()
            });
        }
    }
}

#[cfg(test)]
#[path = "garrison_tests.rs"]
mod garrison_tests;
