//! Liegeplatz des Schiffs auf der gemalten Seekarte (B-1382): In der Bildhälfte rücken Inseln und Namen zusammen, ein
//! fester Platz läge dort oft hinter der Nachbarinsel. Darum gilt der erste freie aus `ship.berths`.

use k3c_data::scenes_sea::SeaChart;

use super::seachart_camera::camera_target;
use super::seachart_layout::{Place, on_isle};
use super::seachart_model::ChartModel;
use super::seachart_view::{ChartView, DESIGN};

/// So viel vom Umriss der eigenen Insel zählt: Ihr flaches Wasser darf das Schiff berühren.
const SHORE: f64 = 0.8;
/// Rahmen am Bildrand in Punkten der Karte.
const FRAME: f64 = 28.0;
/// Halbe Höhe des Namensbands und der Fußzeile samt Luft bei Maßstab 1.
const BAND: f64 = 17.0;
const FOOTER: f64 = 35.0;
/// Weiter entfernte Spalten erreicht das Schiff nicht.
const NEAR: usize = 2;
/// Punkte, an denen das Schiff geprüft wird, je Seite.
const STEPS: (u32, u32) = (8, 6);

/// Links, oben, rechts, unten.
type Area = [f64; 4];

/// Ob das Schiff `a` die Insel am Platz `p` mit dem Umriss `r` berührt.
fn on_land(p: &Place, a: Area, r: [f64; 3]) -> bool {
    (0..=STEPS.0).any(|i| {
        let x = a[0] + (a[2] - a[0]) * f64::from(i) / f64::from(STEPS.0);
        (0..=STEPS.1).any(|j| {
            let y = a[1] + (a[3] - a[1]) * f64::from(j) / f64::from(STEPS.1);
            on_isle(p, x, y, r)
        })
    })
}

/// Wie viele Inseln, Namensbänder und Bildränder das Schiff `a` berührt, das an der Insel `at` liegt.
fn clashes(rule: &SeaChart, v: &ChartView, m: &ChartModel, at: usize, a: Area) -> usize {
    let own = &m.places[at];
    let cam = camera_target(m.bounds, v.width, own.x);
    let footer = v.top + (v.cell.h - (DESIGN.1 - rule.formats.wide.footer.at[1] + FOOTER) * v.text) / v.k;
    let across = a[0] < cam + FRAME || a[2] > cam + v.width - FRAME;
    let sides = usize::from(across) + usize::from(a[1] < v.top + FRAME || a[3] > footer);
    let n = rule.name;
    let zoom = n.pointed.max(n.normal) * v.text / v.k;
    let (w, h) = (n.max_width / 2.0 * zoom, BAND * zoom);
    let near = m.places.iter().zip(&m.isles).enumerate();
    let near = near.filter(|(_, (p, _))| p.column.abs_diff(own.column) <= NEAR);
    near.fold(sides, |sum, (i, (p, isle))| {
        let part = if i == at { SHORE } else { 1.0 };
        let name = p.y + (isle.radius[1] + n.below) * p.s;
        let under_name = a[0] < p.x + w && a[2] > p.x - w && a[1] < name + h && a[3] > name - h;
        sum + usize::from(on_land(p, a, isle.radius.map(|r| r * part))) + usize::from(under_name)
    })
}

/// Fußpunkt des Schiffs auf der Karte: der erste Liegeplatz, an dem es frei liegt, sonst der mit den wenigsten
/// Überdeckungen. `None` ohne Inseln.
pub fn berth(rule: &SeaChart, v: &ChartView, m: &ChartModel) -> Option<[f64; 2]> {
    let at = m.ship_at();
    let own = m.places.get(at)?;
    let [left, top, right, bottom] = rule.ship.size.map(|d| d * own.s);
    let spots = rule.ship.berths.iter();
    let spots = spots.map(|[dx, dy]| [own.x + dx * own.s, own.y + dy * own.s]);
    spots.min_by_key(|[x, y]| clashes(rule, v, m, at, [x - left, y - top, x + right, y + bottom]))
}

#[cfg(test)]
#[path = "seachart_berth_tests.rs"]
mod seachart_berth_tests;
