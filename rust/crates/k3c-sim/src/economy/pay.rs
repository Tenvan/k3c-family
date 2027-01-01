//! Münzen zahlen und erstatten (Port von `engine/sim/economy.go`: `payOneCoin`, `paySite`, `refundPending`, `refundSite`
//! und `engine/sim/economy_pay.go`: `payToTarget`, `payVagrant`).

use serde_json::json;

use super::links::{coin_give_event, pay_merchant, pay_upgrade, refund_merchant};
use super::{PayTarget, clear_pending, find_pay_target, key_of, offer_target, site_payable};
use crate::building::tavern::of_tavern;
use crate::building::upgrades::{elite_offer_at, pay_any_offer};
use crate::combat::spots::{pay_combat, refund_combat};
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::island_ref::IslandRef;
use crate::state::node_mark::mark_node;
use crate::state::{Coin, World, WorldValues};
use crate::unit::professions::refund_offer;
use crate::unit::warrior::{near_full_target, pay_sword, refund_sword};
use crate::world::links::{site_cost, upgrade_payable};
use crate::world::vein::gather_of;

/// Go: `refundPending`: wirft gezahltes, aber nicht vollendetes Gold des Spielers `pi` zurück auf den Boden und zieht es
/// beim Ziel ab.
pub fn refund_pending(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, pi: usize) {
    give_back(w, v, isl, pi, false);
}

/// B-1535: Wie `refund_pending`, wenn der Spieler die Taste loslässt: Mit den nativen Regeln liegen die Münzen dann am
/// Boden, und er muss sie wieder einsammeln.
pub fn release_pending(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, pi: usize) {
    give_back(w, v, isl, pi, v.native_rules);
}

fn give_back(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, pi: usize, held: bool) {
    let (key, amount) = (w.players[pi].pay_key.clone(), w.players[pi].pay_amount);
    clear_pending(&mut w.players[pi]);
    let Some(key) = key.filter(|_| amount > 0) else {
        return;
    };
    let (kind, id_text) = key.split_once(':').unwrap_or((key.as_str(), ""));
    let id = id_text.parse::<i64>().unwrap_or(0);
    let back = match kind {
        "site" => refund_site(w, v, isl, id, amount),
        "offer" => refund_offer(w, id_text, amount),
        "merchant" => refund_merchant(w, amount),
        "sword" => refund_sword(w, id, amount),
        "combat" => refund_combat(w, id_text, amount),
        "vagrant" => match w.troop_mut(id).filter(|t| t.is_wild()) {
            Some(t) => {
                let back = amount.min(t.paid_gold);
                t.paid_gold -= back;
                back
            }
            None => 0,
        },
        _ => match w.node_mut(id).filter(|n| !n.marked) {
            Some(n) => {
                let back = amount.min(n.paid_gold);
                n.paid_gold -= back;
                back
            }
            None => 0,
        },
    };
    for _ in 0..back {
        push_coin(w, v, pi, held);
        if let Some(c) = w.coins.last_mut() {
            c.returned = held; // B-1333: keine Übergabe an den Begleiter
        }
    }
}

/// Go: `refundSite`: zieht bis zu `amount` Münzen aus Bau, Ausbau oder Bogen des Platzes `id` zurück und liefert die Anzahl.
pub fn refund_site(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, id: i64, amount: i64) -> i64 {
    let Some(s) = w.site(id) else {
        return 0;
    };
    if !site_payable(w, v, isl, s) {
        return 0;
    }
    let unpaid = s.state == "unpaid";
    let upgrade = !unpaid && upgrade_payable(w, s);
    let Some(s) = w.site_mut(id) else {
        return 0;
    };
    let paid = if unpaid {
        &mut s.paid_gold
    } else if upgrade {
        &mut s.upgrade_paid
    } else {
        &mut s.bow_paid_gold
    };
    let back = amount.min(*paid);
    *paid -= back;
    back
}

