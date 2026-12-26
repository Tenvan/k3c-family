//! Tests zu `glyphs.rs` (Port von `glyphs_test.go`).

use super::fonts::contrast_ratio;
use super::glyphs::*;
use crate::view::profile::{PROFILE_ARROWS as ARROWS, PROFILE_GAMEPAD as GP, PROFILE_WASD as WASD};

/// B-894/AC-04: glyph_of: Aktion + Profil → Glyph-Schlüssel (glyphs.test.ts, S6.2 AC-04, B-149 AC-01); jede Aktion hat
/// in jedem Profil eine Beschriftung, nur Xbox-Glyphen am Pad.
#[test]
fn glyph_schluessel() {
    let cases: [(&str, [&str; 9]); 3] = [
        (
            GP,
            [
                "pad:A", "pad:MENU", "pad:RS", "pad:X", "pad:LB", "pad:RB", "pad:LT", "pad:UP", "pad:DOWN",
            ],
        ),
        (
            WASD,
            [
                "key:SPACE",
                "key:ESC",
                "key:F11",
                "key:E",
                "key:Q",
                "key:R",
                "key:T",
                "key:Z",
                "key:K",
            ],
        ),
        (
            ARROWS,
            [
                "key:SPACE",
                "key:ESC",
                "key:F11",
                "key:E",
                "key:Q",
                "key:R",
                "key:T",
                "key:Z",
                "key:K",
            ],
        ),
    ];
    for (dev, keys) in cases {
        let mut got = Vec::new();
        for a in GLYPH_ACTIONS {
            let g = glyph_of("de", a, dev);
            assert!(!g.label.is_empty(), "{dev} {a} ohne Beschriftung");
            got.push(g.key);
        }
        assert_eq!(got, keys, "{dev}");
    }
}

#[test]
fn glyph_beschriftung() {
    let label = |lang, a, p| glyph_of(lang, a, p).label;
    assert_eq!(label("de", "confirm", WASD), "Leertaste");
    assert_eq!(label("en", "confirm", WASD), "Space");
    assert_eq!(label("de", "skillMenu", GP), "D-Pad ↓");
    assert_eq!(label("de", "skill2", ARROWS), "R");
    assert_eq!(label("en", "confirm", ARROWS), "Space");
    assert_eq!(label("de", "fullscreen", GP), "RS");
    assert_eq!(label("de", "dance", GP), "dance");
}

#[test]
fn b_und_view_nie_als_glyph() {
    for d in [GP, WASD, ARROWS] {
        for a in GLYPH_ACTIONS {
            let k = glyph_of("de", a, d).key;
            assert!(k != "pad:B" && k != "pad:VIEW", "{a} auf {d}: {k}");
        }
    }
}

#[test]
fn glyph_farben_kontrast() {
    for (name, c) in glyph_colors() {
        let r = contrast_ratio(c[0], c[1]);
        assert!(r >= 4.5, "{name}: Kontrast {r:.2} < 4,5");
    }
}

#[test]
fn tasten_tabellen() {
    assert_eq!(key_name(0, "attack"), "E");
    assert_eq!(key_name(1, "attack"), "E");
    assert_eq!(key_name(0, "left"), "A");
    assert_eq!(key_name(1, "right"), "RIGHT");
    assert_eq!(key_name(0, "dance"), "");
    assert_eq!(KEY_ACTIONS.len(), 11);
    assert!(
        KEY_ACTIONS
            .iter()
            .all(|a| !key_name(0, a).is_empty() && !key_name(1, a).is_empty())
    );
    assert_eq!(key_label("de", "NUM7"), "Num 7");
    assert_eq!(key_label("de", "ESC"), "Esc");
    assert_eq!(key_label("de", "Q"), "Q");
    assert_eq!(pad_label("de", "skill4"), "D-Pad ↑");
    assert_eq!(pad_label("de", "pause"), "Menu");
    assert_eq!(pad_label("de", "sprint"), "RT");
    assert_eq!(pad_label("de", "attack"), "X");
    assert_eq!(pad_label("de", "dance"), "");
}

/// Bedienhinweis des Skill-Menüs mit den Tasten des Profils: Profil pfeile nennt Pfeile und Leertaste.
#[test]
fn menu_footer_per_device() {
    let cases = [
        (WASD, "A / D wählen · Leertaste bestätigen · K schließen"),
        (
            ARROWS,
            "Pfeil links / Pfeil rechts wählen · Leertaste bestätigen · K schließen",
        ),
        (GP, "◄ ► wählen · A bestätigen · B schließen"),
    ];
    for (dev, want) in cases {
        assert_eq!(super::skilltext::menu_line("de", dev).plain, want, "{dev}");
    }
}
