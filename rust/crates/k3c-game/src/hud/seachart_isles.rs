//! Wege, Inseln mit ihren Zeichen und das Schiff der gemalten Seekarte (B-1382, NW8.3). Gezeichnet wird nur, was im
//! Bild liegt. Ohne Blätter stehen Flächen in den Farben der Zustände.

use std::f64::consts::TAU;

use k3c_platform::Canvas;

use super::seachart_back::Scene;
use super::seachart_berth::berth;
use super::seachart_layout::{Curve, Place, link_curve, point_on};
use super::seachart_model::{ChartModel, Isle};
use super::seachart_view::{Stamp, frame_of};
use super::seekarte::SeaKind;
use crate::art::Clip;

/// Schritte, in die ein Weg zum Abmessen zerlegt wird.
const SEGMENTS: u32 = 48;
/// Schaukeln des Schiffs je Sekunde.
const BOB_HZ: f64 = 0.7;

const PLAIN_DONE: [f32; 4] = [0.22, 0.45, 0.26, 1.0];
const PLAIN_TARGET: [f32; 4] = [0.42, 0.55, 0.32, 1.0];
const PLAIN_LOCKED: [f32; 4] = [0.30, 0.33, 0.38, 1.0];
const PLAIN_RING: [f32; 4] = [1.0, 0.82, 0.45, 1.0];
const PLAIN_SHIP: [f32; 4] = [0.92, 0.90, 0.82, 1.0];
const PLAIN_DOT: [f32; 4] = [1.0, 0.93, 0.66, 1.0];

/// Ellipse als Vieleck.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
fn oval(at: (f64, f64), rx: f64, ry: f64) -> [[f32; 2]; 24] {
    std::array::from_fn(|i| {
        let a = i as f64 / 24.0 * TAU;
        [(at.0 + a.cos() * rx) as f32, (at.1 + a.sin() * ry) as f32]
    })
}

/// Zustand des Wegs zwischen zwei Inseln.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Way {
    Sailed,
    Open,
    Locked,
}

pub fn way_of(a: &Isle, b: &Isle) -> Way {
    let done = |i: &Isle| i.kind == SeaKind::Done;
    match (done(a), done(b)) {
        (true, true) => Way::Sailed,
        (true, false) if b.kind == SeaKind::Target => Way::Open,
        (false, true) if a.kind == SeaKind::Target => Way::Open,
        _ => Way::Locked,
    }
}

