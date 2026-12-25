//! Tests aus `native/k3c-game/menu/table_test.go`. `main_shows_version` und `main_first_draw_after_leave` stehen seit RU9.4 in `main_screen_tests.rs`.

use super::licenses::{license_text, licenses};
use super::new_shared;
use super::options::{OPT_LICENSES, new_options};
use super::scenic_map::MAP_H;
use super::scenic_table::table_place;
use super::table::{ISLE_ROWS, MAX_TABLE_ROWS, Table, TableKind, fill_isle, new_keys, new_licenses};
use super::testutil::{FakeSession, KEYS1, PAD1, has_cue, new_menus, press, step_through, version_guard};
use super::texts::{TextKey, tr};
use crate::view::cell::rect;
use crate::view::frame::CueKind;
use crate::view::input::{Action, DeviceInput, Input};
use crate::view::keys::{KEY_ACTIONS, KeyRow};
use crate::view::screen::{IsleRow, Screen, StepKind};

/// fake_keys ist eine Tastenbelegung mit einer Zeile je `KEY_ACTIONS` (wie `game.KeyRows`).
fn fake_keys(lang: &str) -> Vec<KeyRow> {
    KEY_ACTIONS
        .iter()
        .map(|a| KeyRow {
            action: (*a).to_string(),
            left: format!("L-{a}"),
            right: format!("R-{a}"),
            pad: format!("P-{lang}"),
        })
        .collect()
}

/// Seite Tasten (B-807 AC-01): eine Zeile je Aktion der Belegung mit beschrifteter Aktion; B, Esc (Back und Menu
/// zugleich) und Home führen zurück. Den Weg Pause › Tasten prüft RU12 (Pause-Menü), hier öffnet der Test die Seite direkt.
#[test]
fn keys_page() {
    let m = new_shared(None, Some(Box::new(fake_keys)));
    let keys = new_keys(&m);
    assert_eq!(keys.kind, TableKind::Keys);
    keys.fill("de");
    {
        let tb = keys.tb.borrow();
        assert_eq!(tb.rows.len(), KEY_ACTIONS.len(), "eine Zeile je Aktion");
        for (i, a) in KEY_ACTIONS.iter().enumerate() {
            let r = &tb.rows[i];
            assert!(
                !(r[0] == *a
                    || r[0].is_empty()
                    || r[1] != format!("L-{a}")
                    || r[2] != format!("R-{a}")
                    || r[3] != "P-de"),
                "Zeile {i} ({a}): {r:?}"
            );
        }
    }
    let mut s = FakeSession::default();
    let esc = Input {
        devices: vec![DeviceInput {
            device: KEYS1,
            actions: vec![Action::Back, Action::Menu],
            ..Default::default()
        }],
    };
    let mut inputs = vec![esc];
    for d in [PAD1, KEYS1] {
        for a in [Action::Back, Action::Home, Action::Confirm] {
            inputs.push(press(d, &[a]));
        }
    }
    for input in inputs {
        let st = new_keys(&m).update(&input, &mut s);
        assert!(
            st.kind == StepKind::Pop && has_cue(&st, CueKind::Back),
            "zurück ins Pause-Menü: {:?}",
            st.kind
        );
    }
    let st = new_keys(&m).update(&press(PAD1, &[Action::Down]), &mut s);
    assert_eq!(st.kind, StepKind::Stay, "Hoch/Runter bleibt");
}

/// Lizenz-Seite (B-808 AC-01, B-1139): nennt die Rust-Bibliotheken, die Schrift (Go Regular) und Audio; die Lizenzdatei kommt
/// aus derselben Liste.
#[test]
fn licenses_page() {
    let _g = version_guard();
    let m = new_menus();
    for lang in ["de", "en"] {
        let sc = new_licenses(&m);
        sc.fill(lang);
        let tb = sc.tb.borrow();
        let text: String = tb.rows.iter().map(|r| r.join(" ") + "\n").collect();
        for want in [
            "wgpu",
            "Go Regular",
            &tr(lang, TextKey::LicFont),
            &tr(lang, TextKey::LicAudio),
            "rodio",
            "CC0",
        ] {
            assert!(text.contains(want), "{lang}: Lizenz-Seite ohne {want:?}:\n{text}");
        }
    }
    let file = license_text();
    for go in ["Ebitengine", "Oto", "go-text", "go-mp3", "oggvorbis", "rasterx"] {
        assert!(!file.contains(go), "Go-Bibliothek {go:?} steht noch in der Lizenzdatei");
    }
    for l in licenses() {
        let line = format!("{} – {} – {}", l.work, l.holder, l.license);
        assert!(file.contains(&line), "Lizenzdatei ohne {}", l.work);
    }
    // Optionen › Lizenzen (zweite Zeile von unten)
    let mut sc = new_options(&new_menus(), false);
    let up = press(PAD1, &[Action::Up]);
    let ins = [up.clone(), up, press(PAD1, &[Action::Confirm])];
    let st = step_through(&mut sc, &mut FakeSession::default(), &ins);
    assert!(
        st.kind == StepKind::Push && st.next.is_some() && sc.sel == OPT_LICENSES,
        "Optionen › Lizenzen: {:?}",
        st.kind
    );
}

