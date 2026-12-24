//! Namen der Skills: Jeder Skill aus `data/monarch.json` hat in beiden Sprachen einen, und mit den echten Schriften passt
//! jeder an seinen Platz: gemalte Seite, Menü und Leiste auf Papier.

use std::path::Path;

use super::*;
use crate::art::{DEFAULT_FONT_PATH, Font, PLAIN_FONT_PATH, TITLE_FONT_PATH, load_font};
use crate::hud::data::skill_catalog;
use crate::hud::draw::{BOX_PAD_X, box_size};
use crate::hud::drawmenu::{MENU_PX_FULL, glyph_px};
use crate::hud::fonts::{REF_HEIGHT, ROLE_PLAYER, font_px};
use crate::hud::layout::{GAP, ITEM_SKILLS, Items, Rect, layout};
use crate::hud::skillmenu::{menu_entries, slot_views};
use crate::hud::skillpage::{Fact, build_page};
use crate::hud::skillplace::{FULL, HALF, place};
use crate::hud::texts_de::TEXTS_DE;
use crate::hud::texts_en::TEXTS_EN;
use crate::view::profile::PROFILE_WASD;

const LANGS: [&str; 2] = ["de", "en"];

/// Fenster: 16:9, 16:10 und klein.
const WINDOWS: [(f64, f64); 3] = [(1920.0, 1080.0), (1728.0, 1080.0), (1280.0, 720.0)];

/// Echte Schrift; fehlt sie, überspringt der Test.
fn font(path: &str) -> Option<Font> {
    load_font(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..").join(path), true).ok()
}

#[test]
fn jeder_skill_hat_in_beiden_sprachen_einen_namen() {
    assert!(skill_catalog().len() > 20, "Katalog fehlt");
    for table in [TEXTS_DE, TEXTS_EN] {
        let names: Vec<_> = table.iter().filter(|(k, _)| k.starts_with("skill.name.")).collect();
        assert_eq!(names.len(), skill_catalog().len(), "ein Name je Skill, keiner zu viel");
        for s in skill_catalog() {
            let key = format!("skill.name.{}", s.id);
            let found = names.iter().find(|(k, _)| *k == key);
            assert!(
                found.is_some_and(|(_, v)| !v.is_empty() && v.trim() == *v),
                "{key} fehlt"
            );
        }
        let mut seen: Vec<&str> = names.iter().map(|(_, v)| *v).collect();
        seen.sort_unstable();
        seen.dedup();
        assert_eq!(seen.len(), names.len(), "zwei Skills heißen gleich");
    }
    assert_eq!(skill_name("en", "shieldBash"), "Shield Bash");
    assert_eq!(skill_name("de", "neuerSkill"), "Neuer Skill", "ohne Text aus der ID");
}

#[test]
fn punkte_in_ein_und_mehrzahl() {
    let title = |lang, n| menu_title(lang, n);
    assert!(title("de", 1).ends_with("1 Punkt frei") && title("en", 1).ends_with("1 point free"));
    for n in [0, 2, 11] {
        assert!(title("de", n).ends_with(&format!("{n} Punkte frei")));
        assert!(title("en", n).ends_with(&format!("{n} points free")));
    }
}

/// Gemalte Seite: Name und Zeile dahinter enden vor den Werten (zwei Ansichten) oder vor dem Rand (eine).
#[test]
fn namen_passen_auf_die_gemalte_seite() {
    let (Some(title), Some(text)) = (font(TITLE_FONT_PATH), font(DEFAULT_FONT_PATH)) else {
        return;
    };
    let ids: Vec<String> = skill_catalog().iter().map(|s| s.id.clone()).collect();
    let es = menu_entries(Vec::new(), &[], 1, &|_| false, false);
    for (lang, (w, h), l) in LANGS
        .iter()
        .flat_map(|g| WINDOWS.iter().flat_map(move |s| [(*g, *s, &FULL), (*g, *s, &HALF)]))
    {
        let k = h / REF_HEIGHT;
        let cell = Rect::new(0.0, 0.0, w, if l.beside { h / 2.0 } else { h });
        let d = place(cell, k, l, &es).detail;
        for (i, id) in ids.iter().enumerate() {
            let slots = slot_views(&[id.clone(), String::new(), String::new(), String::new()], &[]);
            let at = es.iter().position(|e| e.id == *id).expect("Eintrag") as i64;
            let p = build_page(&new_menu_key(lang, PROFILE_WASD, at, 1, &es, &slots), &es);
            let fact = |f: &Option<Fact>| {
                f.as_ref().map_or(0.0, |f| {
                    text.measure(&f.label, l.label_px * k).0 + title.measure(&f.value, l.value_px * k).0 + 56.0 * k
                })
            };
            let key = text.measure(&p.key_label, l.label_px * k).0 + (12.0 + 2.0 * l.key_h) * k;
            let facts = if l.beside {
                fact(&p.cooldown) + fact(&p.range) + key
            } else {
                0.0
            };
            let from = d.x + (2.0 * l.big + 34.0) * k;
            let name = title.measure(&p.name, l.name_px * k).0;
            let end = from + name + 26.0 * k + text.measure(&p.tag, l.tag_px * k).0;
            assert!(
                end + 20.0 * k <= d.x + d.w - facts,
                "{lang} {w}x{h} {i}: {} zu breit",
                p.name
            );
        }
    }
}

/// Papier: Die längste Zeile des Menüs und die Leiste mit den vier längsten Namen liegen in der Zelle.
#[test]
fn namen_passen_auf_papier() {
    for f in [font(PLAIN_FONT_PATH), font(DEFAULT_FONT_PATH)].into_iter().flatten() {
        for (lang, (w, h)) in LANGS.iter().flat_map(|g| WINDOWS.iter().map(move |s| (*g, *s))) {
            let k = h / REF_HEIGHT;
            let es = menu_entries(Vec::new(), &[], 1, &|_| true, true);
            for e in &es {
                let row = f.measure(&entry_text(lang, e, true, ""), MENU_PX_FULL * k).0;
                let row = row + glyph_px(MENU_PX_FULL * k) + 8.0 * k;
                assert!(row + 48.0 * k <= w, "{lang} {w}x{h}: Zeile {} zu breit", e.id);
            }
            let mut ids: Vec<String> = es.iter().filter(|e| !e.passive).map(|e| e.id.clone()).collect();
            ids.retain(|id| id != RESPEC_ID);
            ids.sort_by_key(|id| std::cmp::Reverse(skill_name(lang, id).chars().count()));
            let bar = |cd: &[f64]| slot_bar(&new_bar_key(lang, &slot_views(&ids[..4], cd)));
            for bar in [bar(&[]), bar(&[180.0; 4])] {
                let px = font_px(ROLE_PLAYER, 2) * k;
                let (tw, th) = f.measure(&bar, px);
                let mut inp = Items::default();
                (inp[ITEM_SKILLS].w, inp[ITEM_SKILLS].h) = box_size(tw, th, k);
                let cell = Rect::new(0.0, 0.0, w, h / 2.0);
                let pl = layout(&inp, cell, &[], k);
                assert!(
                    pl.at[ITEM_SKILLS].inside(cell) && tw + 2.0 * (BOX_PAD_X + GAP) * k <= w,
                    "{lang} {w}x{h}: Leiste {bar:?} zu breit"
                );
            }
        }
    }
}
