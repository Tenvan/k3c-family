//! NW8.3: die Formeln der Seekarte wie `layout.test.ts`, die Zahlen aus `layout.ts` gerechnet (1:1-Nachweis), dazu
//! B-1382/AC-01 (1 bis 200 Inseln, ganzes Bild und Bildhälfte).

use k3c_data::Source;
use k3c_data::scenes_sea::{SeaChart, sea_chart_from};

use super::seachart_camera::camera_target;
use super::seachart_layout::*;

pub(super) fn chart() -> SeaChart {
    sea_chart_from(&Source::Embedded).expect("sea-chart.json")
}

/// Sichtbare Breite der Karte: ganzes Bild und Bildhälfte.
pub(super) fn widths(c: &SeaChart) -> [f64; 2] {
    let [w, h] = c.formats.wide.size;
    [w, w * c.split.height / (h / 2.0)]
}

pub(super) fn placed(c: &SeaChart, counts: &[usize]) -> Vec<Place> {
    let mut out = Vec::new();
    place(&c.layout, counts, &mut out);
    out
}

/// Etappen mit zusammen `n` Inseln, Belegung reihum aus `pattern`.
pub(super) fn stages(n: usize, pattern: &[usize]) -> Vec<usize> {
    let mut out = Vec::new();
    let mut rest = n;
    while rest > 0 {
        let take = rest.min(pattern[out.len() % pattern.len()]);
        out.push(take);
        rest -= take;
    }
    out
}

fn worlds() -> Vec<Vec<usize>> {
    let patterns: [&[usize]; 3] = [&[1], &[1, 2, 1, 3, 1, 1, 2, 2, 4, 1, 5], &[1, 6, 2, 6, 6, 3]];
    let all = [1, 5, 12, 40, 200].into_iter();
    all.flat_map(|n| patterns.map(|p| stages(n, p))).collect()
}

fn near(a: &[f64], b: &[f64]) {
    assert_eq!(a.len(), b.len(), "{a:?} {b:?}");
    for (x, y) in a.iter().zip(b) {
        assert!((x - y).abs() < 1e-9, "{a:?} != {b:?}");
    }
}

/// Größte Radien: [Ufer x, Ufer y, Gipfel].
fn worst(c: &SeaChart) -> [f64; 3] {
    [0, 1, 2].map(|k| c.radius.values().map(|r| r[k]).fold(0.0, f64::max))
}

#[test]
fn plaetze_grenzen_und_wege_wie_layout_ts() {
    let c = chart();
    let p = placed(&c, &[1, 2, 1, 6, 1]);
    let want: [(f64, f64, f64, usize, usize); 11] = [
        (0.0, 800.0, 1.02, 0, 0),
        (408.0, 468.0, 0.78, 1, 1),
        (570.0, 843.0, 0.9, 1, 1),
        (970.0, 792.0, 1.0, 2, 2),
        (1380.0, 456.0, 0.77, 3, 3),
        (1542.0, 838.0, 0.91, 3, 3),
        (1906.0, 394.0, 0.76, 4, 3),
        (1988.0, 792.0, 0.91, 4, 3),
        (2380.0, 474.0, 0.78, 5, 3),
        (2542.0, 845.0, 0.89, 5, 3),
        (2948.0, 796.0, 1.01, 6, 4),
    ];
    let got: Vec<_> = p.iter().map(|q| (q.x, q.y, q.s, q.column, q.stage)).collect();
    assert_eq!(got, want);
    near(&bounds(&c.layout, &p), &[-268.2, 3214.1]);
}

#[test]
fn wege_und_kurven_wie_layout_ts() {
    let c = chart();
    let p = placed(&c, &[1, 2, 1, 6, 1]);
    let mut w = Vec::new();
    links(&p, &mut w);
    let pairs = [
        (0, 1),
        (0, 2),
        (1, 3),
        (2, 3),
        (3, 4),
        (3, 5),
        (4, 6),
        (5, 7),
        (6, 8),
        (7, 9),
        (8, 10),
        (9, 10),
    ];
    assert_eq!(w, pairs);
    near(
        link_curve(&c.route, &p[0], &p[1]).as_flattened(),
        &[
            202.61694377043327,
            714.137159482748,
            272.8978929602021,
            702.2138358971122,
            330.43518539036666,
            647.9578761628214,
            346.46017484584473,
            578.497260147021,
        ],
    );
    near(
        link_curve(&c.route, &p[1], &p[3]).as_flattened(),
        &[
            578.5414622647185,
            516.2484198600214,
            688.9968776451158,
            506.487337589567,
            799.0733157153487,
            564.29875539597,
            853.732557440301,
            660.776964376029,
        ],
    );
    let on = point_on(&link_curve(&c.route, &p[0], &p[1]), 0.3);
    near(&on, &[261.6522572683248, 692.7088119519517]);
}

