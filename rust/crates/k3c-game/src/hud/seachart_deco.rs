//! Schrift und Schilder der gemalten Seekarte (B-1382, NW8.3): Namen, Titel, Hinweis, Kompass und die
//! Zeichen am Rand, wenn dort noch Inseln liegen. Fußzeile: `seachart_footer.rs`.

use std::f64::consts::TAU;

use k3c_data::scenes_sea::Format;
use k3c_platform::Canvas;

use super::Hud;
use super::fonts::{Rgba, rgb};
use super::seachart_back::{Scene, prect};
use super::seachart_model::{ChartModel, Isle};
use super::seachart_view::{ChartView, DESIGN, Stamp};
use super::seekarte::SeaKind;
use super::texts::tr;
use crate::art::{Clip, Font};

pub(super) const CREAM: u32 = 0xf2_e6c8;
const GOLD: u32 = 0xff_d37a;
pub(super) const PLATE: [f32; 4] = [0.05, 0.09, 0.19, 0.92];
/// Rand und Kappe des Namensbands in Punkten des Blatts: 31 Schatten plus 24 Spitze je Seite.
const BAND_MARGIN: f64 = 31.0;
const BAND_CAP: f64 = 24.0;
/// Höhe des Bands (Fläche ohne Blatt).
const BAND_H: f64 = 34.0;

/// Äußerer und innerer Rand der Hinweisschilder neben der Fußzeile einer Bildhälfte, vom Rand der Zelle.
const FLANK: [f64; 2] = [112.0, 598.0];
/// Breite eines Hinweisschilds (Punkte bei Maßstab 1).
const NOTICE_W: f64 = 440.0;

/// Mitte (x, y), Breite und Schriftanteil des Schilds `i` für eine Zeile der Breite `text`. Im vollen Bild stehen die
/// Schilder unter dem Titel. In der Bildhälfte ist dort die obere Inselreihe, darum stehen sie links und rechts neben
/// der Fußzeile: So tief reicht keine Insel und kein Name (`layout`); zu lange Zeilen werden dort kleiner.
pub fn notice_place(v: &ChartView, f: &Format, i: usize, text: f64) -> ((f64, f64), f64, f64) {
    let px = f.notice.text * v.text;
    let wide = (text + px * 2.0).max(NOTICE_W * v.title);
    if v.squash >= 1.0 {
        let y = v.cell.y + f.notice.at[1] * v.title + i as f64 * px * 1.7;
        return ((v.cell.x + v.cell.w / 2.0, y), wide, 1.0);
    }
    let shrink = ((FLANK[1] - FLANK[0]) * v.u / wide).min(1.0);
    let off = (FLANK[0] + FLANK[1]) / 2.0 * v.u;
    let x = if i == 0 { off } else { v.cell.w - off };
    let y = v.cell.y + v.cell.h - (DESIGN.1 - f.footer.at[1]) * v.text;
    ((v.cell.x + x, y), wide * shrink, shrink)
}

/// Breite und Höhe von `text`, ohne Schrift eine Schätzung.
pub(super) fn size_of(f: Option<&Font>, text: &str, px: f64) -> (f64, f64) {
    f.map_or((text.len() as f64 * px * 0.5, px), |f| f.measure(text, px))
}

impl Hud {
    /// Text mittig um (x, y).
    pub(super) fn chart_text(
        &mut self,
        dst: &mut dyn Canvas,
        f: Option<&mut Font>,
        text: &str,
        (x, y): (f64, f64),
        px: f64,
        clr: Rgba,
    ) {
        let (w, h) = size_of(f.as_deref(), text, px);
        self.paint.text(dst, f, text, x - w / 2.0, y - h / 2.0, px, clr);
    }

    /// Namensband um (x, y) mit der Breite `content` (Punkte bei Maßstab 1).
    fn band(&self, dst: &mut dyn Canvas, s: &Scene, (x, y): (f64, f64), content: f64, scale: f64, alpha: f64) {
        let Some(c) = s.art.clip("seekarte/namensband", "ruhe") else {
            let (w, h) = (content * scale, BAND_H * scale);
            let mut clr = PLATE;
            #[allow(clippy::cast_possible_truncation)]
            {
                clr[3] *= alpha as f32;
            }
            dst.rect(prect(x - w / 2.0, y - h / 2.0, w, h), clr);
            return;
        };
        band_slices(dst, &c, (x, y), content, scale, alpha);
    }

    fn name_of(&mut self, dst: &mut dyn Canvas, s: &Scene, f: Option<&mut Font>, isle: &Isle, at: (f64, f64)) {
        let n = s.rule.name;
        let grow = if isle.pointed { n.pointed } else { n.normal };
        let scale = grow * s.view.text;
        let px = n.text * scale;
        let (w, _) = size_of(f.as_deref(), &isle.name, px);
        let content = (w / scale.max(1e-6) + 2.0 * (n.gap + BAND_CAP)).min(n.max_width);
        let alpha = if isle.kind == SeaKind::Locked {
            n.locked_alpha
        } else {
            1.0
        };
        self.band(dst, s, at, content, scale, alpha);
        let clr = rgb(if isle.pointed { GOLD } else { CREAM }, alpha);
        self.chart_text(dst, f, &isle.name, at, px, clr);
    }

    pub(super) fn chart_names(&mut self, dst: &mut dyn Canvas, s: &Scene, mut f: Option<&mut Font>, m: &ChartModel) {
        for &i in &m.order {
            let (isle, p) = (&m.isles[i], &m.places[i]);
            if !s.view.sees(s.cam, p.x, s.rule.name.max_width) {
                continue;
            }
            let at = s.view.at(s.cam, p.x, p.y + (isle.radius[1] + s.rule.name.below) * p.s);
            self.name_of(dst, s, f.as_deref_mut(), isle, at);
        }
    }