/// Go: `payOneCoin`: eine Münze des Spielers `pi` an das Ziel in Reichweite; ohne Ziel fällt sie zu Boden.
pub fn pay_one_coin(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, pi: usize) {
    let target = find_pay_target(w, v, isl, &w.players[pi]);
    let x = w.players[pi].x;
    // Am fertig bezahlten Bauplatz oder vollen Angebot nichts fallen lassen (sonst verliert man beim Festhalten Münzen).
    if target.is_none() && (near_full_target(w, v, x) || elite_offer_at(w, v, isl, x, false).is_some()) {
        return;
    }
    if let Some(PayTarget::Merchant(side)) = &target {
        pay_merchant(w, v, isl, pi, side);
        return;
    }
    let Some(target) = target else {
        return drop_coin(w, v, pi);
    };
    w.players[pi].gold -= 1;
    if !matches!(target, PayTarget::Offer { .. }) {
        coin_give_event(w, pi, &target); // pay_offer meldet selbst (to: offer)
    }
    let key = key_of(w, Some(&target));
    if w.players[pi].pay_key.as_deref() != Some(key.as_str()) {
        refund_pending(w, v, isl, pi);
    }
    w.players[pi].pay_key = Some(key);
    w.players[pi].pay_amount += 1;
    w.players[pi].arrival_shield_for = 0.0; // wer zahlt, handelt (B-1447)
    pay_to_target(w, v, isl, pi, &target);
}

/// Weite und Flugzeit einer auf den Boden geworfenen Münze.
pub const DROP_UNITS: f64 = 0.6;
pub const DROP_SECONDS: f64 = 0.32;

/// Eine Münze aus dem Beutel auf den Boden; der Werfer hebt sie erst nach einer Frist wieder auf.
pub fn drop_coin(w: &mut World, v: &WorldValues, pi: usize) {
    w.players[pi].gold -= 1;
    push_coin(w, v, pi, true);
    if v.native_rules {
        // B-1485: nur für den Klang; `coinGive` zeichnete einen zweiten Flug
        let p = &w.players[pi];
        let ev = event(json!({"player": p.index, "x": unit_x(p.x)}));
        emit(w, "coinDrop", ev);
    }
}

/// Legt eine Münze unter dem Monarchen ab. `held`: Er hebt sie erst nach dem Weggehen wieder auf (B-1529, B-1535).
fn push_coin(w: &mut World, v: &WorldValues, pi: usize, held: bool) {
    let (id, now) = (w.new_id(), w.time);
    let p = &w.players[pi];
    let mut coin = Coin {
        id,
        x: p.x,
        ..Coin::default()
    };
    if held {
        coin.blocked_player_id = Some(p.id);
        coin.blocked_until = now + v.economy.drop_pickup_delay_seconds;
    }
    if v.native_rules && held {
        // B-1478: Die Münze fliegt im Bogen; sie landet unter dem Monarchen, wo sie auch bisher lag
        coin.from_x = p.x - p.facing as f64 * DROP_UNITS;
        (coin.launch_at, coin.lands_at) = (now, now + DROP_SECONDS);
    }
    w.coins.push(coin);
}

/// Go: `paySite`: eine Münze auf Bau, Ausbau oder Bogen des Platzes `id`.
pub fn pay_site(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, pi: usize, id: i64) {
    let Some(s) = w.site(id) else {
        return;
    };
    if s.state == "unpaid" {
        let cost = site_cost(w, isl, s).gold;
        let founds = s.kind == crate::island::founding::FOUNDATION && s.paid_gold + 1 >= cost;
        if founds {
            clear_pending(&mut w.players[pi]);
            return crate::island::founding::found(w);
        }
        if let Some(s) = w.site_mut(id) {
            s.paid_gold += 1;
            if s.paid_gold >= cost {
                s.state = "waitingMaterial".into();
            }
        }
    } else if upgrade_payable(w, s) {
        pay_upgrade(w, isl, id);
    } else if let Some(s) = w.site_mut(id) {
        s.bow_paid_gold += 1;
    }
    if w.site(id).is_some_and(|s| !site_payable(w, v, isl, s)) {
        clear_pending(&mut w.players[pi]);
    }
}

