//! Hinweise, die am Ort hängen: Treppe (B-1385) und Lager (B-1475).

use k3c_sim::state::{IslandRef, Player, World};
use k3c_sim::world::travel::stairs_at;

use super::hints::{HintKey, HintKind};

/// So nah steht der Monarch „vor dem Lager“ (Units).
const AT_CAMP: f64 = 4.0;

/// An einer gebauten Treppe (B-1385).
pub(super) fn stairs_key(lang: &str, w: &World, isl: Option<&IslandRef>, p: &Player) -> Option<HintKey> {
    let up = stairs_at(w, isl, p)?.via == "stairsUp";
    Some(HintKey {
        lang: lang.to_string(),
        kind: if up { HintKind::StairsUp } else { HintKind::StairsDown },
        ..Default::default()
    })
}

/// Der Hinweis vor einem Lager (B-1475).
pub(super) fn camp_key(lang: &str, w: &World, x: f64) -> Option<HintKey> {
    let (taken, total) = camp_at(w, x)?;
    Some(HintKey {
        lang: lang.to_string(),
        kind: HintKind::Camp,
        name: total.to_string(),
        n: taken,
    })
}

/// Das Lager bei `x`: heute abgeholt und zusammen (abgeholt plus wartend).
fn camp_at(w: &World, x: f64) -> Option<(i64, i64)> {
    let camp = w.camps.iter().find(|c| (c.x - x).abs() <= AT_CAMP)?;
    let waiting = k3c_sim::building::tavern::vagrants_at(w, camp.x);
    Some((camp.taken, camp.taken + waiting))
}
