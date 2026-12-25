//! Überfahrt auf der gemalten Seekarte (B-1382, NW8.3): nur Start und Ziel mit offenem Meer dazwischen, das Schiff auf
//! dem langen Bogen mit Kielwasser, die Kamera fährt mit. Ohne Titel, Namen und Fußzeile.

use std::f64::consts::{FRAC_PI_4, TAU};

use k3c_data::scenes_sea::SeaChart;
use k3c_platform::Canvas;

use super::Hud;
use super::layout::Rect;
use super::paint::Z_CONTENT;
use super::seachart_back::{Scene, prect};
use super::seachart_isles::Way;
use super::seachart_layout::{Crossing, course, crossing, point_on};
use super::seachart_view::{ChartView, Sheets, Stamp};
use super::voyage::{SeaSpot, VoyageView};
use crate::view::voyage::Voyage;

/// Platz der Insel am Platz `s` in der Reisereihenfolge.
fn flat(y: &VoyageView, s: SeaSpot) -> usize {
    y.sea.rows.iter().take(s.col).map(|r| r.nodes.len()).sum::<usize>() + s.lane
}

/// Fahrtrichtung zum Zeitanteil `u`: acht Richtungen gegen den Uhrzeigersinn ab Osten.
pub fn heading(c: &Crossing, u: f64) -> usize {
    let (a, b) = (
        point_on(&c.curve, (u - 0.01).max(0.0)),
        point_on(&c.curve, (u + 0.01).min(1.0)),
    );
    let w = (a[1] - b[1]).atan2(b[0] - a[0]);
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let i = (w / FRAC_PI_4).round().rem_euclid(8.0) as usize;
    i % 8
}

/// Deckung der Abblende, aus der die Fahrt in `fade` Sekunden aufgeht.
pub fn veil_alpha(elapsed: f64, fade: f64) -> f64 {
    if fade <= 0.0 {
        return 0.0;
    }
    (1.0 - elapsed / fade).clamp(0.0, 1.0)
}

/// Ein Gischtfleck des Paars `i` auf der Seite `side` (±1): Lage in der Karte, Alter 0 … 1.
pub fn wake_spot(rule: &SeaChart, c: &Crossing, t: f64, dur: f64, i: usize, side: f64) -> Option<([f64; 2], f64)> {
    let w = rule.wake;
    let age = i as f64 / w.count.max(1) as f64;
    let then = t - age * w.life;
    if then < 0.0 || then > dur || dur <= 0.0 {
        return None;
    }
    let u = course(then / dur);
    let p = point_on(&c.curve, u);
    let (a, b) = (
        point_on(&c.curve, (u - 0.01).max(0.0)),
        point_on(&c.curve, (u + 0.01).min(1.0)),
    );
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let len = dx.hypot(dy).max(1e-6);
    let off = side * w.spread * (0.25 + age);
    Some(([p[0] - dy / len * off, p[1] + dx / len * off], age))
}

impl Scene<'_> {
    fn wake(&self, dst: &mut dyn Canvas, c: &Crossing, t: f64, dur: f64) {
        const SPOTS: [&str; 3] = ["fleck-1", "fleck-2", "fleck-3"];
        let w = self.rule.wake;
        for (i, side) in (0..w.count).rev().flat_map(|i| [(i, -1.0), (i, 1.0)]) {
            let Some((p, age)) = wake_spot(self.rule, c, t, dur, i, side) else {
                continue;
            };
            let at = self.view.at(self.cam, p[0], p[1]);
            let size = w.scale * self.view.k;
            let alpha = w.alpha * (1.0 - age);
            if let Some(clip) = self.art.clip("seekarte/gischt", SPOTS[i % 3]) {
                let mut s = Stamp::new(at, size).alpha(alpha);
                #[allow(clippy::cast_possible_truncation)]
                {
                    s.frame = (age * (clip.frames - 1).max(0) as f64) as i64;
                }
                s.draw(dst, &clip);
            } else {
                #[allow(clippy::cast_possible_truncation)]
                dst.fill_circle(
                    at.0 as f32,
                    at.1 as f32,
                    (7.0 * size) as f32,
                    [0.9, 0.95, 1.0, alpha as f32],
                );
            }
        }
    }
}

impl Hud {
    /// Zeichnet die Fahrt `v` über das ganze Bild; `false`, wenn Start oder Ziel nicht auf der Karte stehen.
    pub(super) fn draw_chart_voyage(&mut self, dst: &mut dyn Canvas, y: &VoyageView, v: &Voyage) -> bool {
        let Ok(rule) = k3c_data::scenes_sea::sea_chart() else {
            return false;
        };
        self.chart_request(dst, false);
        let (w, h) = dst.size();
        let view = ChartView::of(rule, Rect::new(0.0, 0.0, f64::from(w), f64::from(h)));
        let lib = self.lib.clone();
        let guard = lib.as_ref().map(|l| l.borrow());
        let t = self.chart.sea_time(v.elapsed);
        let seat = &mut self.chart.voyage;
        seat.model.sync(rule, &y.sea, &self.chart.world, view.squash);
        let m = &seat.model;
        let (from, to) = (flat(y, y.from), flat(y, y.to));
        let Some(c) = crossing(&rule.voyage, &m.places, from, to, view.width) else {
            return false;
        };
        let u = course(if v.duration > 0.0 { v.elapsed / v.duration } else { 1.0 });
        let s = Scene {
            rule,
            view,
            art: Sheets(guard.as_ref().map(|l| &l.stills.chart)),
            cam: c.camera_at(u),
            // die Wellen laufen von der Zeit der Hafenkarte weiter
            t,
        };
        dst.layer(Z_CONTENT);
        s.back(dst);
        s.dots(dst, &c.curve, Way::Open, u);
        for (i, place) in [(from, c.start), (to, c.goal)] {
            let isle = &m.isles[i];
            if i == to {
                s.ring(dst, isle, &place);
            }
            s.land(dst, isle, &place);
            // das Ziel ist gewählt, die verlassene Insel trägt ihr Banner
            s.marks(dst, isle, &place);
        }
        s.wake(dst, &c, v.elapsed, v.duration);
        let p = point_on(&c.curve, u);
        let size = c.start.s + (c.goal.s - c.start.s) * u;
        let dir = rule.ship.directions.get(heading(&c, u)).map_or("ost", String::as_str);
        let bob = (v.elapsed * TAU * 0.5).sin();
        s.ship(dst, (p[0], p[1] + bob), size, dir);
        s.clouds(dst, false);
        s.frame(dst);
        let veil = veil_alpha(v.elapsed, rule.voyage.fade);
        if veil > 0.0 {
            #[allow(clippy::cast_possible_truncation)]
            dst.rect(
                prect(0.0, 0.0, f64::from(w), f64::from(h)),
                [0.02, 0.05, 0.1, veil as f32],
            );
        }
        dst.layer(0);
        true
    }
}
