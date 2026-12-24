use std::path::Path;

use super::*;

/// Die Spielschrift aus dem Repo (`public/schrift/k3c.ttf`).
pub fn k3c_ttf() -> Vec<u8> {
    let p = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/schrift/k3c.ttf");
    std::fs::read(&p).unwrap_or_else(|e| panic!("{}: {e}", p.display()))
}

fn loaded() -> (Fonts, FontId) {
    let mut f = Fonts::default();
    let id = f.load(&k3c_ttf()).unwrap();
    (f, id)
}

#[test]
fn ttf_umlaute_haben_eigene_glyphen() {
    let (f, id) = loaded();
    let font = f.get(id).unwrap();
    for ch in "ÄÖÜäöüß".chars() {
        assert_ne!(font.lookup_glyph_index(ch), 0, "{ch} fällt auf die Ersatz-Glyphe");
    }
}

#[test]
fn ttf_breite_waechst_mit_der_groesse() {
    let (f, id) = loaded();
    let (a, b) = (f.width(id, "Grüße", 16.0), f.width(id, "Grüße", 32.0));
    assert!(a > 0.0 && b > 1.8 * a, "{a} → {b}");
    assert_eq!(f.width(id, "", 32.0), 0.0);
    assert_eq!(f.width(FontId(9), "x", 32.0), 0.0, "unbekannte Schrift");
    assert_eq!(
        f.width(id, "Ab", 20.001),
        f.width(id, "Ab", 20.0),
        "auf 1/64 Pixel gequantelt"
    );
    assert!(
        f.width(id, "Hallo Welt", 12.4) > f.width(id, "Hallo Welt", 12.0) + 1.0,
        "gebrochene Größen bleiben erhalten (B-1065)"
    );
}

/// B-1065: Höhe, Oberlänge und Breite wie `text/v2` in Go (Werte aus `GoTextFace.Metrics()` und `text.Measure` mit
/// `public/schrift/k3c.ttf`, Go v2.10.6).
#[test]
fn ttf_masse_wie_go() {
    let (f, id) = loaded();
    let go = [
        // Größe, HAscent, HAscent + HDescent, Breite von „Hallo Welt“
        (12.0, 11.337_89, 13.869_14, 56.390_625),
        (16.0, 15.117_187, 18.492_19, 75.218_75),
        (24.0, 22.675_78, 27.738_28, 112.734_375),
    ];
    for (px, asc, h, w) in go {
        assert!((f.ascent(id, px) - asc).abs() < 0.01, "Oberlänge {px}");
        assert!((f.height(id, px) - h).abs() < 0.01, "Zeilenhöhe {px}");
        let dw = (f.width(id, "Hallo Welt", px) - w).abs();
        assert!(dw < 0.1, "Breite {px}: Abweichung {dw}");
    }
    assert_eq!(f.height(FontId(9), 24.0), 0.0, "unbekannte Schrift");
}

#[test]
fn ttf_zweites_zeichnen_legt_keine_glyphe_an() {
    let (f, id) = loaded();
    let mut a = Atlas::default();
    let mut up = Vec::new();
    a.layout(&f, (id, 24.0), "Äpfel über Öl", (10.0, 20.0), &mut up);
    let (glyphs, quads) = (a.glyphs(), a.quads.len());
    assert!(glyphs >= 9 && !up.is_empty(), "{glyphs} Glyphen");
    assert_eq!(quads, 11, "Leerzeichen ohne Quad");
    up.clear();
    a.layout(&f, (id, 24.0), "Äpfel über Öl", (10.0, 20.0), &mut up);
    assert_eq!(a.glyphs(), glyphs);
    assert!(up.is_empty());
    a.layout(&f, (id, 25.0), "Ä", (0.0, 0.0), &mut up);
    assert_eq!(a.glyphs(), glyphs + 1, "andere Größe, neue Glyphe");
}

