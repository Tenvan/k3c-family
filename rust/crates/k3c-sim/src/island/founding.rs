//! B-1469: Eine frische Insel beginnt klein. Statt der Burg steht ein Bauschild (`FOUNDATION`), der Monarch hat kein
//! Gold im Beutel, das Startkapital liegt als Münzhaufen und Holzstapel am Platz, und drei freie Landstreicher warten.
//! Bis zur Gründung gibt es keine anderen Bauplätze und keine Wellen. Ist das Schild bezahlt, steht die Burg, die Hämmer der Welt
//! liegen davor und die Handwerker tragen die Haufen zur Burg.

use serde_json::json;

use super::Island;
use crate::building::tavern::vagrants_at;
use crate::state::common::event;
use crate::state::links::crowned;
use crate::state::{ItemDrop, Job, World, WorldValues};
use crate::unit::hammer::{HAMMER_KIND, spawn_vagrant_with};
use crate::unit::walk_to;
use crate::world::empty_site;
use crate::world::values_room::values;

/// Art des Bauplatzes, an dem die Burg gegründet wird.
pub const FOUNDATION: &str = "foundation";
/// Auftrag: Holz bzw. Gold vom Haufen zur Burg tragen.
pub const HAUL_WOOD: &str = "haulWood";
pub const HAUL_GOLD: &str = "haulGold";
/// Abstand des Münzhaufens (rechts) und des Holzstapels (links) zur Hub-Mitte, Units.
pub const HEAP_OFFSET: f64 = 8.0;
/// Abstand des getragenen Golds zur Burg, Units.
pub const CASTLE_OFFSET: f64 = 4.0;
/// Plätze der drei freien Landstreicher zur Hub-Mitte, Units.
const VAGRANTS: [f64; 3] = [-4.0, 4.0, -12.0];
/// So viel braucht der Anfang (3 Schild, 3 Landstreicher); nach einer Überfahrt füllt der Haufen bis dahin auf.
const ALLOWANCE: i64 = 6;
/// Last eines Handwerkers je Gang.
const LOAD: i64 = 10;
/// Werkzeug, das bei der Gründung vor der Burg liegt.
const HAMMERS: i64 = 3;

/// Gold eines beitretenden Monarchen: vor der Gründung liegt das Startkapital am Platz, nicht im Beutel.
pub fn join_gold(w: &World) -> i64 {
    if w.unfounded {
        0
    } else {
        values(w).economy.purse.start_gold
    }
}

/// Neues Spiel: kleiner Anfang mit dem Startgold als Münzhaufen. Die Monarchen kommen danach mit leerem Beutel dazu.
pub fn begin_new(isl: &mut Island) {
    let gold = isl.stages.first().map_or(0, |w| values(w).economy.purse.start_gold);
    begin(isl, gold);
}

/// Neue Insel nach der Überfahrt: die Monarchen bringen ihr Gold mit, der Haufen füllt nur auf, was zum Gründen fehlt.
pub fn begin_next(isl: &mut Island) {
    let carried: i64 = isl.stages.first().map_or(0, |w| w.players.iter().map(|p| p.gold).sum());
    begin(isl, (ALLOWANCE - carried).max(0));
}

/// Macht aus der ersten Stufe den kleinen Anfang; der Startvorrat an Holz wandert in den Stapel. Nur native Regeln.
fn begin(isl: &mut Island, gold: i64) {
    let wood = isl.stock.wood;
    let Some(w) = isl.stages.first_mut() else {
        return;
    };
    let v = values(w);
    if !v.native_rules {
        return;
    }
    let camps: Vec<f64> = w.camps.iter().map(|c| c.x).collect();
    w.troops.retain(|t| t.is_wild() && camps.contains(&t.anchor_x));
    // jedes Lager ist am Anfang voll (B-1471)
    for camp in camps {
        for i in vagrants_at(w, camp)..v.economy.recruit_camp.max_vagrants {
            spawn_vagrant_with(w, &v, camp, camp + (i as f64 - 0.5) * 3.0);
        }
    }
    w.drops.clear();
    set_aside(w);
    let hub = w.hub_x;
    for off in VAGRANTS {
        spawn_vagrant_with(w, &v, hub + off, hub + off);
    }
    w.gold_pile = gold;
    w.wood_pile = wood;
    w.heap_left = ALLOWANCE;
    isl.stock.wood = 0;
    isl.sync_stock();
}

/// Legt alle Bauplätze und die Burg beiseite und stellt das Bauschild auf (auch beim Laden eines Stands).
pub fn set_aside(w: &mut World) {
    w.unfounded = true;
    w.reserved = std::mem::take(&mut w.sites);
    w.hub_site = None;
    let site = empty_site(w, FOUNDATION, w.hub_x);
    w.sites.push(site);
}

/// Gründet die Burg: Das Schild verschwindet, die Bauplätze kommen zurück, davor die Hämmer der Welt. Gründet schon: nichts.
pub fn found(w: &mut World) {
    if !w.unfounded {
        return;
    }
    w.unfounded = false;
    w.sites = std::mem::take(&mut w.reserved);
    w.hub_site = Some(crate::hub::new_hub_site(w));
    // B-1510: mit den nativen Regeln bestimmt allein die Welten-Datei die Start-Ausstattung
    let fallback = if crate::world::vals(w).native_rules { 0 } else { HAMMERS };
    let hammers = w.start_hammers.unwrap_or(fallback);
    drop_hammers(w, hammers);
    if hammers == 0 {
        // ohne Hammer trägt niemand den Stapel: das Holz für den ersten liegt gleich im Vorrat (AC-04)
        let wood = w.wood_pile.min(crate::unit::hammer::belt_cost().wood);
        (w.wood_pile, w.stock.wood) = (w.wood_pile - wood, w.stock.wood + wood);
    }
    w.events.push(event(json!({"type": "founded"})));
}

