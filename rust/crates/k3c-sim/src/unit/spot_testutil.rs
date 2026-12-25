//! Hilfen der Tests zu den Standplätzen (B-1396, B-1397): ein Hof mit nativen Regeln, Leute darin und ihre Abstände.

use std::sync::Arc;

use crate::combat::testutil::{combat_stage, troop};
use crate::enemies::testutil::{DT, spawn, step};
use crate::state::{Enemy, World, WorldValues};

/// So nah dürfen sich zwei Stehende kommen.
pub const MIN: f64 = super::spot::GAP - 1e-6;

/// Hub bei 200, gebaute Mauern bei Hub ± `walls`, zwei Monarchen am Hub, keine Portale, native Regeln, Variante `mode`.
pub fn yard(mode: &str, walls: f64) -> World {
    let (mut w, _, _) = combat_stage(mode);
    let mut v = (*w.vals.clone().expect("Wertesatz")).clone();
    v.native_rules = true;
    w.vals = Some(Arc::new(v));
    w.portals.clear();
    w.level.seed = "hof".into();
    let hub = w.hub_x;
    for s in &mut w.sites {
        s.x = hub + (s.x - hub).signum() * walls;
        (s.hp, s.max_hp) = (1e9, 1e9);
    }
    w
}

pub fn vals(w: &World) -> Arc<WorldValues> {
    w.vals.clone().expect("Wertesatz")
}

/// Stellt den Hof auf die Regeln vor B-1396 zurück.
pub fn legacy(w: &mut World) {
    let mut v = (*vals(w)).clone();
    v.native_rules = false;
    w.vals = Some(Arc::new(v));
}

/// `n` unverwundbare Figuren der Art `kind` am Hub, Anker auf der Seite `side`; liefert ihre IDs.
pub fn crowd(w: &mut World, kind: &str, n: usize, side: f64) -> Vec<i64> {
    let add = |_| {
        let ti = troop(w, kind, 0.0, side);
        let t = &mut w.troops[ti];
        (t.hp, t.max_hp) = (1e9, 1e9);
        t.id
    };
    (0..n).map(add).collect()
}

/// `n` Bürger im Dienst am Hub, mit Hammer oder ohne.
pub fn citizens(w: &mut World, n: usize, hammer: bool) -> Vec<i64> {
    let ids = crowd(w, crate::state::CITIZEN, n, 0.0);
    for t in &mut w.troops {
        if ids.contains(&t.id) {
            t.hammer = hammer;
        }
    }
    ids
}

/// Tickt die Stufe `seconds` lang; niemand verliert Gold oder Krone.
pub fn run(w: &mut World, seconds: f64) {
    for _ in 0..(seconds / DT).round() as usize {
        for p in &mut w.players {
            (p.crown, p.gold) = (None, 40);
        }
        step(w, None, DT);
    }
}

pub fn x_of(w: &World, id: i64) -> f64 {
    w.troop(id).expect("Truppe").x
}

pub fn xs(w: &World, ids: &[i64]) -> Vec<f64> {
    ids.iter().map(|id| x_of(w, *id)).collect()
}

/// Abstände benachbarter Orte, von links nach rechts.
pub fn gaps(mut xs: Vec<f64>) -> Vec<f64> {
    xs.sort_by(f64::total_cmp);
    xs.windows(2).map(|p| p[1] - p[0]).collect()
}

/// Kein Ort liegt näher als `min` am nächsten.
pub fn apart(xs: Vec<f64>, min: f64) {
    let near = gaps(xs.clone()).into_iter().fold(f64::INFINITY, f64::min);
    assert!(near >= min, "zwei stehen {near:.2} Units auseinander: {xs:.2?}");
}

/// Ein Gegner bei `x`, der nur dasteht.
pub fn dummy(w: &mut World, x: f64) -> i64 {
    let ei = spawn(w, "goblin", x);
    let e = &mut w.enemies[ei];
    (e.speed, e.damage, e.hp, e.max_hp) = (0.0, 0.0, 1e9, 1e9);
    e.id
}

pub fn foe(w: &World, id: i64) -> Option<&Enemy> {
    w.enemies.iter().find(|e| e.id == id)
}

/// Schaden, den der Gegner `id` bisher genommen hat.
pub fn hurt(w: &World, id: i64) -> f64 {
    foe(w, id).map_or(f64::INFINITY, |e| e.max_hp - e.hp)
}

/// Ein Lava-Streifen von `from` bis `to`.
pub fn lava(w: &mut World, from: f64, to: f64) {
    w.biome.lava.width_units = to - from;
    w.level.chunk_width_units = to - from;
    let mut c = k3c_level::types::Chunk::default();
    (c.kind, c.start_units) = ("lava".into(), from);
    w.level.chunks.push(c);
}