#[test]
fn ttf_glyphen_stehen_auf_der_grundlinie_und_laufen_nach_rechts() {
    let (f, id) = loaded();
    let mut a = Atlas::default();
    let mut up = Vec::new();
    a.layout(&f, (id, 40.0), "HH", (100.0, 50.0), &mut up);
    let base = 50.0 + f.ascent(id, 40.0);
    let (h1, h2) = (a.quads[0].1, a.quads[1].1);
    assert!(
        (h1.y + h1.h - base).abs() <= 1.0,
        "H endet auf der Grundlinie: {h1:?}, {base}"
    );
    assert!(h1.y > 50.0 - 1.0, "nicht über der Zeile");
    assert!(
        (h2.x - h1.x - f.width(id, "H", 40.0)).abs() <= 1.0,
        "Abstand = Breite, auf ganze Pixel gerundet"
    );
    let u = &up[0];
    assert_eq!(u.rgba.len() as u32, u.w * u.h * 4);
}

#[test]
fn ttf_voller_atlas_beginnt_von_vorn() {
    let mut a = Atlas::default();
    assert_eq!(a.place(ATLAS - 1, 10), Some((0, 0)));
    assert_eq!(a.place(10, 10), Some((0, 11)), "neue Zeile");
    assert_eq!(a.place(10, ATLAS - 5), None, "kein Platz mehr in diesem Bild");
    assert_eq!(a.place(1, 1), None, "bis zum Bildanfang voll");
    a.begin_frame();
    assert_eq!(a.place(10, ATLAS - 5), Some((0, 0)), "am Bildanfang von vorn");
    assert_eq!(a.place(ATLAS, 1), None, "zu groß");
}

#[test]
fn ttf_kaputte_datei_nennt_fehler() {
    assert!(Fonts::default().load(b"keine schrift").is_err());
}

#[test]
fn ttf_frame_und_nullcanvas_messen_gleich() {
    use crate::{Canvas, Frame, NullCanvas};
    let (mut f, mut n) = (Frame::new(), NullCanvas::default());
    let (a, b) = (f.font(&k3c_ttf()).unwrap(), n.font(&k3c_ttf()).unwrap());
    for px in [12.0, 24.5, 48.0] {
        assert_eq!(f.text_width(a, "Größe Ü", px), n.text_width(b, "Größe Ü", px));
    }
    f.begin();
    f.text_font(a, "Öl", 0.0, 0.0, 30.0, [1.0; 4]);
    f.finish();
    assert_eq!(f.instance_count(), 2);
    let (_, ups) = f.take_atlas_updates().unwrap();
    assert_eq!(ups.count(), 2, "zwei neue Glyphen");
    assert_eq!(f.take_pending().count(), 1, "Atlas-Textur");
    f.begin();
    f.text_font(a, "lÖ", 0.0, 0.0, 30.0, [1.0; 4]);
    f.finish();
    assert_eq!(f.take_atlas_updates().unwrap().1.count(), 0, "beide schon im Atlas");
}

#[test]
fn ttf_zu_grosse_glyphe_behaelt_vorschub() {
    let (f, id) = loaded();
    let mut a = Atlas::default();
    let mut up = Vec::new();
    a.layout(&f, (id, 3000.0), "HH", (0.0, 0.0), &mut up);
    assert!(a.quads.is_empty() && up.is_empty(), "passt nicht in den Atlas");
    a.layout(&f, (id, 3000.0), "HH", (0.0, 0.0), &mut up);
    assert_eq!(a.glyphs(), 1, "gemerkt, nicht neu gerastert");
    assert!(f.width(id, "HH", 3000.0) > 1000.0);
}

/// B-1063: Die Grundlinie wird abgerundet wie in Ebitengine (`origin.Y &^= 63`), nicht gerundet. Größe 8 hat die
/// Oberlänge 7,56 (Go: `HAscent`, gemessen mit `text.GoTextFace.Metrics`); das H sitzt mit der Unterkante auf Pixelzeile 7.
#[test]
fn ttf_grundlinie_wird_abgerundet_wie_in_go() {
    let (f, id) = loaded();
    assert!(
        (f.ascent(id, 8.0) - 7.5586).abs() < 1e-3,
        "Oberlänge wie Go: {}",
        f.ascent(id, 8.0)
    );
    let bottom = |y: f32| {
        let (mut a, mut up) = (Atlas::default(), Vec::new());
        a.layout(&f, (id, 8.0), "H", (0.0, y), &mut up);
        let (src, dst) = a.quads[0];
        dst.y + src.h
    };
    assert_eq!(bottom(0.0), 7.0, "floor(7,56), nicht round = 8");
    assert_eq!(bottom(0.4), 7.0, "floor(7,96)");
    assert_eq!(bottom(0.5), 8.0, "floor(8,06)");
}

