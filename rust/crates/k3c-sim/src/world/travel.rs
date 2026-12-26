//! Stufenwechsel (Port von `engine/sim/world_travel.go`, Port von src/world/sim/travel.ts): Gebaute Treppen im Hub
//! verbinden die Hubs. Mit den nativen Regeln (B-1385) wechselt jeder Monarch für sich und nur mit einem neuen Druck der
//! Aktionstaste (`take_press`); der Tiefen-Eingang am Levelende führt nirgends hin. Ohne sie (Go-Läufe) wechselt, wer
//! steht: Alle gesteuerten, lebenden Monarchen müssen gemeinsam am selben Punkt stehen; freie Monarchen (B-059) zählen
//! nicht und reisen mit.
//!
//! Go: `hasDepth` liest die Paket-Variable `biomes`; hier die Biom-Liste der eingebetteten Daten (`base`). Ohne lesbare
//! Daten gibt es keine Tiefe und damit keinen Reisepunkt (der Fehler meldet `base()` an anderer Stelle).

use super::base::base;
use super::vals;
use crate::crown::crowned;
use crate::economy::{PayTarget, find_pay_target, offer_target};
use crate::state::common::event;
use crate::state::data::has_depth;
use crate::state::island_ref::IslandRef;
use crate::state::{Player, PlayerCommand, Travel, World};
use crate::world::hub_of;

/// Go: `travelPoint` (world_travel.go): ein Reisepunkt einer Stufe (`via`: exit, stairsUp, stairsDown).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct TravelPoint {
    pub x: f64,
    pub to_depth: i64,
    pub via: String,
}

/// Gibt es ein Biom dieser Tiefe (Go: `hasDepth`)?
fn depth_exists(depth: i64) -> bool {
    base().is_ok_and(|b| has_depth(&b.data.biomes, depth))
}

/// Führt der Tiefen-Eingang (`exit` im Level) nach unten? Mit den nativen Regeln nicht (B-1385): kein Wechsel und in der
/// Anzeige weder Bild noch Schild, Radarpunkt oder Ton.
pub fn exit_open(w: &World) -> bool {
    !vals(w).native_rules
}

/// Go: `travelPoints` (world_travel.go): die Reisepunkte der Stufe (gebaute Treppen, siehe `exit_open`).
pub fn travel_points(w: &World) -> Vec<TravelPoint> {
    let depth = w.biome.depth;
    let mut points = Vec::new();
    if exit_open(w) && depth_exists(depth + 1) {
        for e in w.level.entities.iter().filter(|e| e.kind == "exit") {
            points.push(TravelPoint {
                x: e.x,
                to_depth: depth + 1,
                via: "exit".into(),
            });
        }
    }
    for s in w.sites.iter().filter(|s| s.state == "built") {
        if s.kind == "stairsUp" && depth_exists(depth - 1) {
            points.push(TravelPoint {
                x: s.x,
                to_depth: depth - 1,
                via: "stairsUp".into(),
            });
        }
        if s.kind == "stairsDown" && depth_exists(depth + 1) {
            points.push(TravelPoint {
                x: s.x,
                to_depth: depth + 1,
                via: "stairsDown".into(),
            });
        }
    }
    points
}

/// Die Treppe, der ein Druck der Aktionstaste von `p` gehört (nur native Regeln): die nächste gebaute in Reichweite
/// `hub.travel.rangeUnits`. Liegt ein bezahlbares Ziel näher, hat das Vorrang (`None`).
pub fn stairs_at(w: &World, isl: Option<&IslandRef>, p: &Player) -> Option<TravelPoint> {
    let v = vals(w);
    if !v.native_rules || !crowned(p) || p.free {
        return None;
    }
    let dist = |x: f64| (x - p.x).abs();
    let point = travel_points(w)
        .into_iter()
        .filter(|pt| dist(pt.x) <= v.hub.travel.range_units)
        .min_by(|a, b| dist(a.x).total_cmp(&dist(b.x)))?;
    let pay_x = find_pay_target(w, &v, isl, p).and_then(|t| target_x(w, &t));
    // B-1473: eine Münze für den Landstreicher fällt zu Boden, auch sie geht der Treppe vor
    let wild = w.troops.iter().filter(|t| t.is_wild()).map(|t| t.x);
    let wild = wild.filter(|x| dist(*x) <= v.economy.pay_range_units);
    let blocked = pay_x.into_iter().chain(wild).any(|x| dist(x) < dist(point.x));
    (!blocked).then_some(point)
}

