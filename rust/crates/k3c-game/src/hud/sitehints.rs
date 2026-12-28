//! Hinweise an den Zahlstellen vor dem Tor (NW10.6, NW16.1): Horn und Banner mit Taste und Preis, sonst der erste Schritt,
//! der am Horn (B-1243) oder für den Ausbau von Turm und Mauer (B-1251) noch fehlt. Liest nur, die Regeln stehen in
//! `k3c_sim::combat` und `k3c_sim::hub`.

use super::hints::HintKind;
use super::texts::{tf, tr};
use k3c_sim::combat::{CombatSpot, SpotKind, TriggerNeed, combat_spots, combat_target, trigger_need};
use k3c_sim::economy::{PayTarget, find_pay_target};
use k3c_sim::hub::locked_by_hub;
use k3c_sim::state::{IslandRef, Player, Site, World, WorldValues};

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
        SpotKind::Trigger if p.gold < st.price - st.paid => return None, // `missing_step` nennt den Preis
        SpotKind::Trigger if st.recall => HintKind::Recall,
        SpotKind::Trigger => HintKind::Attack,
        SpotKind::Banner => HintKind::Follow,
        SpotKind::Shield | SpotKind::Gate => return None,
    };
    Some((kind, st.price))
}

/// Der fehlende Schritt in Zahl-Reichweite, nur im Stand. Der Grund am Horn steht immer da (B-1243): Er nennt keine
/// Taste, und am Tor liegen Mauer und Turm oft näher als das Horn. Sonst gilt der nächste Ort (Horn, Turm oder Mauer),
/// und nur, wenn kein bezahlbarer Bauplatz gleich nah oder näher liegt.
pub fn missing_step(w: &World, p: &Player, isl: Option<&IslandRef>) -> Option<(HintKind, i64)> {
    if p.vx.abs() >= HALT_SPEED {
        return None;
    }
    let v = w.vals.as_ref()?;
    let horn = horn_missing(w, v, p);
    if let Some((_, kind @ HintKind::HornNeeds(_), n)) = horn {
        return Some((kind, n));
    }
    // Bei gleichem Abstand gewinnt das Horn: `min_by` behält das erste
    let (away, kind, n) = [horn, locked_site(w, v, p)]
        .into_iter()
        .flatten()
        .min_by(|a, b| a.0.total_cmp(&b.0))?;
    if let Some(PayTarget::Site(id)) = find_pay_target(w, v, isl, p) {
        let site = w.sites.iter().chain(&w.hub_site).find(|s| s.id == id);
        if site.is_some_and(|s| (s.x - p.x).abs() <= away) {
            return None;
        }
    }
    Some((kind, n))
}

/// Was am Horn in Reichweite fehlt: Abstand, Hinweis und Preis.
fn horn_missing(w: &World, v: &WorldValues, p: &Player) -> Option<(f64, HintKind, i64)> {
    let away = |s: &CombatSpot| (s.x - p.x).abs();
    let horn = combat_spots(w, v)
        .into_iter()
        .filter(|s| s.kind == SpotKind::Trigger && away(s) <= v.economy.pay_range_units)
        .min_by(|a, b| away(a).total_cmp(&away(b)))?;
    let st = horn.state_for(w, v, p);
    let kind = match trigger_need(w, v, &horn) {
        Some(need) => HintKind::HornNeeds(need),
        None if st.payable && p.gold < st.price - st.paid => HintKind::HornGold,
        None => return None,
    };
    Some((away(&horn), kind, st.price))
}

/// Der nächste Turm oder die nächste Mauer in Reichweite, wenn dort die Hub-Stufe den Ausbau sperrt (B-1251): Abstand,
/// Hinweis und nötige Stufe.
fn locked_site(w: &World, v: &WorldValues, p: &Player) -> Option<(f64, HintKind, i64)> {
    let away = |s: &Site| (s.x - p.x).abs();
    let site = w
        .sites
        .iter()
        .filter(|s| matches!(s.kind.as_str(), "tower" | "wall") && s.state == "built")
        .filter(|s| away(s) <= v.economy.pay_range_units)
        .min_by(|a, b| away(a).total_cmp(&away(b)))?;
    Some((away(site), HintKind::NeedsHub, locked_by_hub(w, site)?))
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