impl Scene<'_> {
    /// Perlen entlang `curve` ab dem Anteil `from`.
    pub fn dots(&self, dst: &mut dyn Canvas, curve: &Curve, way: Way, from: f64) {
        let look = &self.rule.route_look;
        let dots = match way {
            Way::Sailed => &look.sailed,
            Way::Open => &look.open,
            Way::Locked => &look.locked,
        };
        let clip = self.art.clip("seekarte/perle", &dots.clip);
        let (mut walked, mut next) = (0.0, look.spacing * 0.5);
        let mut last = point_on(curve, 0.0);
        for i in 1..=SEGMENTS {
            let t = f64::from(i) / f64::from(SEGMENTS);
            let p = point_on(curve, t);
            let step = (p[0] - last[0]).hypot(p[1] - last[1]);
            while step > 0.0 && next <= walked + step && look.spacing > 1.0 {
                let f = (next - walked) / step;
                let q = [last[0] + (p[0] - last[0]) * f, last[1] + (p[1] - last[1]) * f];
                if t > from && self.view.sees(self.cam, q[0], 30.0) {
                    self.dot(dst, clip.as_ref(), q, next, (dots.scale, dots.alpha, way == Way::Open));
                }
                next += look.spacing;
            }
            walked += step;
            last = p;
        }
    }

    fn dot(
        &self,
        dst: &mut dyn Canvas,
        clip: Option<&Clip>,
        q: [f64; 2],
        s: f64,
        (scale, alpha, pulses): (f64, f64, bool),
    ) {
        let (look, v) = (&self.rule.route_look, self.view);
        let horizon = self.rule.background.horizon;
        let deep = ((q[1] - horizon) / (1080.0 - horizon)).clamp(0.0, 1.0);
        let depth = look.depth[0] + (look.depth[1] - look.depth[0]) * deep;
        let p = look.pulse;
        let mut boost = 0.0;
        if pulses && p.length > 0.0 {
            let wave = (s - self.t * p.speed).rem_euclid(p.length * 3.0);
            boost = p.boost * (1.0 - (wave - p.length / 2.0).abs() / (p.length / 2.0)).max(0.0);
        }
        let at = v.at(self.cam, q[0], q[1]);
        let size = scale * depth * (1.0 + boost) * v.k;
        match clip {
            Some(c) => Stamp::new(at, size).alpha((alpha + boost).min(1.0)).draw(dst, c),
            None => {
                let mut clr = PLAIN_DOT;
                #[allow(clippy::cast_possible_truncation)]
                {
                    clr[3] = alpha as f32;
                    dst.fill_circle(at.0 as f32, at.1 as f32, (5.0 * size) as f32, clr);
                }
            }
        }
    }

    pub fn routes(&self, dst: &mut dyn Canvas, m: &ChartModel) {
        for &(a, b) in &m.links {
            let (pa, pb) = (&m.places[a], &m.places[b]);
            let (left, right) = (pa.x.min(pb.x), pa.x.max(pb.x));
            if right < self.cam || left > self.cam + self.view.width {
                continue;
            }
            let curve = link_curve(&self.rule.route, pa, pb);
            self.dots(dst, &curve, way_of(&m.isles[a], &m.isles[b]), 0.0);
        }
    }

    pub(super) fn ring(&self, dst: &mut dyn Canvas, isle: &Isle, p: &Place) {
        let r = self.rule.marks.ring;
        let alpha = if isle.pointed {
            r.pointer
        } else if isle.chosen {
            r.chosen
        } else {
            return;
        };
        let at = self.view.at(self.cam, p.x + r.offset[0] * p.s, p.y + r.offset[1] * p.s);
        let (rx, ry) = ((isle.radius[0] + r.grow) * p.s, (isle.radius[1] + r.grow) * p.s);
        let k = self.view.k;
        if let Some(c) = self.art.clip("seekarte/leuchtring", "ruhe") {
            let mut s = Stamp::new(at, k).alpha(alpha);
            s = s.stretched(rx / r.radius[0] * k, ry / r.radius[1] * k);
            s.frame = frame_of(&c, self.t, 0);
            s.draw(dst, &c);
        } else {
            let pts = oval(at, rx * k, ry * k);
            #[allow(clippy::cast_possible_truncation)]
            for (i, a) in pts.iter().enumerate() {
                let b = pts[(i + 1) % pts.len()];
                let mut clr = PLAIN_RING;
                clr[3] = alpha as f32;
                dst.stroke_line(a[0], a[1], b[0], b[1], (4.0 * k) as f32, clr);
            }
        }
    }

    /// Die Insel selbst; gesperrte dunkler und im Nebel.
    pub fn land(&self, dst: &mut dyn Canvas, isle: &Isle, p: &Place) {
        let locked = isle.kind == SeaKind::Locked;
        let at = self.view.at(self.cam, p.x, p.y);
        let k = self.view.k;
        if let Some(c) = self.art.clip(&isle.sheet, "ruhe") {
            let mut s = Stamp::new(at, p.s * k);
            if locked {
                let t = self.rule.marks.locked_tint;
                #[allow(clippy::cast_possible_truncation)]
                {
                    s.tint = [t[0] as f32, t[1] as f32, t[2] as f32, 1.0];
                }
            }
            s.draw(dst, &c);
        } else {
            let clr = match isle.kind {
                SeaKind::Done => PLAIN_DONE,
                SeaKind::Target => PLAIN_TARGET,
                SeaKind::Locked => PLAIN_LOCKED,
            };
            let (rx, ry) = (isle.radius[0] * p.s * k, isle.radius[1] * p.s * k);
            dst.fill_path(&oval(at, rx, ry), clr);
        }
        if locked {
            self.fog(dst, p);
        }
    }

    fn fog(&self, dst: &mut dyn Canvas, p: &Place) {
        for (i, f) in self.rule.marks.fog.iter().enumerate() {
            let Some(c) = self.art.clip("seekarte/nebel", &f.clip) else {
                continue;
            };
            #[allow(clippy::cast_precision_loss)]
            let drift = (self.t * 0.35 + i as f64 * 2.1 + p.x * 0.01).sin() * f.drift;
            let at = self
                .view
                .at(self.cam, p.x + (f.offset[0] + drift) * p.s, p.y + f.offset[1] * p.s);
            Stamp::new(at, f.scale * p.s * self.view.k).alpha(f.alpha).draw(dst, &c);
        }
    }

    /// Banner (abgeschlossen) und Siegel (gewählt).
    pub fn marks(&self, dst: &mut dyn Canvas, isle: &Isle, p: &Place) {
        let m = &self.rule.marks;
        let [rx, ry, _] = isle.radius;
        let badges = [
            (isle.kind == SeaKind::Done, "seekarte/banner", m.banner),
            (isle.chosen, "seekarte/siegel", m.seal),
        ];
        for (on, id, badge) in badges {
            if !on {
                continue;
            }
            let at = self
                .view
                .at(self.cam, p.x + badge.at[0] * rx * p.s, p.y + badge.at[1] * ry * p.s);
            let size = badge.scale * p.s * self.view.k;
            if let Some(c) = self.art.clip(id, "ruhe") {
                let mut s = Stamp::new(at, size);
                s.frame = frame_of(&c, self.t, 0);
                s.draw(dst, &c);
            } else {
                #[allow(clippy::cast_possible_truncation)]
                dst.fill_circle(at.0 as f32, at.1 as f32, (26.0 * size) as f32, PLAIN_RING);
            }
        }
    }

    /// Das Schiff mit dem Fußpunkt (x, y) der Karte in Fahrtrichtung `dir`.
    pub fn ship(&self, dst: &mut dyn Canvas, (x, y): (f64, f64), s: f64, dir: &str) {
        let ship = &self.rule.ship;
        let bob = (self.t * BOB_HZ * TAU).sin() * ship.bob * s;
        let at = self.view.at(self.cam, x, y + bob);
        let size = ship.scale * s * self.view.k;
        if let Some(c) = self.art.clip("seekarte/schiff", dir) {
            let mut st = Stamp::new(at, size);
            st.frame = frame_of(&c, self.t, 0);
            st.draw(dst, &c);
        } else {
            #[allow(clippy::cast_possible_truncation)]
            {
                let (x, y, r) = (at.0 as f32, at.1 as f32, (60.0 * size) as f32);
                dst.fill_path(
                    &[
                        [x - r, y],
                        [x + r, y],
                        [x + r * 0.6, y + r * 0.35],
                        [x - r * 0.6, y + r * 0.35],
                    ],
                    PLAIN_SHIP,
                );
                dst.fill_path(&[[x, y - r], [x + r * 0.6, y - r * 0.1], [x, y - r * 0.1]], PLAIN_SHIP);
            }
        }
    }

    /// Alle sichtbaren Inseln von hinten nach vorn, davor das Schiff an der aktuellen. `trophy`: Andenken über der
    /// abgeschlossenen Insel unter dem Zeiger.
    pub fn isles(&self, dst: &mut dyn Canvas, m: &ChartModel, trophy: Option<Clip>) {
        for &i in &m.order {
            let (isle, p) = (&m.isles[i], &m.places[i]);
            if !self.view.sees(self.cam, p.x, self.rule.layout.reach * 2.0) {
                continue;
            }
            self.ring(dst, isle, p);
            self.land(dst, isle, p);
            self.marks(dst, isle, p);
            if let Some(c) = trophy.filter(|_| isle.pointed && isle.kind == SeaKind::Done) {
                let top = self.view.at(self.cam, p.x, p.y - isle.radius[2] * p.s * 0.55);
                #[allow(clippy::cast_possible_truncation)]
                crate::art::stamp_on(dst, &c, (top.0 as f32, top.1 as f32), (120.0 * self.view.k) as f32, 1.0);
            }
        }
        let own = m.places.get(m.ship_at());
        let own = own.filter(|p| self.view.sees(self.cam, p.x, self.rule.layout.reach * 2.0));
        if let (Some(p), Some([x, y])) = (own, berth(self.rule, &self.view, m)) {
            self.ship(dst, (x, y), p.s, "ost");
        }
    }
}
