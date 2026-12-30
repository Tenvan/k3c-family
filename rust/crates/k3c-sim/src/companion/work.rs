//! Münzen und Bauen der Begleiter. Zum Zahlen steht der Begleiter für die Dauer des Aufrufs als Spieler am Ende von
//! `World::players` (`as_player`): So gelten Preise, Anzahlungen und Erstattung genau wie beim Monarchen.

use k3c_data::companion::CompanionData;
use serde_json::json;

use super::{Companion, CompanionCommand};
use crate::combat::spots::SpotKind;
use crate::economy::pay::{drop_coin, release_pending};
use crate::economy::{PayTarget, find_pay_target, key_of, pay_one_coin, refund_pending};
use crate::events::build_progress_event;
use crate::state::common::event;
use crate::state::links::{emit, unit_x};
use crate::state::{Coin, IslandRef, Player, Site, World, WorldValues};
use crate::unit::fetch::FETCH_UNITS;
use crate::unit::jobs::build_time;

/// Führt `f` mit dem Begleiter `ci` als Spieler `pi` aus. Ereignisse mit seinem Index tragen danach auch `companion`.
fn as_player<R>(w: &mut World, ci: usize, f: impl FnOnce(&mut World, usize) -> R) -> R {
    let c = &mut w.companions.list[ci];
    let index = c.index;
    let stand_in = Player {
        id: c.id,
        index,
        x: c.x,
        facing: c.facing,
        gold: c.gold,
        pay_key: c.pay_key.take(),
        pay_amount: c.pay_amount,
        banner: 1, // wer eins trägt, bekommt kein zweites angeboten: Das Banner gehört den Monarchen
        ..Player::default()
    };
    let (pi, first) = (w.players.len(), w.events.len());
    w.players.push(stand_in);
    let out = f(w, pi);
    if let Some(p) = w.players.pop() {
        let c = &mut w.companions.list[ci];
        (c.gold, c.pay_key, c.pay_amount) = (p.gold, p.pay_key, p.pay_amount);
        c.toss_x = p.toss_x.or(c.toss_x);
    }
    let own = w.events.iter_mut().skip(first);
    for ev in own.filter(|e| e.get("player").and_then(serde_json::Value::as_i64) == Some(index)) {
        ev.insert("companion".to_string(), json!(index));
    }
    out
}

/// Jeden Bau und Ausbau zahlt er mit. Horn und Banner führen die Truppen, der Händler tauscht Vorrat gegen Gold: Das bleibt den
/// Monarchen. Treppe, Fracht, Reittier, Einsiedler und besondere Bauten lösen eigene Wege der Monarchen aus (`step_players`).
pub(super) fn may_pay(t: &PayTarget) -> bool {
    match t {
        PayTarget::Combat { spot, .. } => !matches!(spot.kind, SpotKind::Trigger | SpotKind::Banner),
        PayTarget::Merchant(_) => false,
        _ => true,
    }
}

/// Zahlen im Takt der Monarchen; Loslassen und Weggehen geben eine Anzahlung zurück.
pub(super) fn pay(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ci: usize, cmd: &CompanionCommand) {
    let c = &mut w.companions.list[ci];
    let pressed = cmd.pay && !c.paying;
    c.paying = cmd.pay;
    let due = cmd.pay && c.pay_cooldown <= 0.0 && c.gold > 0;
    if due {
        c.pay_cooldown = v.economy.pay_interval_seconds;
    }
    if !due && c.pay_key.is_none() {
        return;
    }
    as_player(w, ci, |w, pi| {
        if due {
            match find_pay_target(w, v, isl, &w.players[pi]) {
                Some(t) if may_pay(&t) => pay_one_coin(w, v, isl, pi),
                // neben einem Bau verliert nur ein neuer Druck eine Münze, nicht das Festhalten
                None if !pressed => pay_one_coin(w, v, isl, pi),
                _ if pressed => drop_coin(w, v, pi),
                _ => {}
            }
        }
        let Some(key) = w.players[pi].pay_key.clone() else {
            return;
        };
        if !cmd.pay {
            release_pending(w, v, isl, pi);
        } else if key_of(w, find_pay_target(w, v, isl, &w.players[pi]).as_ref()) != key {
            refund_pending(w, v, isl, pi);
        }
    });
}

/// Eine angefangene Zahlung fällt zurück auf den Boden.
pub(super) fn refund(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ci: usize) {
    if w.companions.list[ci].pay_key.is_some() {
        as_player(w, ci, |w, pi| refund_pending(w, v, isl, pi));
    }
    w.companions.list[ci].paying = false;
}

