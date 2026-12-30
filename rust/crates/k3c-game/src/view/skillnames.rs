//! Namen der Skills in beiden Sprachen: eine Quelle für Skill-Seite, Medaillons und Cheat-Menü.

use super::settings::LANGUAGE_ENGLISH;

/// Skill-ID aus `data/monarch.json`, deutscher und englischer Name.
pub const SKILL_NAMES: &[(&str, &str, &str)] = &[
    ("arcanePower", "Arkane Macht", "Arcane Power"),
    ("armorAura", "Rüstungsaura", "Armor Aura"),
    ("backstab", "Rückenstich", "Backstab"),
    ("blessings", "Segen", "Blessings"),
    ("divineShield", "Göttlicher Schild", "Divine Shield"),
    ("elementalMastery", "Herr der Elemente", "Elemental Mastery"),
    ("fireball", "Feuerball", "Fireball"),
    ("fortified", "Bollwerk", "Fortified"),
    ("frostArmor", "Frostrüstung", "Frost Armor"),
    ("groupHeal", "Gruppenheilung", "Group Heal"),
    ("guardian", "Beschützer", "Guardian"),
    ("heal", "Heilung", "Heal"),
    ("healingAura", "Heilaura", "Healing Aura"),
    ("holyGround", "Heiliger Boden", "Holy Ground"),
    ("iceWall", "Eiswall", "Ice Wall"),
    ("ironWall", "Eisenwall", "Iron Wall"),
    ("lastStand", "Letztes Gefecht", "Last Stand"),
    ("lightningStorm", "Gewittersturm", "Lightning Storm"),
    ("meteor", "Meteor", "Meteor"),
    ("purseLarge", "Großer Beutel", "Purse Large"),
    ("purseMedium", "Mittlerer Beutel", "Purse Medium"),
    ("regeneration", "Regeneration", "Regeneration"),
    ("resurrection", "Auferstehung", "Resurrection"),
    ("shieldBash", "Schildstoß", "Shield Bash"),
    ("smokeBomb", "Rauchbombe", "Smoke Bomb"),
    ("spellEcho", "Zauberecho", "Spell Echo"),
    ("taunt", "Spott", "Taunt"),
    ("thickSkin", "Dicke Haut", "Thick Skin"),
];

/// skill_name ist der Name eines Skills in der Sprache; ohne Text entsteht er aus der ID
/// („shieldBash“ → „Shield Bash“).
pub fn skill_name(lang: &str, id: &str) -> String {
    if let Some((_, de, en)) = SKILL_NAMES.iter().find(|(k, ..)| *k == id) {
        return if lang == LANGUAGE_ENGLISH { en } else { de }.to_string();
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
