//! Hintergrund der gemalten Seekarte (B-1382, NW8.3): Himmel, Küste, Meer, Glanz, Abendlicht, Sonnenbahn, Wolken samt
//! Schatten und der Rahmen. Ohne Blätter bleiben Himmel und Meer als Flächen.

use k3c_data::scenes_sea::{Cloud, Format, SeaChart, Strip};
use k3c_platform::{Canvas, Rect as PRect};

use super::seachart_view::{ChartView, DESIGN, Sheets, Stamp, frame_of};

const CLR_SKY: [f32; 4] = [0.45, 0.36, 0.45, 1.0];
const CLR_SEA: [f32; 4] = [0.07, 0.24, 0.34, 1.0];

/// Was Hintergrund und Inseln eines Bilds brauchen.
#[derive(Clone, Copy)]
pub struct Scene<'a> {
    pub rule: &'a SeaChart,
    pub view: ChartView,
    pub art: Sheets<'a>,
    pub cam: f64,
    /// Zeit der Animationen in Sekunden
    pub t: f64,
}

#[allow(clippy::cast_possible_truncation)]
pub(super) fn prect(x: f64, y: f64, w: f64, h: f64) -> PRect {
    PRect::new(x as f32, y as f32, w as f32, h as f32)
}

/// So weit links vom Bild beginnt eine Wolke; dazu die größte halbe Wolkenbreite samt Reserve.
const CLOUD_LEAD: f64 = 420.0;
const CLOUD_ROOM: f64 = CLOUD_LEAD + 140.0;

/// Linker Ort der Wolke zur Zeit `t` bei Kamera `cam`. Der Umlauf ist mindestens so lang, dass sie bei der sichtbaren
/// Breite `width` nur außerhalb des Bilds die Seite wechselt.
pub(super) fn cloud_x(c: &Cloud, t: f64, cam: f64, width: f64) -> f64 {
    let period = c.period.max(width + CLOUD_ROOM);
    (c.phase * c.period + t * c.speed - cam * c.scroll).rem_euclid(period) - CLOUD_LEAD
}