/// Münzen am Boden, die kein Monarch genommen hat, gehen an den ersten Begleiter in Reichweite mit Platz im Beutel.
pub(super) fn collect(w: &mut World, v: &WorldValues, cfg: &CompanionData, isl: Option<&mut IslandRef>) {
    let reach = v.economy.pickup_range_units;
    let hiring = !(w.unfounded && crate::island::founding::spare_gold(w, v) <= 0);
    let mut coins = std::mem::take(&mut w.coins);
    let mut collected = 0;
    coins.retain(|c| {
        let blocked = |o: &Companion| c.blocked_player_id == Some(o.id) && w.time < c.blocked_until;
        let taker = w
            .companions
            .list
            .iter()
            .position(|o| o.awake() && o.gold < cfg.purse_max && (o.x - c.x).abs() <= reach && !blocked(o));
        let Some(ci) = taker.filter(|_| w.time >= c.lands_at && !(hiring && for_vagrant(w, c)) && !of_monarch(w, c))
        else {
            return true;
        };
        w.companions.list[ci].gold += 1;
        collected += 1;
        let index = w.companions.list[ci].index;
        let ev = json!({"player": index, "companion": index, "x": unit_x(c.x)});
        emit(w, "coinPickup", event(ev));
        false
    });
    w.coins = coins;
    if let Some(i) = isl {
        i.gold_collected += collected;
    }
}

/// Eine frisch geworfene Münze neben einem Landstreicher gehört ihm (B-1473, wie in `economy::collect_coins`).
fn for_vagrant(w: &World, c: &Coin) -> bool {
    let fresh = c.blocked_player_id.is_some() && w.time < c.blocked_until;
    fresh && w.troops.iter().any(|t| t.is_wild() && (t.x - c.x).abs() <= FETCH_UNITS)
}

/// Gold, das ein Monarch nicht hergeben wollte und gerade selbst nicht nehmen kann: beim Treffer verloren oder als
/// Anzahlung zurückbekommen. Solange seine Sperre gilt,
/// bleibt es liegen; was er hingeworfen hat, ist eine Übergabe.
fn of_monarch(w: &World, c: &Coin) -> bool {
    let lost = (c.loot || c.returned) && w.time < c.blocked_until;
    lost && w.players.iter().any(|p| Some(p.id) == c.blocked_player_id)
}

/// Steht der Werfer `id` als Begleiter noch bei seiner Münze an `x`? Dann bleibt sie für ihn gesperrt (B-1529).
pub(crate) fn stands_at(w: &World, id: Option<i64>, x: f64, reach: f64) -> bool {
    w.companions
        .list
        .iter()
        .any(|c| Some(c.id) == id && (c.x - x).abs() <= reach)
}

/// Mitbauen: Wer still an einer Baustelle steht, an der gerade jemand arbeitet, bringt sie schneller voran.
pub(super) fn build(w: &mut World, v: &WorldValues, cfg: &CompanionData, ci: usize, cmd: &CompanionCommand, dt: f64) {
    let c = &mut w.companions.list[ci];
    c.building = None;
    if !c.awake() || cmd.move_x != 0.0 || cmd.attack {
        return;
    }
    let (x, open) = (c.x, |s: &&Site| {
        s.state == "waitingWorker" || s.upgrade == "waitingWorker"
    });
    let sites = w.sites.iter().chain(w.hub_site.as_ref()).filter(open);
    let near = sites.filter(|s| (s.x - x).abs() <= cfg.build.range_units);
    let Some(site) = near.min_by(|a, b| (a.x - x).abs().total_cmp(&(b.x - x).abs())) else {
        return;
    };
    let (sid, sx, before) = (site.id, site.x, site.build_progress);
    let busy = w.troops.iter().any(|t| {
        let at_work = (t.x - sx).abs() <= cfg.build.worker_units;
        at_work && t.job.as_ref().is_some_and(|j| j.r#type == "build" && j.site_id == sid)
    });
    if !busy {
        return;
    }
    let step = dt * cfg.build.factor / build_time(w, v, site).max(0.1);
    if let Some(s) = w.site_mut(sid) {
        s.build_progress = (before + step).min(1.0); // fertig macht es der Arbeiter
    }
    w.companions.list[ci].building = Some(sid);
    build_progress_event(w, sid, before);
}
