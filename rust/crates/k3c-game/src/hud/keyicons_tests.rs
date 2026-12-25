//! Tasten in der Anzeige (Port von `native/k3c-game/hud/keyicons_test.go`): Bedienhinweise stehen als Zeile aus Text und Tasten
//! (`keyline.rs`), eine Taste ohne gemaltes Blatt wird aus Flächen gezeichnet (`drawglyph.rs`).

use k3c_platform::NullCanvas;

use super::drawglyph::*;
use super::glyphs::*;
use super::keyline::*;
use super::paint::TextSlot;
use super::testutil::{font, hud};
use crate::art::Font;
use crate::view::profile::{PROFILE_ARROWS as ARROWS, PROFILE_GAMEPAD as GP, PROFILE_WASD as WASD};

/// all_glyphs liefert (Sprache, Profil, Aktion, Glyph) aus `glyph_of` über alle Aktionen, Eingabe-Profile und Sprachen.
fn all_glyphs() -> Vec<(&'static str, &'static str, &'static str, Glyph)> {
    let mut out = Vec::new();
    for lang in ["de", "en"] {
        for p in [WASD, ARROWS, GP] {
            for a in KEY_ACTIONS.iter().chain(GLYPH_ACTIONS.iter()) {
                out.push((lang, p, *a, glyph_of(lang, a, p)));
            }
        }
    }
    out
}

/// Am Pad erscheinen nur Xbox-Zeichen, an der Tastatur nur Tastenkappen; ohne Zeichen ist am Pad allein das Laufen (Stick).
#[test]
fn hinweise_zeigen_nur_xbox_symbole_und_tastenkappen() {
    for (lang, p, a, g) in all_glyphs() {
        let key = match (p, a) {
            (GP, "left" | "right") => "",
            (GP, _) => "pad:",
            _ => "key:",
        };
        assert!(
            g.key.starts_with(key) && g.key.is_empty() == key.is_empty(),
            "{lang}/{p}/{a}: {g:?}"
        );
    }
}

/// kinds beschreibt die Teile einer Zeile: `<Schlüssel>` für Glyphen, `[Text]` für Text.
fn kinds(l: &KeyLine) -> String {
    l.segs
        .iter()
        .take(l.n)
        .map(|s| {
            if s.g.key.is_empty() {
                format!("[{}]", s.g.label)
            } else {
                format!("<{}>", s.g.key)
            }
        })
        .collect()
}

/// Bedienhinweis als Zeile: Text und Glyphen im Wechsel, der Text (plain) wie vor den Icons.
#[test]
fn bedienhinweis_als_zeile() {
    let ok = arg("ok", vec![new_glyph("key:E", "E")]);
    let l = new_key_line("{x} und {ok}", &[ok]);
    assert_eq!(l.plain, "{x} und E");
    assert_eq!(kinds(&l), "[{x} und]<key:E>");
    // Text nach Text wächst zusammen, Ränder fallen weg, der Text bleibt unberührt
    let l = new_key_line(
        "{a}{b} wählen · {c}",
        &[
            arg("a", vec![new_glyph("key:A", "A"), text_part(" / ")]),
            arg("b", vec![new_glyph("key:D", "D")]),
            arg("c", vec![new_glyph("pad:A", "A"), text_part(" bestätigen")]),
        ],
    );
    assert_eq!(l.plain, "A / D wählen · A bestätigen");
    assert_eq!(kinds(&l), "<key:A>[/]<key:D>[wählen ·]<pad:A>[bestätigen]");
    let mut parts = Vec::new();
    for _ in 0..LINE_SEGS {
        parts.push(new_glyph("key:E", "E"));
        parts.push(text_part(" x "));
    }
    let l = new_key_line("{k}", &[arg("k", parts)]);
    assert!(
        l.n == 0 && l.plain.starts_with("E x E x"),
        "zu viele Teile: n {}, Text {:?}",
        l.n,
        l.plain
    );
}

/// Die Zeilen des Skill-Menüs und eine Vorlage mit unbekanntem Platzhalter (Go: Fälle 1, 2 und 5 von `TestKeyLine`).
#[test]
fn bedienhinweis_menu() {
    let cases = [
        (
            super::skilltext::menu_line("de", WASD),
            "A / D wählen · Leertaste bestätigen · K schließen",
            "<key:A>[/]<key:D>[wählen ·]<key:SPACE>[bestätigen ·]<key:K>[schließen]",
        ),
        (
            super::skilltext::menu_line("de", GP),
            "◄ ► wählen · A bestätigen · B schließen",
            "[◄ ► wählen ·]<pad:A>[bestätigen · B schließen]",
        ),
        (
            new_key_line("{x} und {ok}", &[arg("ok", vec![new_glyph("key:E", "E")])]),
            "{x} und E",
            "[{x} und]<key:E>",
        ),
    ];
    for (line, plain, segs) in cases {
        assert!(
            line.plain == plain && kinds(&line) == segs,
            "Zeile {:?}: {}, erwartet {plain:?}: {segs}",
            line.plain,
            kinds(&line)
        );
    }
}

/// Die Breite der gezeichneten Glyphe g bei Höhe gh: Kappe um die Beschriftung (Tastatur, Schultertasten), sonst ein
/// Quadrat.
fn drawn_width(f: &Font, g: &Glyph, gh: f64) -> f64 {
    let pad = g.key.split_once(':').map_or("", |(_, n)| n);
    let label = if is_key_glyph(g) {
        g.label.as_str()
    } else if is_shoulder(pad) {
        pad
    } else {
        return gh;
    };
    let (tw, _) = f.measure(label, gh * PAINT_LABEL_K);
    f64::max(gh, tw + gh * 0.5)
}

/// AC-06 (B-911/AC-02): Jede Taste lässt sich ohne Blatt zeichnen, so breit wie gemessen.
#[test]
fn gezeichnete_tasten_sind_so_breit_wie_gemessen() {
    const GH: f64 = 36.0;
    let (mut h, mut f, mut dst) = (hud(), font(), NullCanvas::default());
    h.paint.stencils(&mut dst);
    for (lang, p, a, g) in all_glyphs().into_iter().filter(|(.., g)| !g.key.is_empty()) {
        let want = drawn_width(&f, &g, GH);
        let w = h.draw_glyph(&mut dst, Some(&mut f), 0, TextSlot::KEY, &g, 0.0, 32.0, GH);
        let m = h.glyph_width(Some(&f), 0, TextSlot::KEY, &g, GH);
        assert_eq!((w, m), (want, want), "{lang}/{p}/{a}");
    }
}
