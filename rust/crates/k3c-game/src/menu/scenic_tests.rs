//! Tests der Menüseiten über der lebenden Welt.

use std::path::Path;

use super::super::draw::{Page, Painter, Row};
use super::geom;
use crate::art::{DEFAULT_FONT_PATH, load_font};
use crate::view::cell::rect;

fn page(n: usize) -> Page {
    let mut p = Page::default();
    for i in 0..n {
        p.add(Row {
            label: format!("Zeile {i}"),
            value: "an".to_string(),
            ..Row::default()
        });
    }
    p
}

/// Auch die längste Seite endet über dem Hinweis, in jeder Fenstergröße im selben Verhältnis.
#[test]
fn zeilen_bleiben_ueber_dem_hinweis() {
    for (w, h) in [(1280, 720), (1920, 1080), (3840, 2160)] {
        let g = geom(rect(0, 0, w, h), &page(7));
        let end = g.row_top + 7.0 * g.row_h;
        assert!(
            end < g.note_y && g.note_y + 2.6 * g.small_px < g.hint_y,
            "{w}x{h}: {g:?}"
        );
        assert!((g.row_x / h as f64 - 170.0 / 1080.0).abs() < 1e-9);
    }
}

/// Lange Namen und Fehlertexte berühren sich nie: Sie werden gekürzt, kurze Zeilen bleiben ganz.
#[test]
fn wort_und_wert_beruehren_sich_nicht() {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../..")
        .join(DEFAULT_FONT_PATH);
    let p = Painter::new(Some(load_font(&path, true).expect("Schrift")), None);
    let mut g = geom(rect(0, 0, 1920, 1080), &page(3));
    g.row_w = 1000.0 * g.k;
    let row = |label: &str, value: &str| Row {
        label: label.to_string(),
        value: value.to_string(),
        badge: "icons/siegel-normal",
        ..Row::default()
    };
    let long = row(
        "Der lange Winter der drei Kronen",
        "Spielstand nicht ladbar: Version 7 ist älter als dieses Spiel und lässt sich nicht öffnen",
    );
    for r in [&long, &row("neu-mw649cux", "Tag 12 · 2 Spieler · 23.12.2026 21:04")] {
        let (label, value) = p.fit_row(&g, r, 1.08 * g.row_px);
        let used = p.measure(&label, 1.08 * g.row_px).0 + p.measure(&value, 0.8 * g.row_px).0;
        assert!(used + 0.9 * g.row_h < g.row_w, "{label:?} und {value:?}: {used}");
        assert!(!label.is_empty() && !value.is_empty());
    }
    let short = row("Musik", "< 70 % >");
    assert_eq!(
        p.fit_row(&g, &short, g.row_px),
        (short.label.clone(), short.value.clone())
    );
}
