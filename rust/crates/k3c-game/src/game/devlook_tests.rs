//! B-1399: Lage und Größe der gemalten Tafeln mit der Schrift des Spiels, Skill-Einträge und Farben. Liegt in
//! `game`, weil `devtools` das HUD nicht kennt (`imports_tests.rs`).

use crate::devtools::DevOverlay;
use crate::devtools::cheatlist::cheat_groups;
use crate::devtools::cheatmenu::{CheatState, Now, Toggles};
use crate::devtools::drawcheats::{CheatView, cheat_px, cheat_sheet};
use crate::devtools::drawdebug::{camera_sheet, values_sheet};
use crate::devtools::help::help_sheet;
use crate::devtools::look::{Area, Sheet, measure_with};
use crate::hud::testutil::{HudSession, font};
use crate::view::cell::{Cell, rect, window_cell};
use crate::view::roles::OverlayStep;
use crate::view::session::Fehler;

/// Zellen bei 1280×720 und 1920×1080, allein und zu zweit (Hälften übereinander).
fn halves() -> Vec<Cell> {
    let mut v = Vec::new();
    for (w, h) in [(1280, 720), (1920, 1080)] {
        for n in [1, 2] {
            for i in 0..n {
                v.push(Cell {
                    player: i,
                    rect: rect(0, i * h / n, w, (i + 1) * h / n),
                    ..Cell::default()
                });
            }
        }
    }
    v
}

fn holds_all(s: &Sheet, c: &Cell) {
    let f = font();
    let m = measure_with(Some(&f), Some(&f));
    let cell = Area {
        x: c.rect.min.x as f64,
        y: c.rect.min.y as f64,
        w: c.rect.dx() as f64,
        h: c.rect.dy() as f64,
    };
    assert!(cell.holds(s.plate), "Tafel {:?} in {cell:?}", s.plate);
    for item in &s.items {
        let b = item.bounds(&m);
        assert!(s.plate.holds(b), "abgeschnitten: {item:?} {b:?} in {:?}", s.plate);
    }
}

/// AC-01: Jede Gruppe und jeder Eintrag, auch mit langem Fehlergrund, bleibt in der Tafel; die Tafel liegt in der Hälfte
/// und unter einem Drittel ihrer Fläche.
#[test]
fn cheat_plate_fits_under_a_third() {
    let f = font();
    let m = measure_with(Some(&f), Some(&f));
    let toggles = Toggles::new();
    let now = Now {
        timescale: 16,
        phase: "dawn".to_string(),
    };
    let reason = "Schild +1 geht erst ab Burg Stufe 2 und nur bis 5 Schilde im Gestell".to_string();
    for c in halves() {
        for (group, g) in cheat_groups().iter().enumerate() {
            for row in 0..g.entries.len() {
                for pad in [false, true] {
                    let state = CheatState {
                        open: true,
                        group,
                        row,
                        status: reason.clone(),
                        bad: true,
                    };
                    let v = CheatView {
                        cell: &c,
                        state: &state,
                        toggles: &toggles,
                        now: &now,
                        pad,
                    };
                    let s = cheat_sheet(&v, &m);
                    holds_all(&s, &c);
                    let share = s.plate.w * s.plate.h / (c.rect.dx() as f64 * c.rect.dy() as f64);
                    assert!(share < 1.0 / 3.0, "{share:.2} in {:?}", c.rect);
                }
            }
        }
    }
}

/// B-1399: Die Schrift ist ein Viertel kleiner als vorher (Zellenhöhe / 24).
#[test]
fn cheat_text_is_a_quarter_smaller() {
    for dy in [540.0, 720.0, 1080.0] {
        assert!((cheat_px(dy) - 0.75 * dy / 24.0).abs() < 1e-9, "{dy}");
    }
}

/// F1 und die Debug-Tafeln bleiben ebenfalls in ihrer Zelle.
#[test]
fn help_and_debug_plates_fit() {
    let f = font();
    let m = measure_with(Some(&f), Some(&f));
    for (w, h) in [(1280, 720), (1920, 1080)] {
        let c = window_cell(rect(0, 0, w, h));
        holds_all(&help_sheet(&c, &m), &c);
    }
    let player = "Spieler 1: Gold 9999 · Holz 999 Stein 999 Kupfer 999 Eisen 999 Kristall 999 · x 1234.5 · Chunk 99 · \
                  Stufe 3 (Tiefe 2)";
    let lines = vec![player.to_string(); 14];
    for c in halves() {
        holds_all(&camera_sheet(&c, "Kamera x 123.4 · 32 px/Unit".to_string(), &m), &c);
        holds_all(&values_sheet(&c, &lines, &m), &c);
    }
}

/// AC-02: „Skills zurücksetzen“ ruft die Session auf; die Ablehnung steht mit Grund im Menü. „Lernen“ geht an den Raum.
#[test]
fn respec_reaches_the_session() {
    let skills = &cheat_groups().last().expect("Gruppe Skills").entries;
    assert_eq!(skills[0].act.action, "respec");
    assert!(
        skills.len() > 1
            && skills[1..]
                .iter()
                .all(|e| e.act.action == "learn" && !e.act.unit.is_empty())
    );
    let mut o = DevOverlay {
        lib: None,
        menus: Default::default(),
        toggles: Toggles::new(),
        cues: Vec::new(),
        respec: Some(1),
        shapes: Vec::new(),
        lines: Vec::new(),
    };
    let mut s = HudSession::default();
    let mut out = OverlayStep::default();
    o.run_respec(&mut s, &mut out);
    o.respec = Some(0);
    s.fail = Some(Fehler::Session("nur am Tag".to_string()));
    o.run_respec(&mut s, &mut out);
    assert_eq!(s.sent, vec!["respec".to_string(), "respec".to_string()]);
    assert!(!o.menus[1].bad && o.menus[0].bad && o.menus[0].status.contains("nur am Tag"));
    assert_eq!(out.cues.len(), 2);
}

/// AC-03: Die Anzeigen haben keine eigenen Farbwerte (RGBA-Felder oder `rgb(0x…)`).
#[test]
fn no_own_colors() {
    for src in [
        include_str!("../devtools/mod.rs"),
        include_str!("../devtools/look.rs"),
        include_str!("../devtools/drawcheats.rs"),
        include_str!("../devtools/drawdebug.rs"),
        include_str!("../devtools/help.rs"),
    ] {
        assert!(!src.contains("rgb(0x") && !src.contains("_COLOR") && !src.contains(": Rgba = ["));
    }
}