/// Gehört der Gründungs-Teil in den Spielstand? Auch, solange Hämmer am Boden liegen.
pub(crate) fn to_save(w: &World) -> bool {
    let piles = w.gold_pile > 0 || w.wood_pile > 0 || w.castle_gold > 0 || !crate::economy::spill::no_spill(&w.spill);
    w.unfounded || piles || w.drops.iter().any(|d| d.kind == HAMMER_KIND)
}

/// Legt `n` Hämmer vor die Burg.
pub fn drop_hammers(w: &mut World, n: i64) {
    let castle = w.castle.x;
    for i in 0..n {
        let (id, x) = (w.new_id(), castle + (i - 1) as f64);
        w.drops.push(ItemDrop {
            id,
            kind: HAMMER_KIND.into(),
            x,
            work_site: 0,
        });
    }
}

/// Ein Monarch am Münzhaufen nimmt je Takt eine Münze, so viel wie liegt und in den Beutel passt (B-1495).
pub fn take_from_heap(w: &mut World, v: &WorldValues) {
    take_from_castle(w, v);
    let short = missing_for_sign(w, v);
    w.gold_pile = w.gold_pile.max(short); // nie eine Sackgasse: fürs Schild liegt immer genug da
    if w.gold_pile <= 0 {
        return;
    }
    let x = w.hub_x + HEAP_OFFSET;
    let reach = v.economy.pickup_range_units;
    let max = v.economy.purse.max_gold;
    let Some(p) = w
        .players
        .iter_mut()
        .find(|p| crowned(p) && (p.x - x).abs() <= reach && p.gold < max)
    else {
        return;
    };
    p.gold += 1;
    w.gold_pile -= 1;
}

/// Was den Monarchen zusammen am Schild noch fehlt; 0 nach der Gründung.
fn missing_for_sign(w: &World, v: &WorldValues) -> i64 {
    if !w.unfounded {
        return 0;
    }
    let cost = v.buildings.get(FOUNDATION).map_or(0, |b| b.cost.gold);
    let paid = w.sites.first().map_or(0, |s| s.paid_gold);
    // nur wer mitspielt, und was am Boden liegt: fallen lassen vermehrt nichts
    let here = w.players.iter().filter(|p| crowned(p) && !p.free);
    let held = here.map(|p| p.gold).sum::<i64>() + w.coins.len() as i64;
    (cost - paid - held).max(0)
}

/// Was vor der Gründung über den Preis des Schilds hinaus da ist (Haufen, Beutel, Boden).
pub(crate) fn spare_gold(w: &World, v: &WorldValues) -> i64 {
    let cost = v.buildings.get(FOUNDATION).map_or(0, |b| b.cost.gold);
    let paid = w.sites.first().map_or(0, |s| s.paid_gold);
    let held = (w.players.iter().filter(|p| crowned(p) && !p.free))
        .map(|p| p.gold)
        .sum::<i64>();
    held + w.gold_pile.max(0) + w.coins.len() as i64 - (cost - paid)
}

/// Das Gold, das die Handwerker zur Burg getragen haben, nimmt der Monarch dort Münze um Münze.
fn take_from_castle(w: &mut World, v: &WorldValues) {
    if w.castle_gold <= 0 {
        return;
    }
    let x = w.castle.x + CASTLE_OFFSET;
    let (reach, max) = (v.economy.pickup_range_units, v.economy.purse.max_gold);
    if let Some(p) = w
        .players
        .iter_mut()
        .find(|p| crowned(p) && (p.x - x).abs() <= reach && p.gold < max)
    {
        p.gold += 1;
        w.castle_gold -= 1;
    }
}

/// Der Trage-Auftrag eines Handwerkers: erst Holz, dann Gold, nur was nicht schon jemand holt.
pub fn haul_job(w: &World, ti: usize) -> Option<Job> {
    if w.unfounded || !w.troops[ti].hammer {
        return None;
    }
    [(HAUL_WOOD, w.wood_pile), (HAUL_GOLD, w.gold_pile)]
        .into_iter()
        .find_map(|(kind, pile)| {
            let claimed: i64 = w
                .troops
                .iter()
                .filter_map(|t| t.job.as_ref())
                .filter(|j| j.r#type == kind)
                .map(|j| j.amount)
                .sum();
            let amount = (pile - claimed).min(LOAD);
            (amount > 0).then(|| Job {
                r#type: kind.into(),
                amount,
                ..Job::default()
            })
        })
}

/// Zum Haufen (`node_id` 0), dann zur Burg (`node_id` 1). Erst an der Burg schwindet der Haufen: Geht der Auftrag
/// unterwegs verloren, ist nichts weg.
pub fn haul(w: &mut World, v: &WorldValues, ti: usize, dt: f64) {
    let Some(job) = w.troops[ti].job.as_ref() else {
        return;
    };
    let (wood, carrying, amount) = (job.r#type == HAUL_WOOD, job.node_id == 1, job.amount);
    let side = if wood { -HEAP_OFFSET } else { HEAP_OFFSET };
    let goal = if carrying { w.castle.x } else { w.hub_x + side };
    if !walk_to(w, v, ti, goal, dt) {
        return;
    }
    if !carrying {
        if let Some(j) = w.troops[ti].job.as_mut() {
            j.node_id = 1;
        }
        return;
    }
    if wood {
        let n = amount.min(w.wood_pile);
        w.wood_pile -= n;
        w.stock.wood += n;
    } else {
        let n = amount.min(w.gold_pile);
        w.gold_pile -= n;
        w.castle_gold += n;
    }
    w.troops[ti].job = None;
}

#[cfg(test)]
#[path = "founding_tests.rs"]
mod founding_tests;