#[test]
fn fahrt_wie_layout_ts_in_beide_richtungen() {
    let c = chart();
    let p = placed(&c, &[1, 2, 1, 6, 1]);
    let r = crossing(&c.voyage, &p, 0, 4, 1920.0).expect("Fahrt");
    assert_eq!(
        (r.heading, r.start.x, r.start.y, r.goal.x, r.goal.y),
        (1.0, 0.0, 800.0, 2600.0, 456.0)
    );
    near(
        r.curve.as_flattened(),
        &[255.0, 861.2, 943.8, 905.0, 1718.7, 905.0, 2407.5, 502.2],
    );
    near(&r.camera, &[-518.4, 1198.4]);
    let r = crossing(&c.voyage, &p, 5, 1, 1920.0).expect("Fahrt");
    assert_eq!((r.heading, r.goal.x, r.goal.column), (-1.0, -2600.0, 1));
    near(
        r.curve.as_flattened(),
        &[-227.5, 892.6, -924.3, 905.0, -1708.2, 905.0, -2405.0, 514.8],
    );
    near(&r.camera, &[-1401.6, -3118.4]);
    near(&[course(-1.0), course(0.3), course(2.0)], &[0.0, 0.16308, 1.0]);
    assert!(crossing(&c.voyage, &p, 0, 11, 1920.0).is_none(), "unbekannte Insel");
}

/// B-1382/AC-03: Auf der Fahrt folgt die Kamera dem Schiff, auch nach links.
#[test]
fn das_schiff_bleibt_im_bild_und_faehrt_ueber_offenes_meer() {
    let c = chart();
    let p = placed(&c, &[1, 2, 1, 6, 1]);
    let [rx, ry, high] = worst(&c);
    let width = c.formats.wide.size[0];
    for (from, to) in [(0, 1), (3, 1), (4, 5), (5, 4), (0, 10)] {
        let r = crossing(&c.voyage, &p, from, to, width).expect("Fahrt");
        assert_eq!(r.heading > 0.0, to > from);
        let seen = |q: &Place, u: f64| {
            let x = q.x - r.camera_at(u);
            x > -rx * q.s && x < width + rx * q.s
        };
        for i in 0..=50 {
            let u = course(f64::from(i) / 50.0);
            let [x, y] = point_on(&r.curve, u);
            let screen = x - r.camera_at(u);
            assert!(screen > 120.0 && screen < width - 120.0, "{from}->{to}: {screen}");
            assert!(y > c.background.horizon + 200.0 && y < 1000.0, "{from}->{to}: {y}");
            assert!(!on_isle(&r.start, x, y, [rx, ry, high]) && !on_isle(&r.goal, x, y, [rx, ry, high]));
        }
        assert_eq!(
            [
                seen(&r.start, 0.0),
                seen(&r.goal, 0.0),
                seen(&r.start, 1.0),
                seen(&r.goal, 1.0)
            ],
            [true, false, false, true]
        );
        assert!(!seen(&r.start, 0.5) && !seen(&r.goal, 0.5));
    }
}

/// Namensfeld unter dem Zeiger, also in voller Größe: [x0, y0, x1, y1].
fn name_box(c: &SeaChart, p: &Place) -> [f64; 4] {
    let n = c.name;
    let y = p.y + (worst(c)[1] + n.below) * p.s + n.gap;
    let (b, h) = (n.max_width * n.pointed / 2.0, 17.0 * n.pointed);
    [p.x - b, y - h, p.x + b, y + h]
}