    /// Zeichen am linken und rechten Rand, solange dort noch Inseln liegen.
    pub(super) fn chart_more(&self, dst: &mut dyn Canvas, s: &Scene, bounds: [f64; 2]) {
        let (v, more) = (s.view, s.rule.more);
        let pulse = (s.t / more.pulse.seconds.max(0.1) * TAU).sin() * more.pulse.travel;
        let sides = [
            (
                "links",
                s.cam > bounds[0] + 1.0,
                v.cell.x + (more.at - pulse) * v.u,
                -1.0,
            ),
            (
                "rechts",
                s.cam + v.width < bounds[1] - 1.0,
                v.cell.x + v.cell.w - (more.at - pulse) * v.u,
                1.0,
            ),
        ];
        for (anim, on, x, side) in sides {
            if !on {
                continue;
            }
            let y = v.y(more.y);
            if let Some(c) = s.art.clip("seekarte/weiter", anim) {
                Stamp::new((x, y), v.title).alpha(more.alpha).draw(dst, &c);
            } else {
                #[allow(clippy::cast_possible_truncation)]
                {
                    let (x, y, r, side) = (x as f32, y as f32, (30.0 * v.title) as f32, side as f32);
                    dst.fill_path(
                        &[
                            [x + side * r * 0.6, y],
                            [x - side * r * 0.4, y - r],
                            [x - side * r * 0.4, y + r],
                        ],
                        [1.0, 0.85, 0.5, 0.85],
                    );
                }
            }
        }
    }

    /// Kompass oben rechts und Titelband mit „Wohin segeln wir?“.
    pub(super) fn chart_title(&mut self, dst: &mut dyn Canvas, s: &Scene, title: Option<&mut Font>) {
        let (v, f) = (s.view, &s.rule.formats.wide);
        if let Some(c) = s.art.clip("seekarte/kompassrose", "ruhe") {
            let x = v.cell.x + v.cell.w - (DESIGN.0 - f.compass.at[0]) * v.u;
            Stamp::new((x, v.cell.y + f.compass.at[1] * v.title), f.compass.scale * v.title).draw(dst, &c);
        }
        let (x, y) = (v.cell.x + v.cell.w / 2.0, v.cell.y + f.title.at[1].max(95.0) * v.title);
        if let Some(c) = s.art.clip("seekarte/titelband", &f.title.clip) {
            Stamp::new((x, y), v.title).draw(dst, &c);
        } else {
            let (w, h) = (520.0 * v.title, 74.0 * v.title);
            dst.rect(prect(x - w / 2.0, y - h / 2.0, w, h), PLATE);
        }
        let px = f.title.text * v.title;
        let lang = std::mem::take(&mut self.lang);
        self.chart_text(dst, title, tr(&lang, "sea.chart.title"), (x, y), px, rgb(GOLD, 1.0));
        self.lang = lang;
    }

    /// Bis zu drei Schilder, je Zeile eines (`notice_place`); lange Zeilen (Meldungen) strecken ihr Schild.
    pub(super) fn chart_notice(&mut self, dst: &mut dyn Canvas, s: &Scene, mut f: Option<&mut Font>, lines: [&str; 3]) {
        let (v, format) = (s.view, &s.rule.formats.wide);
        let px = format.notice.text * v.text;
        let rows = lines.iter().filter(|l| !l.is_empty()).enumerate();
        let plate = s.art.clip("seekarte/hinweis", "ruhe");
        for (i, line) in rows {
            let ((x, y), wide, shrink) = notice_place(&v, format, i, size_of(f.as_deref(), line, px).0);
            if let Some(c) = plate {
                let sx = wide / (NOTICE_W * v.title).max(1e-6);
                Stamp::new((x, y), v.title)
                    .stretched(v.title * sx, v.title)
                    .draw(dst, &c);
            } else {
                let h = 44.0 * v.title;
                dst.rect(prect(x - wide / 2.0, y - h / 2.0, wide, h), PLATE);
            }
            self.chart_text(dst, f.as_deref_mut(), line, (x, y), px * shrink, rgb(CREAM, 1.0));
        }
    }
}

/// Das Band in drei Teilen: Die Kappen behalten ihre Form, die Mitte streckt sich.
#[allow(clippy::cast_possible_truncation)]
fn band_slices(dst: &mut dyn Canvas, c: &Clip, (x, y): (f64, f64), content: f64, scale: f64, alpha: f64) {
    let d = f64::from(c.density).max(1e-6);
    let cap = BAND_MARGIN + BAND_CAP;
    let cap_px = (cap * d) as f32;
    let total = content + 2.0 * BAND_MARGIN;
    let left = x - total / 2.0 * scale;
    let top = y - f64::from(c.foot.1) / d * scale;
    let h = f64::from(c.h) / d * scale;
    let src = c.src(0);
    let parts = [
        (0.0, cap_px, left, cap * scale),
        (
            cap_px,
            src.w - 2.0 * cap_px,
            left + cap * scale,
            (total - 2.0 * cap) * scale,
        ),
        (src.w - cap_px, cap_px, left + (total - cap) * scale, cap * scale),
    ];
    for (from, wide, to_x, to_w) in parts {
        let part = k3c_platform::Rect::new(src.x + from, src.y, wide, src.h);
        dst.sprite(
            c.tex,
            part,
            prect(to_x, top, to_w.max(0.0), h),
            [1.0, 1.0, 1.0, alpha as f32],
        );
    }
}
