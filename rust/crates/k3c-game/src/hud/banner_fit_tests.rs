//! Port von `native/k3c-game/hud/banner_fit_test.go`.
//!
//! Die zwei Bild-Tests messen mit der echten Schrift (`public/schrift/k3c.ttf`, fehlt sie: übersprungen).

use std::path::Path;

use serde_json::json;

use super::banner::{BANNER_MAX_CHARS, fall_text, fit_banner};
use super::draw::{fit_px, rect_of};
use super::fonts::scale_of;
use super::layout::ITEM_BANNER;
use super::state::SeatState;
use super::testutil::{hud, two_players};
use super::texts::{tf, tr};
use crate::art::{Font, PLAIN_FONT_PATH, load_font};
use crate::view::cell::{Cell, rect};
use crate::view::frame::Event;
use k3c_sim::state::Event as SimEvent;

fn event(v: serde_json::Value) -> Event {
    let data: SimEvent = v.as_object().cloned().unwrap_or_default();
    Event {
        stage: 0,
        tick: 0,
        data,
    }
}

/// Burgfall-Banner (B-813 AC-01): Im Modus „lost“ (castleFallen und gameOver im selben Takt) nennt die Meldung die
/// Verluste dieses Modus, sonst die des Stufenverlusts; beide ganz, ohne „…“. Braucht `hud.Listen` (RU20.4).
#[test]
fn burgfall_banner_verluste() {
    let cases = [
        (true, "Die Insel ist komplett verloren", "Hälfte der Vorräte"),
        (false, "Hälfte der Vorräte sind verloren", "komplett verloren"),
    ];
    for (over, want, miss) in cases {
        let (_, mut f) = two_players(0);
        f.events = vec![event(json!({"type": "castleFallen"}))];
        if over {
            f.events.push(event(json!({"type": "gameOver"})));
        }
        let mut h = hud();
        h.listen(&f);
        let got = &h.seats[0].lean.notes.text;
        assert!(
            got.contains(want) && !got.contains(miss) && !got.contains('…'),
            "gameOver {over}: {got:?}"
        );
    }
}

/// font lädt die echte Schrift; fehlt sie, überspringt der Test (Go: `t.Skipf`).
fn font() -> Option<Font> {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../..")
        .join(PLAIN_FONT_PATH);
    load_font(&path, true).ok()
}

/// banner_in_zelle: Die Meldung mit dem Text liegt bei 2 Spielern in einem Fenster win ganz in der Zelle (fit_px
/// verkleinert die Schrift, wenn nötig); false, wenn nicht.
fn banner_in_zelle(font: &Font, text: &str, win: (i64, i64)) -> bool {
    let c = Cell {
        rect: rect(0, 0, win.0, win.1 / 2),
        ..Cell::default()
    };
    let mut h = hud();
    h.cells = 2;
    let mut st = SeatState::default();
    st.lean.notes.say(text.to_string(), 9.0);
    for _ in 0..10 {
        st.lean.notes.step(0.1);
    }
    let rows = h.lean_rows(&st, false, "");
    let (pl, px) = h.lean_place(&st, &c, scale_of(&c, 2), (Some(font), None), &rows, &[]);
    let (w, _) = font.measure(text, px[2]);
    let r = pl.at[ITEM_BANNER];
    pl.ok[ITEM_BANNER] && r.inside(rect_of(c.rect)) && px[2] > 0.0 && w <= r.w + 1.0
}

const WINDOWS: [(i64, i64); 3] = [(1280, 720), (1920, 1080), (640, 720)];

/// Die Meldung liegt mit der echten Schrift ganz in der Zelle (B-813 AC-01): 2 Spieler bei 1280 × 720 und 1920 × 1080,
/// dazu ein schmales Fenster, in dem fit_px die Schrift verkleinert.
#[test]
fn burgfall_banner_im_bild() {
    let Some(font) = font() else { return };
    let text = fit_banner(tr("de", "ev.castleFallen"), BANNER_MAX_CHARS);
    for win in WINDOWS {
        assert!(banner_in_zelle(&font, &text, win), "{win:?}: Banner nicht in der Zelle");
    }
    assert!(
        fit_px(28.0, 100.0, 200.0) == 28.0 && fit_px(28.0, 400.0, 200.0) == 14.0,
        "fit_px: passt bleibt, zu breit im Verhältnis kleiner"
    );
}

/// Die Kampf-Meldungen (KS5, B-934) liegen mit der echten Schrift ganz in der Zelle, auch Kronenraub (längste) mit P4.
#[test]
fn kampf_banner_im_bild() {
    let Some(font) = font() else { return };
    for lang in ["de", "en"] {
        for key in ["ev.crownStolen", "ev.stageSafe", "ev.crownTaken", "ev.crownPickedUp"] {
            let text = fit_banner(&tf(lang, key, &[("p", 4.into())]), BANNER_MAX_CHARS);
            assert!(!text.contains('…'), "{lang} {key} gekürzt: {text:?}");
            for win in WINDOWS {
                assert!(
                    banner_in_zelle(&font, &text, win),
                    "{lang} {key} {win:?}: Banner nicht in der Zelle"
                );
            }
        }
    }
}

/// B-1435: Der längste Burgfall jeder Ebene (alles verloren) bleibt in beiden Sprachen ungekürzt und in der Zelle.
#[test]
fn burgfall_jeder_ebene_im_bild() {
    let Some(font) = font() else { return };
    for lang in ["de", "en"] {
        for biome in ["forest", "cave", "mine", "ironhold", "crystal"] {
            let e = event(json!({"biome": biome, "gold": [0], "stock": true, "hub": true}));
            let full = fall_text(lang, &e.data, 0);
            let text = fit_banner(&full, BANNER_MAX_CHARS);
            assert_eq!(text, full, "{lang} {biome} gekürzt");
            assert_eq!(text.matches(',').count(), 3, "{text}: alle vier Verluste");
            for win in WINDOWS {
                assert!(banner_in_zelle(&font, &text, win), "{text} {win:?}");
            }
        }
    }
}
