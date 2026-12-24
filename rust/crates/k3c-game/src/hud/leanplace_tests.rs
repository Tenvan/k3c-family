//! Lage des knappen Modus: nichts überlappt, auch wenn alles auf einmal steht, bei einer Ansicht, zwei Streifen und zwei
//! schmalen Hälften; dazu das Bild selbst: ohne Kästen, mit wenigen Zeichenbefehlen.

use std::cell::RefCell;
use std::path::Path;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::NullCanvas;

use super::*;
use crate::art::{Config, Library, Painted};
use crate::hud::fonts::{BLACK, contrast_ratio, scale_of};
use crate::hud::hints::HintKind;
use crate::hud::story::StoryEntry;
use crate::hud::testutil::{StubView, set_world, two_players};
use crate::hud::tip::Wish;
use crate::hud::{HudDrawer, new};
use crate::view::cell::{Rectangle, new_camera, rect};
use crate::view::frame::Frame;
use crate::view::layer::Listener;
use k3c_sim::state::ActiveEvent;

/// library lädt die Schrift; die gemalte Grafik ist da, aber leer (`None`, wenn sie fehlt).
fn library() -> Option<Rc<RefCell<Library>>> {
    let cfg = Config {
        font_path: Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/schrift/k3c.ttf"),
        strict_font: true,
        ..Config::default()
    };
    let mut lib = Library::new(cfg).ok()?;
    lib.painted = Some(Rc::new(Painted::default()));
    Some(Rc::new(RefCell::new(lib)))
}

fn cells(rects: &[Rectangle]) -> Vec<Cell> {
    rects
        .iter()
        .enumerate()
        .map(|(i, r)| Cell {
            index: i as i64,
            player: i as i64,
            rect: *r,
            camera: new_camera(*r, 0.0, 40.0),
        })
        .collect()
}

/// Ansichten: allein, zwei Streifen, zwei schmale Hälften, klein.
fn views() -> [Vec<Cell>; 4] {
    [
        cells(&[rect(0, 0, 1920, 1080)]),
        cells(&[rect(0, 0, 1920, 540), rect(0, 540, 1920, 1080)]),
        cells(&[rect(0, 0, 960, 540), rect(0, 540, 960, 1080)]),
        cells(&[rect(0, 0, 1280, 360), rect(0, 360, 1280, 720)]),
    ]
}

/// Alles auf einmal: Dämmerung mit Ereignis, Vorrat, Meldung, Skills, Geschichte, Boss, Reise, „gesichert“.
fn busy(d: &mut HudDrawer, f: &mut Frame) {
    let (mut w, _) = two_players(0);
    w.cycle.phase = "dusk".to_string();
    (
        w.stock.wood,
        w.stock.stone,
        w.stock.copper,
        w.stock.iron,
        w.stock.crystal,
    ) = (1400, 900, 300, 200, 90);
    w.dusk_events = vec![ActiveEvent {
        id: "bloodMoon".to_string(),
        ..ActiveEvent::default()
    }];
    for p in &mut w.players {
        p.slots = ["shieldBash", "warCry", "heal", "dash"].map(String::from).to_vec();
        p.cooldowns = vec![12.0; 4];
    }
    set_world(f, &w);
    for i in 0..40 {
        f.clock = f64::from(i) / 30.0;
        d.listen(f);
        for st in &mut d.hud().borrow_mut().seats {
            let l = &mut st.lean;
            l.notes.say(
                "Die Burg ist gefallen! Gebäude, Truppen und Vorräte sind verloren".to_string(),
                9.0,
            );
            l.boss.step("Goblinkönig  ·  Phase 2 von 3", 1.0 / 30.0);
            l.travel.step("Abstieg in Tiefe 1  ■■■□□□□□□□", 1.0 / 30.0);
            let wish = Wish {
                action: (HintKind::Train, "Bergmann ausbilden"),
                profile: "kbd1",
                ..Wish::default()
            };
            l.tip.step("de", &wish, 1.0 / 30.0);
            l.stock.step(true, 0.1);
            l.saved.step(true, 0.1);
            st.story.add(&StoryEntry {
                a: "Der Sohn des Wirts ist fort, seit die Lichter".to_string(),
                b: "über dem Wasser stehen.".to_string(),
            });
            st.story.step(1.0 / 30.0);
        }
    }
}

fn check(p: &Placed, area: Rect, name: &str) {
    for id in (0..ITEM_COUNT).filter(|i| p.ok[*i]) {
        let r = p.at[id];
        assert!(r.inside(area), "{name}: {id} {r:?} ragt aus {area:?}");
        for o in (id + 1..ITEM_COUNT).filter(|o| p.ok[*o]) {
            assert!(!r.overlaps(p.at[o]), "{name}: {id} {r:?} schneidet {o} {:?}", p.at[o]);
        }
    }
}

