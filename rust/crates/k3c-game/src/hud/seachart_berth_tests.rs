//! B-1382: Das Schiff liegt auf der Karte frei: ganz im Bild, neben jeder Insel und jedem Namensband, allein und zu
//! zweit, für 1 bis 200 Inseln.

use super::super::layout::Rect;
use super::super::seachart_layout::crossing;
use super::super::seachart_layout_tests::{chart, stages, widths};
use super::super::seekarte::SeaView;
use super::super::testutil::open_switch;
use super::*;
use crate::view::frame::RouteIsland;

/// Karte mit `counts[e]` Inseln in Etappe e; reihum die Bilder der Welt `world`.
fn model(c: &SeaChart, v: &ChartView, counts: &[usize], world: &str) -> ChartModel {
    let route: Vec<RouteIsland> = (1..)
        .zip(counts)
        .flat_map(|(etappe, n)| std::iter::repeat_n(etappe, *n))
        .enumerate()
        .map(|(i, etappe)| RouteIsland {
            id: format!("i{i}"),
            etappe,
            ..RouteIsland::default()
        })
        .collect();
    let mut sea = SeaView::default();
    sea.refresh("de", "pfeile", Some(&open_switch("")), &route);
    let mut m = ChartModel::default();
    m.sync(c, &sea, world, v.squash);
    m
}

fn views(c: &SeaChart) -> [ChartView; 2] {
    [1080.0, 540.0].map(|h| ChartView::of(c, Rect::new(0.0, 0.0, 1920.0, h)))
}

fn crosses(a: [f64; 4], b: [f64; 4]) -> bool {
    a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
}

/// Was das Schiff am Liegeplatz `at` stört.
fn trouble(c: &SeaChart, v: &ChartView, m: &ChartModel, at: usize) -> Option<String> {
    let [x, y] = berth(c, v, m)?;
    let (own, [left, top, right, bottom]) = (&m.places[at], c.ship.size);
    let hull = [x - left * own.s, y - top * own.s, x + right * own.s, y + bottom * own.s];
    let cam = camera_target(m.bounds, v.width, own.x);
    if hull[0] < cam + 24.0 || hull[2] > cam + v.width - 24.0 {
        return Some("seitlich im Rahmen".to_string());
    }
    if v.y(hull[3]) > v.cell.h - 60.0 * v.text || v.y(hull[1]) < 50.0 * v.text {
        return Some("unter Fußzeile oder Titel".to_string());
    }
    for (i, (q, isle)) in m.places.iter().zip(&m.isles).enumerate() {
        let [rx, ry, high] = isle.radius;
        let r = if i == at {
            [rx * 0.8, ry * 0.8, high * 0.8]
        } else {
            [rx, ry, high]
        };
        let on = (0..=20).any(|a| {
            let x = hull[0] + (hull[2] - hull[0]) * f64::from(a) / 20.0;
            (0..=12).any(|b| on_isle(q, x, hull[1] + (hull[3] - hull[1]) * f64::from(b) / 12.0, r))
        });
        let (mid, zoom) = (q.y + (ry + c.name.below) * q.s, c.name.normal * v.text / v.k);
        let (w, h) = (c.name.max_width / 2.0 * zoom, 17.0 * zoom);
        if on || crosses(hull, [q.x - w, mid - h, q.x + w, mid + h]) {
            return Some(format!("{} {i}", if on { "Insel" } else { "Name" }));
        }
    }
    None
}

#[test]
fn das_schiff_liegt_neben_inseln_und_namen_und_ganz_im_bild() {
    let c = chart();
    assert_eq!(views(&c).map(|v| v.width), widths(&c));
    let patterns: [&[usize]; 6] = [
        &[1],
        &[2],
        &[1, 2],
        &[2, 1],
        &[1, 2, 1, 3, 1, 1, 2, 2, 4, 1, 5],
        &[1, 6, 2, 6, 6, 3],
    ];
    for v in views(&c) {
        for n in [1, 2, 3, 4, 5, 6, 7, 8, 12, 40, 200] {
            for (pattern, world) in patterns
                .iter()
                .zip(["standard", "sengoku", "nil", "britannien"].iter().cycle())
            {
                let mut m = model(&c, &v, &stages(n, pattern), world);
                m.isles.iter_mut().for_each(|i| i.current = false);
                for at in 0..n {
                    m.isles[at].current = true;
                    let bad = trouble(&c, &v, &m, at);
                    assert_eq!(bad, None, "{n} Inseln {pattern:?}, Schiff an {at}, squash {}", v.squash);
                    m.isles[at].current = false;
                }
            }
        }
    }
}

/// Nächste Karte der Kampagne: Das Schiff liegt dort, wo die Fahrt nach rechts beginnt.
#[test]
fn der_erste_liegeplatz_ist_der_anfang_der_fahrt() {
    let c = chart();
    let v = views(&c)[0];
    let m = model(&c, &v, &[1, 2, 1], "standard");
    let sail = crossing(&c.voyage, &m.places, 0, 1, v.width).expect("Fahrt");
    let [x, y] = berth(&c, &v, &m).expect("Liegeplatz");
    let (dx, dy) = (x - m.places[0].x - sail.curve[0][0], y - sail.curve[0][1]);
    assert!(dx.hypot(dy) < 15.0, "{dx} {dy}");
}

/// Ist kein Platz frei, zählt der mit den wenigsten Überdeckungen; ohne Inseln gibt es keinen.
#[test]
fn ohne_freien_platz_gilt_der_beste() {
    let mut c = chart();
    let v = views(&c)[0];
    let m = model(&c, &v, &[1], "standard");
    c.ship.berths = vec![[0.0, 160.0], [0.0, 60.0]]; // auf Insel und Name, nur auf der Insel
    let [x, y] = berth(&c, &v, &m).expect("Liegeplatz");
    assert_eq!((x, y), (m.places[0].x, m.places[0].y + 60.0 * m.places[0].s));
    assert_eq!(berth(&c, &v, &ChartModel::default()), None);
}
