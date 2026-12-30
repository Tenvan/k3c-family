//! Einzelwechsel der Stufe (Port von `engine/sim/island_travel.go`, Entscheidung 003, B-100): Jeder Spieler wechselt allein.
//! Mit den nativen Regeln (B-1385) sofort mit dem Druck der Aktionstaste an einer gebauten Treppe (Ereignis `stairsUse`,
//! `world/travel.rs`). Ohne sie, indem er `hub.travel.seconds` im Bereich `hub.travel.range_units` eines Reisepunkts seiner
//! Stufe steht. Die anderen Spieler bleiben stehen. Tote und freie Monarchen (B-059) wechseln nicht selbst.
//!
//! Go hält `*Player` in den Listen der Stufen und verschiebt sie; in Rust sind es Werte: `remove_player` nimmt den Spieler
//! aus der Liste der alten Stufe, `insert_player` setzt ihn in die neue (Reihenfolge nach Spieler-Index).

use serde_json::Value;

use super::{Island, gate_travel, squad_stairs};
use crate::combat::retinue::both;
use crate::economy::refund_pending;
use crate::state::links::{TravelPoint, crowned, return_banner, travel_points, values};
use crate::state::{Event, IslandRef, Player, World};

/// Go: `islandTravel`, der Reisefortschritt eines Spielers an einem Punkt.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct IslandTravel {
    pub x: f64,
    pub progress: f64,
}

/// Go: `islandMove`, ein fertiger Wechsel: der Spieler (Index), seine Stufe und die Zieltiefe.
struct IslandMove {
    index: i64,
    from: usize,
    to_depth: i64,
    /// B-1545: Ankunft am Portal statt an der Treppe.
    at: Option<f64>,
}

/// Go: `pointNear`, der erste Reisepunkt in Reichweite `range_units` von `x` (Reihenfolge wie `travel_points`).
pub fn point_near(points: &[TravelPoint], x: f64, range_units: f64) -> Option<&TravelPoint> {
    points.iter().find(|p| (x - p.x).abs() <= range_units)
}

/// Go: `stepIslandTravel` rechnet den Reisefortschritt aller Spieler und führt fertige Wechsel aus (nach dem Tick der
/// Stufen). Es läuft über die Stufen- und Spielerlisten, nie über die Map `travel`.
pub fn step_island_travel(isl: &mut Island, dt: f64) {
    let moves = if isl.values().native_rules {
        let mut moves = pressed_moves(isl);
        moves.extend(gate_moves(isl));
        moves
    } else {
        standing_moves(isl, dt)
    };
    for m in moves {
        isl.travel.remove(&m.index);
        move_to_stage(isl, &m);
    }
    crate::companion::follow(isl); // B-1333: Begleiter kommen mit oder springen zum anderen Monarchen
    super::errand::share_swords(isl);
}

/// Die Wechsel aus den Treppen-Drücken dieses Takts (B-1385). Kostet derselbe Takt den Monarchen die Krone, bleibt er: Sie
/// fliegt in seiner alten Stufe und läge in der neuen womöglich außerhalb der Karte.
fn pressed_moves(isl: &Island) -> Vec<IslandMove> {
    let mut moves = Vec::new();
    for (from, w) in isl.stages.iter().enumerate() {
        for e in &w.events {
            if e.get("type").and_then(Value::as_str) != Some("stairsUse") {
                continue;
            }
            let int = |key: &str| e.get(key).and_then(Value::as_i64);
            let (Some(index), Some(to_depth)) = (int("player"), int("toDepth")) else {
                continue;
            };
            let travels = |p: &Player| p.index == index && crowned(p) && !p.free;
            if w.players.iter().any(travels) {
                moves.push(IslandMove {
                    index,
                    from,
                    to_depth,
                    at: None,
                });
            }
        }
    }
    moves
}

/// B-1545: die angemeldeten Schnellreisen: zahlen, auf derselben Ebene gleich springen, sonst als Wechsel weitergeben.
fn gate_moves(isl: &mut Island) -> Vec<IslandMove> {
    let mut moves = Vec::new();
    for (index, to_depth, x) in std::mem::take(&mut isl.gate_requests) {
        let Ok(price) = gate_travel::affordable(isl, index, to_depth, x) else {
            continue;
        };
        let Some(from) = isl.stage_of(index) else { continue };
        let w = &mut isl.stages[from];
        let Some(pi) = w.players.iter().position(|p| p.index == index) else {
            continue;
        };
        w.players[pi].gold -= price;
        if w.biome.depth == to_depth {
            jump(w, pi, x);
        } else {
            moves.push(IslandMove {
                index,
                from,
                to_depth,
                at: Some(x),
            });
        }
    }
    moves
}

/// Sprung auf derselben Ebene; wer vom Gefolge beim Monarchen steht, kommt mit.
fn jump(w: &mut World, pi: usize, x: f64) {
    let near = values(w).folk.stairs_units;
    let p = &mut w.players[pi];
    let (lord, from) = (p.id, p.x);
    (p.x, p.vx) = (x, 0.0);
    p.banner_out = false; // sonst löst der Sprung auf die andere Seite das Gefolge auf (`came_home`)
    for t in w
        .troops
        .iter_mut()
        .filter(|t| t.group == lord && (t.x - from).abs() <= near)
    {
        t.x = x;
    }
}

