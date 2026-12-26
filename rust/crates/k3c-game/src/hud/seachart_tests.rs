//! NW8.3 (B-1382): Modell, Lage, Kamera und Zeichnen der gemalten Seekarte; Hinweise bei fehlendem Mitspieler; Fahrt.

use k3c_data::look::with_profile;
use k3c_data::scenes_sea::{SeaChart, sea_chart};
use k3c_platform::{Frame as Screen, TexId};
use k3c_sim::state::SwitchTarget;

use super::Hud;
use super::layout::Rect;
use super::seachart_camera::camera_target;
use super::seachart_layout::{course, crossing};
use super::seachart_model::{ChartModel, picture};
use super::seachart_state::ChartSeat;
use super::seachart_view::ChartView;
use super::seachart_voyage::{heading, wake_spot};
use super::seekarte::SeaView;
use super::testutil::{Sprites, open_switch, painted_hud, sea_route, sea_world, set_world};
use crate::art::{Clip, Painted};
use crate::view::cell::{Cell, new_camera, rect};
use crate::view::frame::{Frame, RouteIsland};

fn rule() -> &'static SeaChart {
    sea_chart().expect("sea-chart.json")
}

fn view_of(route: &[RouteIsland]) -> SeaView {
    let mut sea = SeaView::default();
    sea.refresh("de", "xbox", Some(&open_switch("")), route);
    sea
}

fn model(route: &[RouteIsland], world: &str) -> ChartModel {
    let mut m = ChartModel::default();
    m.sync(rule(), &view_of(route), world, 1.0);
    m
}

fn cells() -> [Cell; 2] {
    std::array::from_fn(|i| {
        let r = rect(0, 540 * i as i64, 1920, 540 * (i as i64 + 1));
        Cell {
            index: i as i64,
            player: i as i64,
            rect: r,
            camera: new_camera(r, 0.0, 32.0),
        }
    })
}

#[test]
fn halbe_und_ganze_zelle_haben_ihren_ausschnitt() {
    let full = ChartView::of(rule(), Rect::new(0.0, 0.0, 1920.0, 1080.0));
    assert_eq!((full.k, full.top, full.width, full.title), (1.0, 0.0, 1920.0, 1.0));
    let half = ChartView::of(rule(), Rect::new(0.0, 540.0, 1920.0, 540.0));
    assert_eq!((half.k, half.width), (0.6, 3200.0));
    let (top, bottom) = (half.y(half.top), half.y(half.top + rule().split.height));
    assert_eq!((top, bottom), (540.0, 1080.0));
    // jede Insel samt Name liegt in der Höhe der Hälfte
    let footer_top = 1080.0 - (40.0 + 35.0) * half.text;
    let horizon = rule().background.horizon;
    for column in &rule().layout.columns {
        for [_, y, s] in [column.single, column.upper, column.lower] {
            let y = horizon + (y - horizon) * half.squash;
            assert!(half.y(y - 210.0 * s) >= 540.0, "Gipfel bei {y}");
            let name = y + (113.0 + rule().name.below) * s;
            assert!(
                half.y(name) + 17.0 * half.text <= footer_top + 8.0,
                "Name bei {y} unter der Fußzeile"
            );
        }
    }
}

#[test]
fn das_modell_folgt_der_karte() {
    let route = sea_route();
    let m = model(&route, "sengoku");
    assert_eq!(m.isles.len(), 4);
    assert_eq!(m.places.len(), 4);
    assert_eq!(m.ship_at(), 0, "die aktuelle Insel a");
    assert_eq!(
        m.isles[1].sheet,
        format!("seekarte/insel-{}", picture(rule(), "sengoku", "b", 1))
    );
    assert_eq!(picture(rule(), "gibtsnicht", "x", 0), rule().fallback["standard"][0]);
    assert_eq!(picture(rule(), "nil", "island3", 0), "pyramiden");
    let y: Vec<f64> = m.order.iter().map(|&i| m.places[i].y).collect();
    assert!(y.windows(2).all(|w| w[0] <= w[1]), "von hinten nach vorn");
}

#[test]
fn die_kamera_wartet_beim_oeffnen_und_steht_in_der_pause() {
    let route: Vec<RouteIsland> = (0..40)
        .map(|i| RouteIsland {
            id: format!("i{i}"),
            etappe: i + 1,
            ..RouteIsland::default()
        })
        .collect();
    let mut seat = ChartSeat {
        model: model(&route, "standard"),
        ..ChartSeat::default()
    };
    seat.model.isles.iter_mut().for_each(|i| i.pointed = false);
    let start = seat.glide(&rule().camera, 1.0, false, 1920.0);
    assert_eq!(start, camera_target(seat.model.bounds, 1920.0, seat.model.ship_x()));
    // neues Ziel weit weg: sie springt heran statt sekundenlang zu fahren
    seat.model.isles[39].pointed = true;
    seat.model.isles[39].kind = super::seekarte::SeaKind::Target;
    let mut cam = start;
    for i in 1..=150 {
        cam = seat.glide(&rule().camera, 1.0 + f64::from(i) / 60.0, false, 1920.0);
    }
    let want = camera_target(seat.model.bounds, 1920.0, seat.model.places[39].x);
    assert!((cam - want).abs() < 1.0, "in 2,5 s da: {cam} statt {want}");
    let time = seat.time;
    assert_eq!(seat.glide(&rule().camera, 9.0, true, 1920.0), cam);
    assert_eq!(seat.time, time, "in der Pause stehen auch die Wellen");
}

fn manual_world(choice: &str, second_x: f64) -> (Hud, Frame) {
    let (mut w, mut f) = sea_world();
    let mut sw = open_switch(choice);
    sw.manual = true;
    sw.missing = (second_x - 50.0).abs() > 3.0;
    w.island_switch = Some(sw);
    w.players[1].x = second_x;
    set_world(&mut f, &w);
    (painted_hud(), f)
}