/// Go: `payToTarget` bucht die Münze beim Ziel (Angebot, Schwert, Kampfvariante, Bauplatz, Landstreicher oder Ressource).
pub fn pay_to_target(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, pi: usize, target: &PayTarget) {
    match target {
        PayTarget::Offer { site, idx } => {
            if let Some(o) = offer_target(w, v, *site, *idx) {
                pay_any_offer(w, v, isl, pi, &o);
            }
        }
        PayTarget::Sword(si) => pay_sword(w, v, isl, pi, *si),
        PayTarget::Combat { spot, .. } => pay_combat(w, v, pi, spot),
        PayTarget::Site(id) => pay_site(w, v, isl, pi, *id),
        PayTarget::Troop(id) => pay_vagrant(w, v, pi, *id),
        PayTarget::Node(id) => pay_node(w, v, pi, *id),
        PayTarget::Merchant(_) => {} // der Händler zahlt über `pay_merchant`, nie hier
    }
}

/// Der Zweig `default` von `payToTarget`: eine Markier-Münze auf die Ressource `id`; voll bezahlt wird sie markiert.
fn pay_node(w: &mut World, v: &WorldValues, pi: usize, id: i64) {
    let Some(n) = w.nodes.iter_mut().find(|n| n.id == id) else {
        return;
    };
    n.paid_gold += 1;
    let mark_cost = gather_of(v, &n.kind).map_or(0, |g| g.mark_cost);
    if n.paid_gold >= mark_cost {
        mark_node(n, &w.players[pi]);
        clear_pending(&mut w.players[pi]);
    }
}

/// Go: `payVagrant`: eine Rekrutier-Münze für den Landstreicher `id`; voll bezahlt wird er zum Bauern.
fn pay_vagrant(w: &mut World, v: &WorldValues, pi: usize, id: i64) {
    let Some(t) = w.troop_mut(id) else {
        return;
    };
    t.paid_gold += 1;
    let (paid, anchor) = (t.paid_gold, t.anchor_x);
    if paid < recruit_price(w, v, anchor) {
        return;
    }
    become_citizen(w, v, id, w.players[pi].index);
    clear_pending(&mut w.players[pi]);
}

/// Münzen, die ein Landstreicher mit dem Anker `anchor` kostet (Gast der Taverne: ihr Preis).
pub(crate) fn recruit_price(w: &World, v: &WorldValues, anchor: f64) -> i64 {
    let tavern = v.buildings.get("tavern").filter(|_| of_tavern(w, v, anchor));
    let cost = tavern.map_or_else(
        || v.troops.get("vagrant").map_or(0, |t| t.recruit_cost.gold),
        |b| b.vagrants.cost,
    );
    // ponytail: `recruitCost?.gold ?? 1` in TS; ein ausdrückliches gold: 0 in data/troops.json würde hier 1 kosten.
    if cost == 0 { 1 } else { cost }
}

/// B-1473: Der Landstreicher hat sich eine Münze geholt; `by` ist, wer sie fallen ließ.
pub(crate) fn hire(w: &mut World, v: &WorldValues, ti: usize, by: Option<i64>) {
    let id = w.troops[ti].id;
    let companion = || w.companions.by_id(by?).map(|c| c.index); // B-1333
    let player = w.players.iter().find(|p| Some(p.id) == by).map(|p| p.index);
    let index = player.or_else(companion).unwrap_or(0);
    become_citizen(w, v, id, index);
}

fn become_citizen(w: &mut World, v: &WorldValues, id: i64, index: i64) {
    let hub_x = w.hub_x;
    let Some(t) = w.troop_mut(id) else {
        return;
    };
    let hp = v.troops.get("peasant").map_or(0.0, |t| t.hp);
    let from = t.anchor_x;
    t.serve();
    t.hp = hp;
    t.max_hp = hp;
    t.anchor_x = hub_x;
    t.target_x = t.x;
    t.job = None;
    t.paid_gold = 0;
    w.events.push(event(json!({"type": "recruited", "player": index})));
    if let Some(c) = w.camps.iter_mut().find(|c| c.x == from) {
        c.taken += 1; // B-1475
    }
}