/// Go: die Wechsel aus dem Stehen am Reisepunkt (ohne native Regeln).
fn standing_moves(isl: &mut Island, dt: f64) -> Vec<IslandMove> {
    let (range, seconds) = {
        let t = &isl.values().hub.travel;
        (t.range_units, t.seconds)
    };
    let mut moves: Vec<IslandMove> = Vec::new();
    for (si, w) in isl.stages.iter().enumerate() {
        let points = travel_points(w);
        for p in &w.players {
            let near = if crowned(p) && !p.free {
                point_near(&points, p.x, range)
            } else {
                None
            };
            let Some(pt) = near else {
                isl.travel.remove(&p.index);
                continue;
            };
            let st = isl.travel.entry(p.index).or_default();
            if st.x != pt.x {
                *st = IslandTravel { x: pt.x, progress: 0.0 };
            }
            st.progress += dt / seconds;
            if st.progress >= 1.0 {
                moves.push(IslandMove {
                    index: p.index,
                    from: si,
                    to_depth: pt.to_depth,
                    at: None,
                });
            }
        }
    }
    moves
}

/// Go: `moveToStage` setzt einen Spieler in die Zielstufe: neue ID, Gold und Index bleiben, Position an der Burg. Hat die
/// Insel die Zielstufe nicht, bleibt der Spieler stehen.
fn move_to_stage(isl: &mut Island, m: &IslandMove) {
    let Some(to) = isl.stage_by_depth(m.to_depth) else {
        return;
    };
    let Some(pos) = isl.stages[m.from].players.iter().position(|p| p.index == m.index) else {
        return;
    };
    // bezahlte, nicht fertige Münzen bleiben in der alten Stufe liegen; `site_payable` liest vom Bezug nur die Dev-Preise
    let iref = IslandRef {
        cheap_build: isl.dev.cheap_build,
        stock_bonus: isl.dev.stock_bonus,
        stage: m.from,
        stages: isl.stages.len() as i64,
        storages_elsewhere: isl.storages_except(m.from),
        ..IslandRef::default()
    };
    let v = values(&isl.stages[m.from]);
    refund_pending(&mut isl.stages[m.from], &v, Some(&iref), pos);
    let (down, mut party) = (to > m.from, Vec::new());
    if isl.stages[m.from].players[pos].banner != 0 {
        if both(&v) {
            let w = &mut isl.stages[m.from];
            party = match m.at {
                None => squad_stairs::leave(w, &v, pos, down), // NW10.2: Das Gefolge kommt mit
                Some(_) => squad_stairs::leave_at(w, &v, pos, w.players[pos].x),
            };
        } else {
            return_banner(&mut isl.stages[m.from], pos); // das Banner bleibt am Tor der alten Stufe
        }
    }
    let Some(mut q) = remove_player(&mut isl.stages[m.from].players, m.index) else {
        return;
    };
    let target = &mut isl.stages[to];
    q.id = target.new_id(); // IDs sind nur innerhalb einer Welt eindeutig
    q.x = target.hub_x + 3.0;
    if q.index % 2 == 0 {
        q.x = target.hub_x - 3.0;
    }
    q.x = m.at.unwrap_or(q.x);
    q.vx = 0.0;
    if v.native_rules {
        q.arrival_shield_for = v.monarch.arrival_shield_seconds;
    }
    q.pay_cooldown = 0.5;
    q.paying = false;
    q.pay_key = None;
    q.pay_amount = 0;
    let (player, id) = (q.index, q.id);
    insert_player(&mut target.players, q);
    match m.at {
        None => squad_stairs::arrive(target, party, id, down),
        Some(x) => squad_stairs::arrive_at(target, party, id, x),
    }
    let mut ev = Event::new();
    ev.insert("type".to_string(), Value::from("arrived"));
    ev.insert("depth".to_string(), Value::from(m.to_depth));
    ev.insert("name".to_string(), Value::from(target.biome.name.clone()));
    ev.insert("player".to_string(), Value::from(player));
    target.events.push(ev);
}

/// Go: `removePlayer` nimmt den Spieler mit dem Index `index` aus der Liste (die übrigen behalten ihre Reihenfolge);
/// `None`, wenn er nicht in der Liste steht.
pub fn remove_player(players: &mut Vec<Player>, index: i64) -> Option<Player> {
    let pos = players.iter().position(|p| p.index == index)?;
    Some(players.remove(pos))
}

/// Go: `insertPlayer` fügt `p` nach aufsteigendem Spielerindex ein (stabile Reihenfolge: nach Spielern mit gleichem
/// Index); liefert die Position von `p`.
pub fn insert_player(players: &mut Vec<Player>, p: Player) -> usize {
    let mut i = players.len();
    while i > 0 && players[i - 1].index > p.index {
        i -= 1;
    }
    players.insert(i, p);
    i
}

impl Island {
    /// Go: `stageByDepth`, der Index der Stufe mit dieser Tiefe; `None` (Go: -1), wenn die Insel sie nicht hat.
    pub fn stage_by_depth(&self, depth: i64) -> Option<usize> {
        self.stages.iter().position(|w| w.biome.depth == depth)
    }

    /// Go: `StageOf`, die Stufe eines Spielers der Insel nach Index; `None` (Go: -1), wenn es ihn nicht gibt.
    pub fn stage_of(&self, index: i64) -> Option<usize> {
        self.stages
            .iter()
            .position(|w| w.players.iter().any(|p| p.index == index))
    }

    /// Go: `Players`, alle Spieler der Insel nach Index sortiert (Stufen in Reihenfolge, bei gleichem Index die frühere
    /// Stufe zuerst).
    pub fn players(&self) -> Vec<&Player> {
        let mut out: Vec<&Player> = self.stages.iter().flat_map(|w| w.players.iter()).collect();
        out.sort_by_key(|p| p.index); // stabil, wie die Einfüge-Regel von `insert_player`
        out
    }
}

#[cfg(test)]
#[path = "apart_tests.rs"]
mod apart_tests;