impl Scene<'_> {
    fn format(&self) -> &Format {
        &self.rule.formats.wide
    }

    /// Bildschirmfest, über die Breite gestreckt.
    fn fixed(&self, dst: &mut dyn Canvas, id: &str, anim: &str, at: (f64, f64), s: Stamp) {
        let v = self.view;
        let Some(c) = self.art.clip(id, anim) else { return };
        let sx = v.cell.w / DESIGN.0;
        let mut s = s.stretched(sx, v.k);
        s.at = (v.cell.x + at.0 * sx, v.y(at.1));
        s.frame = frame_of(&c, self.t, 0);
        s.draw(dst, &c);
    }

    /// Eine waagerecht nahtlose Schicht mit dem Fußpunkt auf der Höhe `y`.
    fn strip(&self, dst: &mut dyn Canvas, strip: &Strip, y: f64) {
        let v = self.view;
        let Some(c) = self.art.clip(piece_id(&strip.piece), "ruhe") else {
            return;
        };
        if strip.width <= 0.0 {
            return;
        }
        let mut x = -(self.cam * strip.scroll).rem_euclid(strip.width);
        while x < v.width {
            Stamp::new((v.cell.x + x * v.k, v.y(y)), v.k).draw(dst, &c);
            x += strip.width;
        }
    }

    fn glint(&self, dst: &mut dyn Canvas) {
        let (v, g) = (self.view, &self.rule.background.glint);
        let Some(c) = self.art.clip("seekarte/wellenglanz", "ruhe") else {
            return;
        };
        for (n, band) in g.bands.iter().enumerate() {
            let (tw, th) = (g.tile[0] * band.scale, g.tile[1] * band.scale);
            if tw <= 1.0 || th <= 1.0 {
                continue;
            }
            let area = prect(v.cell.x, v.y(band.y[0]), v.cell.w, (band.y[1] - band.y[0]) * v.k);
            let mut y = band.y[0];
            while y < band.y[1] {
                let mut x = -(self.cam * g.scroll).rem_euclid(tw);
                while x < v.width {
                    let mut s = Stamp::new((v.cell.x + x * v.k, v.y(y)), band.scale * v.k).alpha(band.alpha);
                    s.frame = frame_of(&c, self.t, i64::try_from(n).unwrap_or(0) * 3);
                    s.draw_in(dst, &c, area);
                    x += tw;
                }
                y += th;
            }
        }
    }

    /// Himmel, Küste, Meer, Glanz, Licht, Sonnenbahn und die Schatten der Wolken.
    pub fn back(&self, dst: &mut dyn Canvas) {
        let (v, b) = (self.view, &self.rule.background);
        dst.rect(prect(v.cell.x, v.cell.y, v.cell.w, v.cell.h), CLR_SEA);
        let sky_h = (v.y(b.horizon) - v.cell.y).max(0.0);
        dst.rect(prect(v.cell.x, v.cell.y, v.cell.w, sky_h), CLR_SKY);
        let f = self.format();
        self.fixed(dst, "seekarte/himmel", &f.sky, (0.0, 0.0), Stamp::new((0.0, 0.0), 1.0));
        self.strip(dst, &b.coast, b.horizon);
        self.strip(dst, &b.sea, b.horizon);
        self.glint(dst);
        self.fixed(
            dst,
            "seekarte/abendlicht",
            &f.light,
            (0.0, b.horizon),
            Stamp::new((0.0, 0.0), 1.0),
        );
        if let Some(c) = self.art.clip("seekarte/sonnenbahn", "ruhe") {
            let x = v.cell.x + f.sun[0] * v.cell.w / DESIGN.0;
            // das Glitzern liegt nur auf dem Wasser
            let mut s = Stamp::new((x, v.y(b.horizon)), v.k).alpha(b.sun_track.alpha);
            #[allow(clippy::cast_possible_truncation)]
            {
                s.frame = (self.t * b.sun_track.fps).floor() as i64;
            }
            s.draw(dst, &c);
        }
        self.clouds(dst, true);
    }

    /// Die Wolken bzw. ihre Schatten.
    pub fn clouds(&self, dst: &mut dyn Canvas, shadows: bool) {
        let (v, b) = (self.view, &self.rule.background);
        let sh = b.cloud_shadow;
        let (id, off, alpha) = if shadows {
            ("seekarte/wolkenschatten", sh.offset, sh.alpha)
        } else {
            ("seekarte/wolken", [0.0, 0.0], 1.0)
        };
        for c in &b.clouds {
            let Some(clip) = self.art.clip(id, &c.clip) else {
                continue;
            };
            let x = cloud_x(c, self.t, self.cam, v.width) + off[0];
            let at = (v.cell.x + x * v.k, v.y(c.y + off[1]));
            Stamp::new(at, c.scale * v.k).alpha(alpha).draw(dst, &clip);
        }
    }

    /// Leisten und Ecken am Rand der Zelle.
    pub fn frame(&self, dst: &mut dyn Canvas) {
        let (v, f) = (self.view, &self.rule.frame);
        let (s, cell) = (v.title, v.cell);
        let (inner_w, inner_h) = (cell.w - 2.0 * f.corner * s, cell.h - 2.0 * f.corner * s);
        let (right, bottom) = (cell.x + cell.w, cell.y + cell.h);
        let edge = f.corner * s;
        let strips = [
            (&f.wide[0], (cell.x + edge, cell.y), true),
            (&f.wide[1], (cell.x + edge, bottom), true),
            (&f.wide[2], (cell.x, cell.y + edge), false),
            (&f.wide[3], (right, cell.y + edge), false),
        ];
        for (anim, at, across) in strips {
            let Some(c) = self.art.clip("seekarte/leiste", anim) else {
                continue;
            };
            // 4 Punkte Rand je Seite des Blatts
            let full = if across { c.w } else { c.h } / c.density.max(1e-3);
            let room = if across { inner_w } else { inner_h }.max(0.0);
            let long = room / (f64::from(full) - 8.0).max(1.0);
            let (sx, sy) = if across { (long, s) } else { (s, long) };
            Stamp::new(at, s).stretched(sx, sy).draw(dst, &c);
        }
        let corners = [(cell.x, cell.y), (right, cell.y), (cell.x, bottom), (right, bottom)];
        for (anim, at) in f.corners.iter().zip(corners) {
            if let Some(c) = self.art.clip("seekarte/rahmen", anim) {
                Stamp::new(at, s).draw(dst, &c);
            }
        }
    }
}

/// Die Stücke der Schichten; der Name in der Anordnung steht ohne Ordner.
fn piece_id(name: &str) -> &'static str {
    match name {
        "kueste" => "seekarte/kueste",
        _ => "seekarte/meer",
    }
}