/// Ort eines Zahlziels.
fn target_x(w: &World, t: &PayTarget) -> Option<f64> {
    match t {
        PayTarget::Site(id) => w.site(*id).map(|s| s.x),
        PayTarget::Offer { site, idx } => {
            let v = vals(w);
            let near = v.native_rules.then(|| offer_target(w, &v, *site, *idx).map(|o| o.x(w)));
            near.flatten().or_else(|| w.sites.get(*site).map(|s| s.x))
        }
        PayTarget::Sword(site) => w.sites.get(*site).map(|s| s.x),
        PayTarget::Troop(id) => w.troops.iter().find(|t| t.id == *id).map(|t| t.x),
        PayTarget::Node(id) => w.nodes.iter().find(|n| n.id == *id).map(|n| n.x),
        PayTarget::Combat { spot, .. } => Some(spot.x),
        PayTarget::Merchant(side) => {
            let m = &hub_of(w).merchant;
            let buy = side == "buy";
            let offset = if buy { m.buy_offset_units } else { m.sell_offset_units };
            Some(w.hub_x + offset)
        }
    }
}

/// Weist den Druck der Aktionstaste der Treppe zu, bevor gezahlt wird: Ein neuer Druck an einer Treppe meldet `stairsUse`
/// (die Insel wechselt, `island/travel.rs`); solange er gehalten wird, zahlt er nirgends. Liefert die Eingabe, mit der die
/// Wirtschaft weiterrechnet.
pub fn take_press(w: &mut World, isl: Option<&IslandRef>, pi: usize, mut cmd: PlayerCommand) -> PlayerCommand {
    let p = &w.players[pi];
    if !cmd.pay {
        w.players[pi].stairs_held = false;
        return cmd;
    }
    if !p.stairs_held {
        if p.paying {
            return cmd; // gehalten, kein neuer Druck
        }
        let Some(point) = stairs_at(w, isl, p) else {
            return cmd;
        };
        let used = serde_json::json!({"type": "stairsUse", "player": p.index, "toDepth": point.to_depth});
        w.events.push(event(used));
        w.players[pi].stairs_held = true;
    }
    cmd.pay = false;
    cmd
}

/// Go: `readyAt`: Stehen alle Entscheider am Punkt? Ohne Entscheider gibt es keinen Wechsel. `deciders` sind Indizes in
/// `w.players`.
pub fn ready_at(w: &World, deciders: &[usize], x: f64, range_units: f64) -> bool {
    deciders.iter().all(|&pi| (w.players[pi].x - x).abs() <= range_units) && !deciders.is_empty()
}

/// Go: `stepTravel` (world_travel.go): startet und rechnet den gemeinsamen Stufenwechsel.
pub fn step_travel(w: &mut World, dt: f64) {
    if w.no_travel {
        return;
    }
    if vals(w).native_rules {
        w.travel = None; // B-1385: nie durch Stehen
        return;
    }
    let deciders: Vec<usize> = (0..w.players.len())
        .filter(|&pi| crowned(&w.players[pi]) && !w.players[pi].free)
        .collect();
    let v = vals(w);
    let range = v.hub.travel.range_units;
    let Some(point) = travel_points(w)
        .into_iter()
        .find(|pt| ready_at(w, &deciders, pt.x, range))
    else {
        w.travel = None;
        return;
    };
    if w.travel.as_ref().is_none_or(|t| t.x != point.x) {
        w.travel = Some(Travel {
            x: point.x,
            to_depth: point.to_depth,
            via: point.via,
            progress: 0.0,
        });
    }
    if let Some(t) = w.travel.as_mut() {
        t.progress = (t.progress + dt / v.hub.travel.seconds).min(1.0);
    }
}