/// Lauscht `n` Takte zu 0,1 s und zählt, wie oft der Hinweis „Schiff wartet“ bei jedem Spieler aufgeht.
fn hints(h: &mut Hud, f: &mut Frame, n: usize) -> [usize; 2] {
    let text = super::texts::tr("de", "sea.chart.call");
    let (mut count, mut was) = ([0; 2], [false; 2]);
    for _ in 0..n {
        h.listen(f);
        f.clock += 0.1;
        for p in 0..2 {
            let now = h.seats[p].lean.notes.text == text;
            count[p] += usize::from(now && !was[p]);
            was[p] = now;
        }
    }
    count
}

#[test]
fn der_fehlende_liest_je_wahl_einmal_dass_das_schiff_wartet() {
    let (mut h, mut f) = manual_world("b", 90.0);
    f.settings.language = "de".to_string();
    assert_eq!(hints(&mut h, &mut f, 60), [0, 1], "nur beim Fehlenden, einmal");
    assert_eq!(h.chart.waiting, "Warten auf Spieler 2");
    // zurückgenommen und neu bestätigt: wieder ein Hinweis
    let (_, mut off) = manual_world("", 90.0);
    off.settings.language = "de".to_string();
    off.clock = f.clock;
    assert_eq!(hints(&mut h, &mut off, 2), [0, 0]);
    f.clock = off.clock;
    assert_eq!(hints(&mut h, &mut f, 60), [0, 1]);
    // ohne die neue Regel kein Hinweis
    let (mut old, mut g) = manual_world("b", 90.0);
    let mut w = (**g.stages[0].world.as_ref().expect("Welt")).clone();
    w.island_switch.as_mut().expect("Wechsel").manual = false;
    set_world(&mut g, &w);
    assert_eq!(hints(&mut old, &mut g, 20), [0, 0]);
}

/// Zu zweit: jede Hälfte hat ihre Kamera (AC-04).
#[test]
fn zwei_haelften_zeichnen_die_gemalte_karte_fuer_sich() {
    let (mut w, mut f) = sea_world();
    f.route = (0..24)
        .map(|i| RouteIsland {
            id: if i < 4 {
                ["a", "b", "c", "d"][i].to_string()
            } else {
                format!("i{i}")
            },
            etappe: i as i64 + 1,
            ..RouteIsland::default()
        })
        .collect();
    let mut sw = open_switch("");
    sw.targets.push(SwitchTarget {
        id: "i23".to_string(),
        ..SwitchTarget::default()
    });
    w.island_switch = Some(sw);
    set_world(&mut f, &w);
    let mut h = painted_hud();
    h.listen(&f);
    h.seats[1].sea.cursor = 2; // das ferne Ziel
    h.listen(&f);
    let mut screen = Screen::new();
    for i in 0..180 {
        h.now = Some(f64::from(i) / 60.0);
        for c in cells() {
            h.draw_cell(&mut screen, &c);
        }
    }
    let cam = |p: usize| h.chart.seats[p].cam.glide.x;
    assert_eq!(h.chart.seats[0].model.isles.len(), 24);
    assert!(cam(1) > cam(0) + 2000.0, "{} / {}", cam(0), cam(1));
}

#[test]
fn das_kielwasser_folgt_dem_schiff() {
    let r = rule();
    let m = model(&sea_route(), "standard");
    for (from, to, first) in [(0, 3, "ost"), (3, 0, "west")] {
        let c = crossing(&r.voyage, &m.places, from, to, 1920.0).expect("Fahrt");
        assert!(
            wake_spot(r, &c, 0.0, 5.0, 1, 1.0).is_none(),
            "vor dem Ablegen kein Kielwasser"
        );
        let (p, age) = wake_spot(r, &c, 2.5, 5.0, 30, -1.0).expect("Fleck");
        let ship = super::seachart_layout::point_on(&c.curve, course(0.5));
        assert!((ship[0] - p[0]) * c.heading > 0.0 && age > 0.0, "hinter dem Schiff");
        assert_eq!(r.ship.directions[heading(&c, course(0.5))], first);
    }
}

/// Unter der Karte bleibt die Anzeige still: Goldschrift liegt sonst über ihr, denn sie zeichnet in eigenen Ausschnitten.
#[test]
fn unter_der_karte_steht_kein_beutel() {
    let sheet = Clip {
        tex: TexId(7),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 10.0,
        h: 10.0,
        columns: 1,
        foot: (5.0, 5.0),
        density: 1.0,
        stride: 0.0,
    };
    let drawn = |open: bool| {
        let (mut w, mut f) = sea_world();
        w.island_switch = open.then(|| open_switch(""));
        set_world(&mut f, &w);
        let mut h = painted_hud();
        let lib = h.lib.clone().expect("Bibliothek");
        let art = Painted::of(["leer", "wenig", "halb", "viel", "prall"].map(|level| ("anzeige/beutel", level, sheet)));
        lib.borrow_mut().painted = Some(std::rc::Rc::new(art));
        for i in 0..10 {
            f.clock = 1.0 + f64::from(i) / 30.0;
            h.listen(&f);
        }
        assert_eq!(h.seats[0].sea.open, open);
        let mut c = Sprites::default();
        h.draw_cell(&mut c, &cells()[0]);
        c.0.iter().filter(|s| s.0 == sheet.tex).count()
    };
    with_profile("k2c", || {
        assert!(drawn(false) > 0, "ohne Karte zeigt die Anzeige den Beutel");
        assert_eq!(drawn(true), 0);
    });
}
