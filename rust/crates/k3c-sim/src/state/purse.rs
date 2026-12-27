//! Geldsack (Port von `engine/sim/purse.go`): Der Beutel eines Spielers hat drei Größen. Größe 1 ist der Grundwert
//! (`economy.purse.maxGold`), Größe 2 und 3 lernt der Spieler als Passive purseMedium und purseLarge. Jede Größe ist die
//! Münz-Obergrenze des Spielers; die Größe wird berechnet, nicht gespeichert. Kein gelernter Beutel fasst weniger als der
//! Grundwert (B-1388).

use k3c_data::monarch::SkillEffect;

use super::links::{skill_ref, values};
use super::{IslandRef, Player, World, WorldValues};
use crate::island::storage::purse_max;

/// Go: `PurseSize`: die Größe 1 bis 3 des Geldsacks von `p`, für das HUD (die höchste gelernte Stufe).
pub fn purse_size(w: &World, p: &Player) -> i64 {
    purse_skill(w, p).0
}

/// Go: `PurseMaxOf`: die Münz-Obergrenze von `p`: Grundwert oder gelernte Größe, dazu der Dev-Bonus der Insel (`purse_max`).
pub fn purse_max_of(w: &World, p: &Player, isl: Option<&IslandRef>) -> i64 {
    let (_, gold) = purse_skill(w, p);
    let v = values(w);
    if gold == 0 {
        return purse_max(&v, isl);
    }
    gold + purse_max(&v, isl) - v.economy.purse.max_gold
}

/// Die wirksame Obergrenze eines Geldsack-Skills, für Simulation, Anzeige und Skill-Text: sein `maxGold`, aber nie weniger
/// als der Grundwert. B-1502: mit `WorldValues::native_rules` ist es der Grundwert mal der Sackgröße (2, 3), damit die
/// Stufen mit jedem Startlimit mitwachsen; die Go-Läufe nehmen `maxGold`.
pub fn learned_purse(v: &WorldValues, e: &SkillEffect) -> i64 {
    if v.native_rules {
        v.economy.purse.max_gold * e.size.max(1)
    } else {
        e.max_gold
    }
}

/// Dasselbe zum Skill `id`, für seinen Text im Skill-Menü; 0, wenn er kein Geldsack ist.
pub fn purse_of_skill(v: &WorldValues, id: &str) -> i64 {
    skill_ref(v, id)
        .filter(|s| s.effect.r#type == "purse")
        .map_or(0, |s| learned_purse(v, &s.effect))
}

/// Go: `purseSkill`: Größe und Obergrenze des besten gelernten Geldsack-Skills von `p` (Größe 1 und Obergrenze 0 ohne Skill).
pub fn purse_skill(w: &World, p: &Player) -> (i64, i64) {
    let (mut size, mut max_gold) = (1, 0);
    for id in &p.skills {
        let v = values(w);
        if let Some(s) = skill_ref(&v, id)
            && s.kind == "passive"
            && s.effect.r#type == "purse"
            && s.effect.size > size
        {
            (size, max_gold) = (s.effect.size, learned_purse(&v, &s.effect));
        }
    }
    (size, max_gold)
}
