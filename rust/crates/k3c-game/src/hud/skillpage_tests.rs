//! Texte der Skill-Seite: Jeder Skill hat in beiden Sprachen einen Satz ohne offene Platzhalter, die Werte kommen aus den
//! Daten, die Taste aus dem Slot und dem Gerät.

use k3c_sim::state::World;
use k3c_sim::state::purse::purse_of_skill;
use k3c_sim::world::vals;

use super::*;
use crate::hud::data::purse_max_gold;
use crate::hud::skillmenu::{menu_entries, slot_views};
use crate::hud::skilltext::new_menu_key;
use crate::hud::texts::has;
use crate::view::profile::{PROFILE_GAMEPAD, PROFILE_WASD};

fn page(lang: &str, profile: &str, id: &str) -> SkillPage {
    let es = menu_entries(Vec::new(), &["fireball".to_string()], 2, &|id| id == "taunt", true);
    let slots = slot_views(&["fireball".into(), String::new(), String::new(), String::new()], &[]);
    let at = es.iter().position(|e| e.id == id).expect("Eintrag") as i64;
    let mut k = new_menu_key(lang, profile, at, 2, &es, &slots);
    k.gold = purse_of_skill(&vals(&World::default()), id);
    build_page(&k, &es)
}

/// B-1388: Der Skill-Text nennt die Obergrenze, die wirklich gilt, nie eine unter dem Grundwert.
#[test]
fn beutel_text_nennt_die_wirksame_obergrenze() {
    let w = World::default();
    for id in ["purseMedium", "purseLarge"] {
        let gold = purse_of_skill(&vals(&w), id);
        assert!(gold >= purse_max_gold(), "{id}: {gold}");
        assert_eq!(
            page("de", PROFILE_WASD, id).text,
            format!("Dein Beutel fasst bis zu {gold} Münzen.")
        );
    }
}

#[test]
fn jeder_skill_hat_einen_satz() {
    assert!(skill_catalog().len() > 20, "Katalog fehlt");
    for lang in ["de", "en"] {
        for s in skill_catalog().iter().map(|s| s.id.as_str()).chain([RESPEC_ID]) {
            assert!(has(&format!("skill.text.{s}")), "{s} ohne Satz");
            let text = page(lang, PROFILE_WASD, s).text;
            assert!(!text.contains(['{', '}']), "{lang}/{s}: {text}");
            assert!(text.ends_with('.') && text.chars().count() <= 78, "{lang}/{s}: {text}");
            // Eine Null im Satz hieße: Der Wert dazu fehlt in den Daten
            let zero = text.split(|c: char| !c.is_ascii_digit() && c != '.').any(|n| n == "0");
            assert!(!zero, "{lang}/{s}: {text}");
        }
    }
}

#[test]
fn werte_und_taste_der_auswahl() {
    let p = page("de", PROFILE_WASD, "fireball");
    assert_eq!(
        (p.name.as_str(), p.tag.as_str()),
        ("Feuerball", "Zauberer I  ·  gelernt")
    );
    let value = |f: &Option<Fact>| f.as_ref().map(|f| f.value.clone()).unwrap_or_default();
    assert_eq!((value(&p.cooldown).as_str(), value(&p.range).as_str()), ("8 s", "10"));
    assert_eq!(p.key.label, "Q");
    assert_eq!(page("de", PROFILE_GAMEPAD, "fireball").key.key, "pad:LB");
    let p = page("de", PROFILE_WASD, "taunt");
    assert!(p.key.label.is_empty() && p.tag.ends_with("lernen"), "{p:?}");
    assert_eq!(value(&p.range), "10", "ohne Zielweite gilt der Radius");
    let p = page("de", PROFILE_WASD, "thickSkin");
    assert!(p.cooldown.is_none() && p.range.is_none(), "{p:?}");
    assert!(p.tag.contains("passiv") && p.tag.ends_with("gesperrt"), "{}", p.tag);
    let p = page("de", PROFILE_WASD, RESPEC_ID);
    assert_eq!(p.name, p.respec);
}

/// B-1582: Ab der fünften Fähigkeit steht am Controller die Nummer der Zusatztaste, an der Tastatur keine Taste.
#[test]
fn zusatztaste_der_fuenften_faehigkeit() {
    let es = menu_entries(Vec::new(), &["fireball".to_string()], 2, &|_| false, true);
    let at = es.iter().position(|e| e.id == "fireball").expect("Eintrag") as i64;
    let mut slots = vec![String::new(); 4];
    slots.push("fireball".into());
    let key = |profile| {
        let k = new_menu_key("de", profile, at, 2, &es, &slot_views(&slots, &[]));
        build_page(&k, &es).key.label
    };
    assert_eq!(
        (key(PROFILE_GAMEPAD).as_str(), key(PROFILE_WASD).as_str()),
        ("Zusatztaste 15", "")
    );
}
