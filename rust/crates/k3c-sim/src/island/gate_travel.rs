//! B-1545, nur native Regeln: Schnellreise über die Inselkarte. Von einem Portal aus sind alle Portale der Insel Ziel,
//! auch auf anderen Ebenen, sobald die Treppen dorthin stehen. Der Preis staffelt sich nach der Entfernung: das nächste
//! Ziel `gateTravelMin`, das weiteste `gateTravelMax`, dazwischen gleichmäßig. Die Wahl wird angemeldet (`request_travel`)
//! und im nächsten Takt ausgeführt (`travel.rs`). Kein rng.

use super::Island;
use super::errand::built_stairs;
use crate::crown::crowned;
use crate::economy::find_pay_target;
use crate::portal::gates::gates;
use crate::state::links::values;
use crate::state::{Player, World};
use crate::world::travel::stairs_at;

/// Ein Portal auf der Karte.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct GateStop {
    pub depth: i64,
    pub x: f64,
    /// Das Portal der Stadt.
    pub town: bool,
    /// Links der Stadt.
    pub west: bool,
    /// Auf dieser Ebene stehen Gegner.
    pub alarm: bool,
    /// Hier steht der Monarch.
    pub here: bool,
    pub price: i64,
}

/// Die Karte eines Monarchen: Portale nach Ebene und Ort, dazu seine Münzen.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct GateMap {
    pub stops: Vec<GateStop>,
    pub gold: i64,
}

/// Preis des `rank`-nächsten von `count` Zielen.
fn price(min: i64, max: i64, rank: usize, count: usize) -> i64 {
    let (rank, steps) = (rank as i64, count.saturating_sub(1) as i64);
    if steps <= 0 {
        return min;
    }
    min + ((max - min) * rank + steps / 2) / steps
}

/// Die Stufe, ihr Platz in `players` und das Portal, an dem der Monarch `index` die Karte öffnen kann.
fn standing(isl: &Island, index: i64) -> Option<(usize, usize, f64)> {
    let si = isl.stage_of(index)?;
    let w = &isl.stages[si];
    let pi = w.players.iter().position(|p| p.index == index)?;
    let p: &Player = &w.players[pi];
    if !crowned(p) || p.free {
        return None;
    }
    let v = values(w);
    let at = gates(w, &v)
        .into_iter()
        .find(|g| (g - p.x).abs() <= v.economy.pay_range_units)?;
    Some((si, pi, at))
}

/// Gehört der Druck hier etwas anderem? Ein Zahlziel oder eine Treppe in Reichweite hat beim Öffnen Vorrang.
fn taken(w: &World, p: &Player) -> bool {
    let view = w.island_ref_view();
    find_pay_target(w, &values(w), view.as_ref(), p).is_some() || stairs_at(w, view.as_ref(), p).is_some()
}

/// Die Karte beim Öffnen; `None` auch, wenn der Druck etwas anderem gehört.
pub fn open_map(isl: &Island, index: i64) -> Option<GateMap> {
    let (si, pi, _) = standing(isl, index)?;
    let w = &isl.stages[si];
    if taken(w, &w.players[pi]) {
        return None;
    }
    gate_map(isl, index)
}

/// Lohnt der Hinweis am Portal dieser Stufe: Der Druck ist frei und es kann ein Ziel geben (ein zweites Portal hier oder
/// eine andere Ebene). Ohne Insel-Sicht für die Anzeige.
pub fn hint(w: &World, p: &Player) -> bool {
    let v = values(w);
    let all = gates(w, &v);
    let at = all.iter().any(|g| (g - p.x).abs() <= v.economy.pay_range_units);
    let other = all.len() > 1 || w.biome.depth > 0 || built_stairs(w, "stairsDown").is_some();
    at && other && !taken(w, p)
}

/// Führt ein gebauter Weg von der Oberfläche auf die Ebene `depth`?
fn open(isl: &Island, depth: i64) -> bool {
    (0..depth).all(|d| {
        let stage = isl.stage_by_depth(d);
        stage.is_some_and(|i| built_stairs(&isl.stages[i], "stairsDown").is_some())
    })
}

fn stop(w: &World, x: f64) -> GateStop {
    let town = w.hub_x + values(w).economy.combat.gate_offset_units;
    GateStop {
        depth: w.biome.depth,
        x,
        town: (x - town).abs() < 0.01,
        west: x < w.hub_x,
        alarm: !w.enemies.is_empty(),
        ..GateStop::default()
    }
}

/// Die Karte des Monarchen `index`, auch offen aufgefrischt; `None`, wenn er an keinem Portal steht oder es kein Ziel gibt.
pub fn gate_map(isl: &Island, index: i64) -> Option<GateMap> {
    let (si, pi, at) = standing(isl, index)?;
    let w = &isl.stages[si];
    let (v, depth) = (values(w), w.biome.depth);
    let mut stops = Vec::new();
    for s in &isl.stages {
        if s.biome.depth != depth && !open(isl, s.biome.depth) {
            continue;
        }
        for x in gates(s, &values(s)) {
            let here = s.biome.depth == depth && (x - at).abs() < 0.01;
            stops.push(GateStop { here, ..stop(s, x) });
        }
    }
    stops.sort_by(|a, b| a.depth.cmp(&b.depth).then(a.x.total_cmp(&b.x)));
    // Entfernung: erst die Ebenen dazwischen, dann der Weg am Boden
    let mut order: Vec<usize> = (0..stops.len()).filter(|&i| !stops[i].here).collect();
    let far = |i: usize| ((stops[i].depth - depth).abs(), (stops[i].x - at).abs());
    order.sort_by(|&a, &b| far(a).0.cmp(&far(b).0).then(far(a).1.total_cmp(&far(b).1)));
    let c = &v.economy.combat;
    for (rank, &i) in order.iter().enumerate() {
        stops[i].price = price(c.gate_travel_min, c.gate_travel_max, rank, order.len());
    }
    let gold = w.players[pi].gold;
    (!order.is_empty()).then_some(GateMap { stops, gold })
}

/// Das Ziel `(depth, x)` der Karte, wenn der Monarch es jetzt erreichen und bezahlen kann.
pub(super) fn affordable(isl: &Island, index: i64, depth: i64, x: f64) -> Result<i64, String> {
    let map = gate_map(isl, index).ok_or("Hier geht keine Reise ab")?;
    let target = map
        .stops
        .iter()
        .find(|s| !s.here && s.depth == depth && (s.x - x).abs() < 0.01)
        .ok_or("Dieses Portal gibt es nicht")?;
    if map.gold < target.price {
        return Err("Nicht genug Münzen".to_string());
    }
    Ok(target.price)
}

/// Meldet die Reise an; sie geschieht im nächsten Takt.
pub fn request_travel(isl: &mut Island, index: i64, depth: i64, x: f64) -> Result<(), String> {
    affordable(isl, index, depth, x)?;
    isl.gate_requests.retain(|r| r.0 != index);
    isl.gate_requests.push((index, depth, x));
    Ok(())
}

#[cfg(test)]
#[path = "gate_travel_tests.rs"]
mod gate_travel_tests;
