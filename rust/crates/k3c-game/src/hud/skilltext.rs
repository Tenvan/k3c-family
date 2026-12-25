//! Texte der Skill-Seite und der Medaillons (Port von `native/k3c-game/hud/skilltext.go`, B-755): Namen, Stufen,
//! Überschrift, Bedienhinweis und der Schlüssel, von dem sie abhängen.

use super::glyphs::glyph_of;
use super::keyline::{KeyLine, arg, new_key_line, text_part};
use super::skillmenu::{MenuEntry, RESPEC_ID, SlotView};
use super::texts::{has, tf, tr};
use crate::view::profile::PROFILE_GAMEPAD;

const TIER_NAMES: [&str; 5] = ["", "I", "II", "III", "IV"];

/// skill_name ist der Name eines Skills in der Sprache (`skill.name.<id>`); ohne Text entsteht er aus der ID
/// („shieldBash“ → „Shield Bash“).
pub fn skill_name(lang: &str, id: &str) -> String {
    let key = format!("skill.name.{id}");
    if has(&key) {
        return tr(lang, &key).to_string();
    }
    let mut b = String::with_capacity(id.len() + 2);
    for (i, r) in id.chars().enumerate() {
        if i == 0 {
            b.extend(r.to_uppercase());
        } else {
            if r.is_uppercase() {
                b.push(' ');
            }
            b.push(r);
        }
    }
    b
}

/// tier_name ist die Stufe in römischen Zahlen.
pub fn tier_name(tier: i64) -> String {
    usize::try_from(tier)
        .ok()
        .and_then(|t| TIER_NAMES.get(t))
        .map_or_else(|| tier.to_string(), |t| (*t).to_string())
}

/// menu_title ist die Überschrift mit den freien Punkten, bei einem in der Einzahl.
pub fn menu_title(lang: &str, points: i64) -> String {
    let key = if points == 1 { "skill.titleOne" } else { "skill.title" };
    tf(lang, key, &[("n", points.into())])
}

/// MenuKey ist alles, wovon der Text des Menüs abhängt.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct MenuKey {
    /// Sprache
    pub lang: String,
    /// Eingabe-Profil des Spielers (B-894)
    pub profile: String,
    pub cursor: i64,
    pub points: i64,
    pub n: usize,
    pub learned: u64,
    pub learnable: u64,
    pub respec: bool,
    pub slots: [String; 4],
    /// Obergrenze des gewählten Geldsack-Skills in dieser Welt (`learned_purse` der Sim); 0 bei jedem anderen Eintrag
    pub gold: i64,
}

/// new_menu_key fasst Einträge, Punkte und Slots zusammen.
pub fn new_menu_key(
    lang: &str,
    profile: &str,
    cursor: i64,
    points: i64,
    entries: &[MenuEntry],
    slots: &[SlotView; 4],
) -> MenuKey {
    let mut k = MenuKey {
        lang: lang.to_string(),
        profile: profile.to_string(),
        cursor,
        points,
        n: entries.len(),
        slots: std::array::from_fn(|i| slots[i].skill.clone()),
        ..MenuKey::default()
    };
    for (i, e) in entries.iter().enumerate() {
        if e.id == RESPEC_ID {
            k.respec = true;
        } else if i < 64 && e.learned {
            k.learned |= 1 << i;
        }
        if i < 64 && e.learnable {
            k.learnable |= 1 << i;
        }
    }
    k
}

/// menu_line ist der Bedienhinweis mit den Tasten des Eingabe-Profils; am Pad schließt B (ohne Bild; Steuerkreuz ↓ wählt
/// im offenen Menü weiter).
pub fn menu_line(lang: &str, profile: &str) -> KeyLine {
    let menu = if profile == PROFILE_GAMEPAD {
        text_part("B")
    } else {
        glyph_of(lang, "skillMenu", profile)
    };
    new_key_line(
        tr(lang, "skill.hint"),
        &[
            move_arg(lang, profile),
            arg("ok", vec![glyph_of(lang, "confirm", profile)]),
            arg("menu", vec![menu]),
        ],
    )
}

/// move_arg sind die Tasten zum Wählen (Platzhalter `move`): am Pad die Pfeile als Text, an der Tastatur Links und
/// Rechts des Eingabe-Profils.
pub(super) fn move_arg(lang: &str, profile: &str) -> super::keyline::LineArg {
    if profile == PROFILE_GAMEPAD {
        return arg("move", vec![text_part("◄ ►")]);
    }
    arg(
        "move",
        vec![
            glyph_of(lang, "left", profile),
            text_part(" / "),
            glyph_of(lang, "right", profile),
        ],
    )
}

#[cfg(test)]
#[path = "skillname_tests.rs"]
mod skillname_tests;
