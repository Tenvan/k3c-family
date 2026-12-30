//! Begleiter im Spielstand: Beutel und Monarch. Nach dem Laden wartet jeder, bis ihn ein Spieler wieder steuert (`join`).

use serde::{Deserialize, Serialize};

use super::{Companion, FIRST_INDEX};
use crate::island::Island;
use crate::state::Fehler;

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct CompanionSave {
    pub index: i64,
    /// Spieler-Index seines Monarchen.
    pub lord: i64,
    pub gold: i64,
}

pub(crate) fn to_save(isl: &Island) -> Vec<CompanionSave> {
    let all = isl.stages.iter().flat_map(|w| &w.companions.list);
    let mut out: Vec<CompanionSave> = all
        .map(|c| CompanionSave {
            index: c.index,
            lord: c.lord,
            gold: c.gold,
        })
        .collect();
    out.sort_by_key(|c| c.index);
    out
}

/// Stellt die gespeicherten Begleiter zu ihren Monarchen (nach `place_players`).
pub(crate) fn restore(isl: &mut Island, saved: &[CompanionSave]) -> Result<(), Fehler> {
    for (i, s) in saved.iter().enumerate() {
        let twice = saved[..i].iter().any(|o| o.index == s.index);
        if s.index < FIRST_INDEX || s.gold < 0 || twice {
            return Err(Fehler::Spielstand(format!(
                "spielstand: Begleiter {} ungültig",
                s.index
            )));
        }
        let Some(si) = isl.stage_of(s.lord) else {
            return Err(Fehler::Spielstand(format!(
                "spielstand: Begleiter {} ohne Monarch {}",
                s.index, s.lord
            )));
        };
        let w = &mut isl.stages[si];
        let Some(max) = w.companions.cfg.as_ref().map(|c| c.purse_max) else {
            continue; // ohne native Regeln gibt es keine
        };
        let c = Companion {
            index: s.index,
            gold: s.gold.min(max),
            free: true,
            ..Companion::default()
        };
        super::travel::settle(w, c, s.lord, "join");
    }
    Ok(())
}