/// Die Tafel liegt im Fenster unter dem Titelstrich (und der Karte) und über dem Hinweis; die Zeilen überlappen nicht.
#[test]
fn table_geometry() {
    for win in [rect(0, 0, 1280, 720), rect(0, 0, 1920, 1080), rect(0, 0, 640, 360)] {
        let k = win.dy() as f64 / 1080.0;
        for (n, map) in [(KEY_ACTIONS.len(), 0.0), (MAX_TABLE_ROWS, 0.0), (ISLE_ROWS, MAP_H)] {
            let tg = table_place(win, n, map);
            let mut prev_bottom = (174.0 + map) * k;
            for i in 0..=n {
                let (x, y, w, h) = tg.row(i);
                assert!(
                    x >= 0.0 && x + w <= win.dx() as f64 && y >= prev_bottom - 1e-9 && y + h <= 1018.0 * k && tg.px < h,
                    "{win:?}: Zeile {i} von {n} bei {x}/{y} {w}x{h} (Schrift {})",
                    tg.px
                );
                prev_bottom = y + h;
            }
        }
    }
}

/// B-1139: Jede genannte Rust-Bibliothek steht in der `Cargo.toml` eines Spiel-Crates (workspace oder direkt), damit die Liste
/// nicht wieder von dem abweicht, was das Spiel linkt. Werke ohne Crate (Schrift, Klänge) sind ausgenommen.
#[test]
fn licenses_match_cargo_toml() {
    let crates = ["k3c-game", "k3c-platform", "k3c-data", "k3c-rig", "k3c-room", "k3c-sim"];
    let manifest = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("..");
    let tomls: String = crates
        .iter()
        .map(|c| std::fs::read_to_string(manifest.join(c).join("Cargo.toml")).unwrap_or_default())
        .collect();
    let mut checked = 0;
    for l in licenses()
        .iter()
        .filter(|l| l.place.contains("github.com") || l.place.contains("gitlab.com"))
    {
        let name = l.work.split(',').next().unwrap_or(l.work).trim();
        assert!(
            tomls
                .lines()
                .any(|t| t.trim_start().starts_with(&format!("{name} ="))
                    || t.trim_start().starts_with(&format!("{name}."))),
            "{name} steht in keiner Cargo.toml der Spiel-Crates"
        );
        checked += 1;
    }
    assert_eq!(checked, 8, "acht Crates in der Liste");
}

/// „Lage der Insel“: links die Insel, rechts der Vorrat, auch bei ungleich vielen Zeilen und nie mehr als passen.
#[test]
fn isle_page_splits_land_and_goods() {
    let row = |label: &str, goods: bool| IsleRow {
        label: label.to_string(),
        value: "1".to_string(),
        goods,
    };
    let mut t = Table::default();
    fill_isle(
        &mut t,
        "de",
        vec![row("Zeit", false), row("Gold", true), row("Holz", true)],
    );
    assert_eq!(t.title, "Lage der Insel");
    assert_eq!(t.rows.len(), 2);
    assert_eq!((t.rows[0][0].as_str(), t.rows[0][2].as_str()), ("Zeit", "Gold"));
    assert_eq!((t.rows[1][0].as_str(), t.rows[1][2].as_str()), ("", "Holz"));
    let mut full = Table::default();
    fill_isle(&mut full, "de", vec![row("x", true); 40]);
    assert_eq!(full.rows.len(), ISLE_ROWS);
}
