//! Texte der gemalten Skill-Seite (`drawskills.rs`) zum gewählten Eintrag: Name, Zeile mit Linie und Zustand, ein Satz mit
//! den Werten aus `data/monarch.json`, Abklingzeit, Reichweite und belegte Taste. Gebaut wird nur bei Änderung, zusammen mit
//! dem Menü (`skilltext.rs`).

use k3c_data::monarch::SkillEffect;
use k3c_platform::FIRST_FREE;
use k3c_sim::skills::MAIN_SLOTS;

use super::data::{SkillInfo, line_name, skill_catalog};
use super::glyphs::{GLYPH_ACTIONS, Glyph, glyph_of, text_glyph};
use super::skillmenu::{MenuEntry, RESPEC_ID};
use super::skilltext::{MenuKey, menu_title, skill_name, tier_name};
use super::texts::{Arg, tf, tr};
use super::values::SEP;
use crate::view::profile::PROFILE_GAMEPAD;

/// Zustand eines Skills im Baum.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Bloom {
    #[default]
    Closed,
    Ready,
    Learned,
}

pub fn bloom_of(e: &MenuEntry) -> Bloom {
    match e {
        e if e.learned => Bloom::Learned,
        e if e.learnable => Bloom::Ready,
        _ => Bloom::Closed,
    }
}

/// Fact ist ein Wert unter dem Satz: Beschriftung und Zahl.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Fact {
    pub label: String,
    pub value: String,
}

/// SkillPage ist alles, was die Seite über den gewählten Eintrag schreibt.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct SkillPage {
    pub title: String,
    /// Eintrag zum Zurücksetzen; leer, wenn es gerade nicht geht
    pub respec: String,
    pub name: String,
    pub tag: String,
    pub text: String,
    pub cooldown: Option<Fact>,
    pub range: Option<Fact>,
    pub key_label: String,
    /// Taste des Slots; ohne Schlüssel und Beschriftung liegt der Skill auf keiner
    pub key: Glyph,
}

/// Weite der Wirkung: Zielweite, sonst Radius, sonst Aura (0: nur der König selbst).
pub fn reach(e: &SkillEffect) -> f64 {
    [e.range, e.radius, e.aura]
        .into_iter()
        .find(|v| *v > 0.0)
        .unwrap_or(0.0)
}

/// Zahl ohne überflüssige Nachkommastellen.
fn number(v: f64) -> Arg {
    Arg::Float((v * 10.0).round() / 10.0)
}

fn percent(v: f64) -> Arg {
    Arg::Int((v.abs() * 100.0).round() as i64)
}

/// Satz zum Skill `id` mit seinen Werten; `gold` = Obergrenze des Beutels, wie sie in dieser Welt gilt.
fn sentence(lang: &str, id: &str, e: &SkillEffect, gold: i64) -> String {
    let every = if e.per_second > 0.0 { 1.0 / e.per_second } else { 0.0 };
    tf(
        lang,
        &format!("skill.text.{id}"),
        &[
            ("back", number(e.back_damage)),
            ("bonus", percent(e.damage_bonus)),
            ("chance", percent(e.chance)),
            ("cool", percent(e.cooldown_bonus)),
            ("cut", percent(e.reduction)),
            ("def", number(e.defense)),
            ("dmg", number(e.damage)),
            ("every", number(every)),
            ("gold", gold.into()),
            ("heal", number(e.amount)),
            ("hp", number(e.hp)),
            ("nth", e.free_hit_every.into()),
            ("per", number(e.per_second)),
            ("slow", percent(e.factor)),
            ("speed", percent(e.speed_bonus)),
            ("spell", percent(e.spell_bonus)),
            ("time", number(e.duration)),
        ],
    )
}

fn tag(lang: &str, e: &MenuEntry) -> String {
    let state = match bloom_of(e) {
        Bloom::Learned => "skill.learned",
        Bloom::Ready => "skill.learnable",
        Bloom::Closed => "skill.closed",
    };
    let passive = if e.passive {
        format!("{SEP}{}", tr(lang, "skill.passive"))
    } else {
        String::new()
    };
    let (line, tier) = (line_name(&e.line), tier_name(e.tier));
    format!("{line} {tier}{passive}{SEP}{}", tr(lang, state))
}

/// build_page baut die Seite zum Eintrag unter dem Cursor.
pub fn build_page(k: &MenuKey, entries: &[MenuEntry]) -> SkillPage {
    let lang = k.lang.as_str();
    let mut p = SkillPage {
        title: menu_title(lang, k.points),
        ..SkillPage::default()
    };
    if entries.last().is_some_and(|e| e.id == RESPEC_ID) {
        p.respec = tr(lang, "skill.respec").to_string();
    }
    let Some(e) = usize::try_from(k.cursor).ok().and_then(|i| entries.get(i)) else {
        return p;
    };
    if e.id == RESPEC_ID {
        p.name.clone_from(&p.respec);
        p.text = sentence(lang, RESPEC_ID, &SkillEffect::default(), 0);
        return p;
    }
    let found = skill_catalog().iter().find(|s| s.id == e.id);
    let info = found.cloned().unwrap_or_else(SkillInfo::default);
    let fact = |key: &str, value: String| Fact {
        label: tr(lang, key).to_string(),
        value,
    };
    p.name = skill_name(lang, &e.id);
    p.tag = tag(lang, e);
    p.text = sentence(lang, &e.id, &info.effect, k.gold);
    p.cooldown = (info.cooldown > 0.0).then(|| fact("skill.cooldown", format!("{} s", info.cooldown)));
    let far = reach(&info.effect);
    p.range = (far > 0.0).then(|| fact("skill.range", far.to_string()));
    let slot = k.slots.iter().position(|id| *id == e.id);
    if let Some(key) = slot.and_then(|slot| slot_key(lang, slot, &k.profile)) {
        (p.key_label, p.key) = (tr(lang, "skill.key").to_string(), key);
    }
    p
}

/// Taste des Platzes `slot`: die ersten vier fest, jeder weitere liegt am Controller auf einer Zusatztaste mit der Nummer,
/// die auch der Tasten-Test zeigt (B-1582). An der Tastatur gibt es dafür keine.
fn slot_key(lang: &str, slot: usize, profile: &str) -> Option<Glyph> {
    if slot < MAIN_SLOTS {
        return Some(glyph_of(lang, GLYPH_ACTIONS[4 + slot], profile));
    }
    let number = FIRST_FREE as usize + slot - MAIN_SLOTS + 1;
    (profile == PROFILE_GAMEPAD).then(|| text_glyph(&tf(lang, "skill.extra", &[("n", (number as i64).into())])))
}

#[cfg(test)]
#[path = "skillpage_tests.rs"]
mod skillpage_tests;
