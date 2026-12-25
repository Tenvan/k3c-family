//! Hinweise an den Zahlstellen vor dem Tor (NW10.6, NW16.1): Horn und Banner mit Taste und Preis, sonst der erste Schritt,
//! der am Horn noch fehlt (B-1243). Liest nur, die Regeln stehen in `k3c_sim::combat`.

use super::hints::HintKind;
use super::texts::{tf, tr};
use k3c_sim::combat::{SpotKind, TriggerNeed, combat_cost, combat_spots, combat_target, trigger_need};
use k3c_sim::economy::{PayTarget, find_pay_target};
use k3c_sim::state::{IslandRef, Player, World};

/// Langsamer als so viele Units je Sekunde hält der Monarch: Beim Vorbeireiten blitzt sonst jeder fehlende Schritt auf.
const HALT_SPEED: f64 = 0.5;

/// Horn oder Banner mit vollem Preis, wenn genau diese Zahlstelle das Zahlziel des Monarchen `p` ist und sein Gold reicht.
/// Erst die billige Frage nach einer Zahlstelle in Reichweite, dann das volle Zahlziel.
pub fn combat_hint(w: &World, p: &Player, isl: Option<&IslandRef>) -> Option<(HintKind, i64)> {
    let v = w.vals.as_ref()?;
    combat_target(w, v, p).filter(|s| s.kind != SpotKind::Shield)?;
    let PayTarget::Combat { spot, .. } = find_pay_target(w, v, isl, p)? else {
        return None;
    };
    let st = spot.state_for(w, v, p);
    let kind = match spot.kind {
        SpotKind::Trigger if p.gold < st.price - st.paid => return None, // `horn_missing` nennt den Preis
        SpotKind::Trigger if st.recall => HintKind::Recall,
        SpotKind::Trigger => HintKind::Attack,
        SpotKind::Banner => HintKind::Follow,
        SpotKind::Shield => return None,
    };
    Some((kind, st.price))
}

/// Der erste fehlende Schritt am Horn in Zahl-Reichweite, dazu der Preis: nur im Stand und nur, wenn kein bezahlbarer
/// Bauplatz gleich nah oder näher liegt.
pub fn horn_missing(w: &World, p: &Player, isl: Option<&IslandRef>) -> Option<(HintKind, i64)> {
    if p.vx.abs() >= HALT_SPEED {
        return None;
    }
    let v = w.vals.as_ref()?;
    let away = |x: f64| (x - p.x).abs();
    let horn = combat_spots(w, v)
        .into_iter()
        .filter(|s| s.kind == SpotKind::Trigger && away(s.x) <= v.economy.pay_range_units)
        .min_by(|a, b| away(a.x).total_cmp(&away(b.x)))?;
    if let Some(PayTarget::Site(id)) = find_pay_target(w, v, isl, p) {
        let site = w.sites.iter().chain(&w.hub_site).find(|s| s.id == id);
        if site.is_some_and(|s| away(s.x) <= away(horn.x)) {
            return None;
        }
    }
    let price = combat_cost(v, SpotKind::Trigger);
    if let Some(need) = trigger_need(w, v, &horn) {
        return Some((HintKind::HornNeeds(need), price));
    }
    let st = horn.state_for(w, v, p);
    (st.payable && p.gold < st.price - st.paid).then_some((HintKind::HornGold, price))
}

/// Der Text zu einem fehlenden Schritt am Horn.
pub fn need_text(lang: &str, need: TriggerNeed) -> String {
    let key = match need {
        TriggerNeed::HubLevel(n) => return tf(lang, "hint.hornHub", &[("n", n.into())]),
        TriggerNeed::Fetching => "hint.hornFetching",
        TriggerNeed::Warrior => "hint.hornWarrior",
        TriggerNeed::Shield => "hint.hornShield",
        TriggerNeed::Away => "hint.hornAway",
        TriggerNeed::Target => "hint.hornTarget",
    };
    tr(lang, key).to_string()
}

#[cfg(test)]
#[path = "combat_hints_tests.rs"]
mod combat_hints_tests;
#[cfg(test)]
#[path = "sitehints_tests.rs"]
mod sitehints_tests;
