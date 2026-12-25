//! Fußzeile der Seekarte (B-1383): goldene Tasten statt Papierkappen, am Pad rund, an der Tastatur als Goldplatte.

use k3c_data::scenes_sea::sea_chart;
use k3c_platform::{Rect as PRect, TexId};

use super::super::drawstock::Icon;
use super::super::icons::KEY_ASSETS;
use super::super::keyicons_tests::font;
use super::super::layout::Rect;
use super::super::seachart_back::Scene;
use super::super::seachart_view::{ChartView, Sheets};
use super::super::state::SeatState;
use super::super::testutil::painted_hud;
use super::super::trophy_tests::Sprites;
use super::*;
use crate::art::{Clip, Painted, SheetFrame};
use crate::view::profile::{PROFILE_ARROWS, PROFILE_WASD};

const PAPER: TexId = TexId(99);
/// Goldene Blätter: Bild, Stück, Bewegung.
const GOLD_KEYS: [(u32, &str, &str); 5] = [
    (1, "anzeige/taste", "a"),
    (2, "anzeige/taste", "kappe"),
    (3, "anzeige/taste-pad", "b"),
    (4, "anzeige/taste-pad", "links"),
    (5, "anzeige/taste-pad", "rechts"),
];

fn clip(t: u32) -> Clip {
    Clip {
        tex: TexId(t),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 100.0,
        h: 60.0,
        columns: 1,
        foot: (50.0, 30.0),
        density: 1.0,
        stride: 0.0,
    }
}

/// Die Bilder der Fußzeile in `cell`; mit `gold` liegen die goldenen Tasten bereit, die Papiertasten immer.
fn drawn(profile: &str, cell: Rect, gold: bool) -> Vec<TexId> {
    let mut h = painted_hud();
    let lib = h.lib.clone().expect("Bibliothek");
    if gold {
        let art = Painted::of(GOLD_KEYS.map(|(t, id, anim)| (id, anim, clip(t))));
        lib.borrow_mut().painted = Some(std::rc::Rc::new(art));
    }
    h.lean_art = h.find_lean_art(&SeatState::default());
    let _drawing = lib.borrow_mut(); // wie `draw_cell`: Papiertasten kommen aus dem Zwischenspeicher
    let paper = Icon {
        frame: SheetFrame {
            tex: PAPER,
            src: PRect::new(0.0, 0.0, 32.0, 32.0),
        },
        fw: 32,
        fh: 32,
    };
    h.icon_cache = KEY_ASSETS.iter().map(|a| (*a, paper)).collect();
    let rule = sea_chart().expect("sea-chart.json");
    let scene = Scene {
        rule,
        view: ChartView::of(rule, cell),
        art: Sheets(None),
        cam: 0.0,
        t: 0.0,
    };
    let mut footer = Footer::default();
    footer.sync("de", profile, true, true);
    let mut c = Sprites::default();
    h.chart_footer(&mut c, &scene, Some(&mut font()), &mut footer);
    c.0.iter().map(|s| s.0).collect()
}

/// B-1383: Allein und in der Bildhälfte steht auf der gemalten Karte keine Papiertaste.
#[test]
fn auf_der_gemalten_karte_sind_alle_tasten_golden() {
    let [full, half] = [1080.0, 540.0].map(|h| Rect::new(0.0, 0.0, 1920.0, h));
    for cell in [full, half] {
        let pad = drawn(PROFILE_GAMEPAD, cell, true);
        assert_eq!(pad, [4, 5, 1, 3].map(TexId), "Steuerkreuz, A, B");
        for profile in [PROFILE_ARROWS, PROFILE_WASD] {
            let keys = drawn(profile, cell, true);
            assert!(keys.iter().all(|t| *t == TexId(2)), "{profile}: {keys:?}");
            assert_eq!(
                keys.len(),
                4 * 3,
                "{profile}: links, rechts, bestätigen, zurück in je drei Streifen"
            );
        }
    }
}

/// Fehlen die goldenen Blätter, bleibt die Zeile wie bisher: Papierkappen an der Tastatur, Text am Pad.
#[test]
fn ohne_goldene_blaetter_bleibt_der_rueckfall() {
    let cell = Rect::new(0.0, 0.0, 1920.0, 1080.0);
    let keys = drawn(PROFILE_ARROWS, cell, false);
    assert!(!keys.is_empty() && keys.iter().all(|t| *t == PAPER), "{keys:?}");
    assert_eq!(drawn(PROFILE_GAMEPAD, cell, false), [PAPER], "nur A hat ein Papierbild");
}

/// Ohne neue Regel ist B unbelegt, mit nur einem Ziel gibt es nichts zu wählen.
#[test]
fn die_zeilen_nennen_nur_belegte_tasten() {
    let mut f = Footer::default();
    f.sync("de", PROFILE_GAMEPAD, true, true);
    assert_eq!(f.texts(), ["◄ ► Insel wählen", "A Segel setzen", "B Zurück"]);
    f.sync("de", PROFILE_ARROWS, true, true);
    assert_eq!(f.texts()[2], "Esc Zurück");
    f.sync("de", PROFILE_GAMEPAD, false, false);
    assert_eq!(f.texts(), ["", "A Segel setzen", ""]);
}

#[test]
fn lange_tastennamen_stossen_in_der_fusszeile_nicht_an() {
    let cells = [-245.0, 0.0, 245.0];
    let (xs, shrink) = footer_places([150.0, 160.0, 90.0], cells, 720.0, 22.0);
    assert_eq!((xs, shrink), (cells, 1.0));
    let widths = [420.0, 250.0, 130.0];
    let (xs, shrink) = footer_places(widths, cells, 720.0, 22.0);
    assert!(shrink < 1.0);
    for i in 0..2 {
        assert!(xs[i] + widths[i] * shrink / 2.0 < xs[i + 1] - widths[i + 1] * shrink / 2.0);
    }
    assert!(xs[0] - widths[0] * shrink / 2.0 >= -360.5 && xs[2] + widths[2] * shrink / 2.0 <= 360.5);
}