fn box_hits(p: &Place, [x0, y0, x1, y1]: [f64; 4], r: [f64; 3]) -> bool {
    (0..=14).any(|i| {
        let x = x0 + (x1 - x0) * f64::from(i) / 14.0;
        (0..=3).any(|j| on_isle(p, x, y0 + (y1 - y0) * f64::from(j) / 3.0, r))
    })
}

fn shore_hits(p: &Place, q: &Place, r: [f64; 3]) -> bool {
    (0..48).any(|i| {
        let w = f64::from(i) / 48.0 * std::f64::consts::TAU;
        on_isle(p, q.x + w.cos() * r[0] * q.s, q.y + w.sin() * r[1] * q.s, r)
    })
}

fn crosses(a: [f64; 4], b: [f64; 4]) -> bool {
    a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
}

/// B-1382/AC-01: Keine zwei Inseln überdecken sich, Namen bleiben frei.
#[test]
fn bis_200_inseln_ueberdeckt_sich_nichts() {
    let c = chart();
    let r = worst(&c);
    let (notice, footer) = (&c.formats.wide.notice, &c.formats.wide.footer);
    for counts in worlds() {
        let p = placed(&c, &counts);
        assert_eq!(p.len(), counts.iter().sum::<usize>());
        for (i, a) in p.iter().enumerate() {
            let field = name_box(&c, a);
            assert!(a.y - r[2] * a.s >= notice.at[1] + 22.0, "{i} zu hoch");
            assert!(field[3] <= footer.at[1] - 20.0, "{i} zu tief");
            if i > 0 && a.stage > p[i - 1].stage {
                assert!(a.column > p[i - 1].column, "{i}: Etappen von links nach rechts");
            }
            for (j, b) in p.iter().enumerate() {
                let far = a.column.abs_diff(b.column);
                if i == j || far > 3 {
                    continue;
                }
                assert!(!box_hits(b, field, r), "Name {i} auf Insel {j}");
                assert!(!crosses(field, name_box(&c, b)), "Name {i} auf Name {j}");
                assert!(!shore_hits(b, a, r), "Insel {i} auf Insel {j}");
                assert!(far != 1 || (a.y - b.y).abs() >= 40.0, "{i} und {j} gleich hoch");
            }
        }
    }
}

#[test]
fn wege_verbinden_jede_insel_und_meiden_fremde_ufer() {
    let c = chart();
    let [rx, ry, _] = worst(&c);
    let mut w = Vec::new();
    for counts in worlds() {
        let p = placed(&c, &counts);
        links(&p, &mut w);
        let mut seen = vec![false; p.len()];
        for &(a, b) in &w {
            (seen[a], seen[b]) = (true, true);
            let curve = link_curve(&c.route, &p[a], &p[b]);
            for t in 0..=20 {
                let [x, y] = point_on(&curve, f64::from(t) / 20.0);
                for (j, q) in p.iter().enumerate() {
                    if j == a || j == b || q.column.abs_diff(p[a].column) >= 3 {
                        continue;
                    }
                    let (u, v) = ((x - q.x) / (rx * q.s), (y - q.y) / (ry * q.s));
                    assert!(u * u + v * v >= 1.0, "{a}-{b} über {j}");
                }
            }
        }
        assert!(p.len() < 2 || seen.iter().all(|s| *s), "{counts:?}");
    }
}

/// B-1382/AC-01 und AC-03: Jede Insel ist allein und in der Bildhälfte ganz ins Bild zu holen; an den Enden hält die Karte,
/// passt alles ins Bild, steht sie mittig und still.
#[test]
fn die_kamera_zeigt_jede_insel_ganz_und_haelt_an_den_enden() {
    let c = chart();
    let rx = worst(&c)[0];
    for counts in worlds() {
        let p = placed(&c, &counts);
        let edges @ [left, right] = bounds(&c.layout, &p);
        for width in widths(&c) {
            for q in &p {
                let x = q.x - camera_target(edges, width, q.x);
                assert!(x - rx * q.s > 0.0 && x + rx * q.s < width, "{counts:?}: {x} in {width}");
            }
            if right - left <= width {
                for q in &p {
                    near(&[camera_target(edges, width, q.x)], &[(left + right - width) / 2.0]);
                }
            } else {
                near(
                    &[camera_target(edges, width, left), camera_target(edges, width, right)],
                    &[left, right - width],
                );
            }
        }
    }
}
