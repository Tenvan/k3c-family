//! Deckung (NW10.4, B-1398), nur native Regeln: Kämpfer am Boden laufen aus einem angekündigten Flächenschlag (`Enemy::windup`)
//! hinaus und danach auf ihren Platz zurück; er bleibt ihnen solange. Wer es nicht schafft, wird getroffen. Kein rng.

use super::spot::{Duty, GAP, stage, yard};
use super::warrior::is_fighter;
use crate::state::common::sign;
use crate::state::{World, WorldValues};
use crate::world::lava::{lava_strips, off_lava};

type Area = (f64, f64);

/// Die angekündigten Flächen der Stufe samt Rand.
fn areas(w: &World, v: &WorldValues) -> Vec<Area> {
    let strikes = w.enemies.iter().filter(|e| e.hp > 0.0).filter_map(|e| e.windup);
    let wide = |r: f64| r + v.folk.cover_margin_units;
    strikes.map(|s| (s.x - wide(s.r), s.x + wide(s.r))).collect()
}

/// Die Fläche, in der `x` liegt, mit allen, die sie überlappen.
fn around(areas: &[Area], x: f64) -> Option<Area> {
    let mut all = *areas.iter().find(|a| a.0 < x && x < a.1)?;
    loop {
        let touch = areas.iter().filter(|a| a.0 < all.1 && all.0 < a.1);
        let next = touch.fold(all, |s, a| (s.0.min(a.0), s.1.max(a.1)));
        if next == all {
            return Some(all);
        }
        all = next;
    }
}

/// Bis hierhin kommt, wer von `from` nach `to` will, ohne den Hof zu verlassen (wer schon draußen ist, darf überall hin) und
/// ohne Lava zu betreten.
fn clip(w: &World, from: f64, to: f64) -> f64 {
    let (lo, hi) = yard(w);
    let to = if (lo..=hi).contains(&from) {
        to.clamp(lo, hi)
    } else {
        to
    };
    let dir = sign(to - from);
    let strips = lava_strips(w).map(|s| if dir > 0.0 { s.0 } else { s.1 });
    let ahead = strips.filter(|x| (x - from) * dir >= 0.0);
    ahead.fold(to, |to, x| if (to - x) * dir > 0.0 { x } else { to })
}

/// Der Rand der Fläche in Richtung `dir`.
fn edge(area: Area, dir: f64) -> f64 {
    if dir > 0.0 { area.1 } else { area.0 }
}

/// Kommt man von `from` aus der Fläche `area` in Richtung `dir` hinaus?
fn open(w: &World, from: f64, area: Area, dir: f64) -> bool {
    let rim = edge(area, dir);
    clip(w, from, rim) == rim && off_lava(w, rim)
}

/// Richtung zum näheren offenen Rand, bei gleichem Abstand zur Burg; `None`: kein Ausweg.
fn way_out(w: &World, x: f64, area: Area) -> Option<f64> {
    let (left, right) = (x - area.0, area.1 - x);
    let near = if (left - right).abs() < 1e-9 {
        if x > w.hub_x { -1.0 } else { 1.0 }
    } else {
        sign(left - right)
    };
    [near, -near].into_iter().find(|d| open(w, x, area, *d))
}

/// Der erste Platz ab `rim` in Richtung `dir`, der in keiner Fläche liegt und Abstand zu allen in `taken` hält; ist bis zum
/// Ende des Weges alles voll, stehen sie enger.
fn free_place(w: &World, areas: &[Area], taken: &[f64], rim: f64, dir: f64) -> f64 {
    let (lo, hi) = stage(w);
    let end = clip(w, rim, if dir > 0.0 { hi } else { lo });
    for gap in [GAP, GAP / 2.0, GAP / 4.0] {
        let mut x = rim;
        while (end - x) * dir >= 0.0 {
            if let Some(a) = around(areas, x) {
                x = edge(a, dir);
            } else if let Some(o) = taken.iter().find(|o| (*o - x).abs() < gap - 1e-6) {
                x = o + dir * gap;
            } else {
                return x;
            }
        }
    }
    rim
}

/// Der Ausweichplatz der Truppe `ti`, deren Stammplatz in einer Fläche liegt. Er hängt nur an den Stammplätzen und Flächen,
/// darum wandert er während der Flucht nicht. Wer dem Rand am nächsten steht, wählt zuerst, bei Gleichstand die kleinere ID.
fn refuge(w: &World, v: &WorldValues, areas: &[Area], ti: usize) -> Option<f64> {
    let own = &w.troops[ti].spot;
    if own.key.duty == Duty::None {
        return None;
    }
    around(areas, own.x)?; // die meisten stehen weit weg
    let (mut taken, mut run) = (Vec::new(), Vec::new());
    for (oi, o) in w.troops.iter().enumerate() {
        if o.spot.key.duty == Duty::None {
            continue;
        }
        let x = o.spot.x;
        let area = around(areas, x).filter(|_| is_fighter(&v.troops, &o.kind));
        match area.and_then(|a| Some((a, way_out(w, x, a)?))) {
            Some((a, dir)) => run.push(((edge(a, dir) - x).abs(), o.id, oi, edge(a, dir), dir)),
            None => taken.push(x),
        }
    }
    run.sort_unstable_by(|a, b| a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
    for (_, _, oi, rim, dir) in run {
        let x = free_place(w, areas, &taken, rim, dir);
        if oi == ti {
            return Some(x);
        }
        taken.push(x);
    }
    None
}

/// Wohin die Truppe `ti` jetzt läuft und mit welchem Tempo, solange ein Flächenschlag ihren Platz oder sie selbst bedroht;
/// sonst `None`, ebenso ohne Ausweg. Wer noch unterwegs war, läuft nur zum näheren Rand.
pub(super) fn escape(w: &World, v: &WorldValues, ti: usize) -> Option<(f64, f64)> {
    let areas = areas(w, v);
    if areas.is_empty() || v.folk.cover_speed <= 0.0 {
        return None;
    }
    let t = &w.troops[ti];
    let on_way = |to: &f64| (t.x - t.spot.x) * (t.x - to) <= 1e-6; // zwischen Stammplatz und Ausweichplatz
    let to = refuge(w, v, &areas, ti).filter(on_way).or_else(|| {
        let area = around(&areas, t.x)?;
        Some(edge(area, way_out(w, t.x, area)?))
    })?;
    Some((to, v.folk.cover_speed))
}

/// Läuft die Truppe `ti` nach `x`, hält sie vor einer Fläche, die im Weg liegt, und dabei nie in Lava.
pub(super) fn stop_short(w: &World, v: &WorldValues, ti: usize, x: f64) -> f64 {
    let from = w.troops[ti].x;
    let dir = sign(x - from);
    let rims = areas(w, v).into_iter().map(|a| edge(a, -dir));
    let ahead = rims.filter(|r| (r - from) * dir >= 0.0);
    let hold = ahead.fold(x, |x, r| if (x - r) * dir > 0.0 { r } else { x });
    if hold == x {
        return x;
    }
    let strip = lava_strips(w).find(|s| s.0 < hold && hold < s.1);
    strip.map_or(hold, |s| edge(s, -dir))
}