#[test]
fn nichts_ueberlappt_auch_bei_zwei_spielern() {
    with_profile("k2c", || {
        let Some(lib) = library() else { return };
        for view in views() {
            let mut d = new(Some(Rc::clone(&lib)), Box::new(StubView));
            let (_, mut f) = two_players(0);
            f.seats.truncate(view.len());
            busy(&mut d, &mut f);
            for c in &view {
                let name = format!("{} Zellen, {:?}", view.len(), c.rect);
                let mut h = d.hud().borrow_mut();
                let st = std::mem::take(&mut h.seats[c.player as usize]);
                let k = scale_of(c, view.len() as i64);
                let rows = h.lean_rows(&st, c.index == view.len() as i64 - 1, "gesichert");
                let lib = lib.borrow();
                let hint = h.tip_spot(&st, c, k, Some(&lib.font)).expect("Hinweis").at;
                let (p, px) = h.lean_place(&st, c, k, (Some(&lib.font), Some(&lib.title)), &rows, &[hint]);
                check(&p, rect_of(c.rect), &name);
                assert!(
                    hint.inside(rect_of(c.rect)) && !p.at.iter().any(|r| r.w > 0.0 && r.overlaps(hint)),
                    "{name}"
                );
                for id in [
                    ITEM_PLAYER,
                    ITEM_BOSS,
                    ITEM_BANNER,
                    ITEM_SKILLS,
                    ITEM_SHARED,
                    ITEM_STORY,
                ] {
                    assert!(p.ok[id], "{name}: {id} fehlt");
                }
                let anchors = if view.len() > 1 { &SPLIT_ANCHORS } else { &LEAN_ANCHORS };
                assert!(hint.y > c.screen_y(0.0), "{name}: {hint:?} gehört über den Fluss");
                for id in [ITEM_PLAYER, ITEM_SHARED, ITEM_BOSS] {
                    let y = c.rect.min.y as f64 + anchors[id].dy * k;
                    let off = (p.at[id].y - y).abs();
                    assert!(off < 0.01, "{name}: {id} steht nicht an seinem Anker");
                }
                for id in [ITEM_STORY, ITEM_EVENTS, ITEM_BANNER] {
                    let foot = c.rect.max.y as f64 - anchors[id].dy * k;
                    assert!(hint.y >= foot, "{name}: {id} rückt vor {hint:?}");
                }
                assert!(
                    px.iter().zip(&rows).all(|(px, r)| r.alpha == 0.0 || *px > 0.0),
                    "{name}: {px:?}"
                );
            }
        }
    });
}

/// Lesbar aus drei Metern: keine Schrift unter 24 Pixeln bei 1080 Zeilen, Kontrast zur dunklen Kontur.
#[test]
fn schrift_gross_und_klar() {
    for px in [
        PURSE_PX * PURSE,
        PURSE_PX * PURSE_SPLIT,
        STOCK_PX,
        DAY_PX,
        DAY_SPLIT_PX,
        TONIGHT_PX,
        NOTE_PX,
        SAVED_PX,
        BOSS_PX,
        BOSS_SPLIT_PX,
        TRAVEL_PX,
    ] {
        assert!(px >= 24.0);
    }
    assert!(contrast_ratio(crate::hud::drawlean::INK, BLACK) >= 4.5);
}

/// Ruhe: je Ansicht nur der Beutel, kein Kasten; im Profil `go` bleibt das volle HUD mit seinen Kästen.
#[test]
fn ruhe_ohne_kasten() {
    let Some(lib) = library() else { return };
    let view = &views()[1];
    let run = |d: &mut HudDrawer| {
        let (_, mut f) = two_players(0);
        for i in 0..150 {
            f.clock = f64::from(i) / 30.0;
            d.listen(&f);
        }
        let mut c = NullCanvas::default();
        // Diese Fläche zählt nur; `draw` fragte sie, ob sie malen kann
        for cell in view {
            d.hud().borrow_mut().draw_cell(&mut c, cell);
        }
        (c.rects, c.texts)
    };
    let (rects, _) = run(&mut new(Some(Rc::clone(&lib)), Box::new(StubView)));
    assert!(rects > 6, "volles HUD: {rects} Flächen");
    with_profile("k2c", || {
        let mut d = new(Some(lib), Box::new(StubView));
        let (rects, texts) = run(&mut d);
        assert_eq!(rects, 0, "kein Kasten");
        // Je Hälfte eine Zahl: 24 für die weiche Kontur, 1 Schatten, 6 Stufen des Verlaufs
        assert_eq!(texts, 2 * 31, "sonst kein Text");
        for st in &mut d.hud().borrow_mut().seats {
            st.lean.quiet = true;
        }
        let mut c = NullCanvas::default();
        d.hud().borrow_mut().draw_cell(&mut c, &view[0]);
        assert_eq!((c.rects, c.texts), (0, 0), "in der Pause gar nichts");
    });
}

#[test]
fn zahl_vor_dem_schraegstrich() {
    assert_eq!((amount("14/30"), amount("7")), ("14", "7"));
    assert_eq!(title("Abstieg in Tiefe 1  ■■□□"), "Abstieg in Tiefe 1");
    assert_eq!(title("Aufstieg in Tiefe 2  □□□□"), "Aufstieg in Tiefe 2");
    assert_eq!(title("Goblinkönig  ·  Phase 2 von 3"), "Goblinkönig  ·  Phase 2 von 3");
}