/// Die eigenen Schriften aus `task gen:lettering` (`tools/lettering`), geladen wie im Spiel.
fn lettering(name: &str) -> (Fonts, FontId) {
    let p = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../../public/schrift")
        .join(name);
    let ttf = std::fs::read(&p).unwrap_or_else(|e| panic!("{}: {e}", p.display()));
    let mut f = Fonts::default();
    let id = f.load(&ttf).unwrap();
    (f, id)
}

#[test]
fn feder_breiten_wie_im_generator() {
    let (f, id) = lettering("k3c-feder.ttf");
    let words = [
        ("Weiter", 115.8),
        ("Neues Spiel", 207.4),
        ("Spielstände", 205.2),
        ("Taverne", 134.8),
        ("1234567890", 206.0),
    ];
    for (word, want) in words {
        let w = f.width(id, word, 40.0);
        assert!((w - want).abs() < want * 0.02, "{word}: {w} statt etwa {want}");
    }
    let (t, title) = lettering("k3c-feder-titel.ttf");
    let w = t.width(title, "Family Three Crowns", 80.0);
    assert!((w - 729.9).abs() < 15.0, "Titel: {w}");
}

/// Die Schrift ersetzt Go Regular ohne neue Layouts: gleiche Zeilenhöhe, Texte höchstens gleich breit.
#[test]
fn feder_passt_in_layouts_von_go_regular() {
    let (go, go_id) = loaded();
    for name in ["k3c-feder.ttf", "k3c-feder-titel.ttf"] {
        let (f, id) = lettering(name);
        for px in [24.0, 28.0, 40.0] {
            assert!(
                (f.height(id, px) - go.height(go_id, px)).abs() < 0.05,
                "{name}: Zeilenhöhe {px}"
            );
            assert!(
                (f.ascent(id, px) - go.ascent(go_id, px)).abs() < 0.05,
                "{name}: Oberlänge {px}"
            );
        }
    }
    let (f, id) = lettering("k3c-feder.ttf");
    for text in [
        "Hoch/Runter wählen · Links/Rechts ändern · A umlegen · B zurück",
        "Die Burg ist gefallen!",
        "Kämpfer 11 von 24: Limit erreicht",
    ] {
        assert!(f.width(id, text, 28.0) <= go.width(go_id, text, 28.0), "{text}");
    }
}

#[test]
fn feder_hat_unterschneidung_und_gleich_breite_ziffern() {
    let (f, id) = lettering("k3c-feder.ttf");
    let font = f.get(id).unwrap();
    assert!(
        font.horizontal_kern('T', 'e', 100.0).is_some_and(|k| k < -1.0),
        "Te rückt zusammen"
    );
    let zero = f.width(id, "0", 28.0);
    for d in "123456789".chars() {
        assert_eq!(font.metrics(d, 28.0).advance_width, zero, "{d}");
    }
}

#[test]
fn feder_zeichnet_jedes_zeichen_mit_tinte() {
    for name in ["k3c-feder.ttf", "k3c-feder-titel.ttf"] {
        let (f, id) = lettering(name);
        let font = f.get(id).unwrap();
        for ch in "AÄÖÜßgjpqy0O1lI·–…„“→←↑↓◄►■□光城".chars() {
            assert_ne!(font.lookup_glyph_index(ch), 0, "{name}: {ch} fehlt");
            let (m, cov) = font.rasterize(ch, 28.0);
            assert!(m.width > 0 && cov.iter().any(|&c| c > 200), "{name}: {ch} ist leer");
        }
        // das Auge des o bleibt offen: Mitte ohne Tinte
        let (m, cov) = font.rasterize('o', 28.0);
        assert!(
            cov[(m.height / 2) * m.width + m.width / 2] < 30,
            "{name}: o ist zugelaufen"
        );
        // Ersatzzeichen ist sichtbar
        assert!(
            font.rasterize('\u{4e00}', 28.0).1.iter().any(|&c| c > 100),
            "{name}: Ersatzzeichen"
        );
    }
}
