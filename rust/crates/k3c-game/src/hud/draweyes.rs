//! Zeichnet die drei Augen des nahenden Angriffs (`depth.rs`): im Dunkel der oberen Ecke, das mittlere am größten.

use super::Hud;
use super::depth::EYES;
use super::drawlean::Pen;
use super::layout::{Rect, Size};
use super::leanart::{Lay, lay};

/// Fläche der drei Augen in Pixeln bei 1080 Zeilen, allein und bei zwei Ansichten.
const AREA: (f64, f64) = (176.0, 92.0);
const SPLIT: f64 = 0.78;
/// Mitte, Größe und Neigung je Auge; die Fläche ist 1 breit, gerechnet ab ihrer Mitte.
const SPOTS: [(f64, f64, f64, f64); EYES] = [
    (0.0, -0.05, 1.0, 0.0),
    (-0.31, 0.07, 0.76, 0.2),
    (0.31, 0.07, 0.76, -0.2),
];
/// Schein der Augen: Magenta gehört den Gegnern.
const SHINE: u32 = 0xff4f9e;
const DARK: f64 = 1.5;

/// Größe der Augen bei `cells` Ansichten.
pub(super) fn eyes_size(cells: usize, k: f64) -> Size {
    let s = if cells > 1 { SPLIT } else { 1.0 } * k;
    Size {
        w: AREA.0 * s,
        h: AREA.1 * s,
    }
}

impl Hud {
    pub(super) fn lean_eyes(&mut self, pen: &mut Pen, r: Rect) {
        let (eyes, lag) = (pen.lean.eyes, pen.lag);
        let (a, heat, swell) = (eyes.fade.alpha(), eyes.heat(lag), eyes.swell(lag));
        self.paint.shade(pen.dst, r, DARK * a);
        let Some(c) = self.lean_art.eye else { return };
        let (mid, unit) = ((r.x + r.w / 2.0, r.y + r.h / 2.0), r.w / AREA.0);
        for (i, (dx, dy, size, turn)) in SPOTS.into_iter().enumerate() {
            let lid = eyes.lid(i);
            if lid <= 0.0 {
                continue;
            }
            let grow = 1.0 + 0.16 * swell;
            let at = (mid.0 + dx * r.w * grow, mid.1 + dy * r.w * grow);
            let size = size * grow * unit;
            let shine = a * lid * (0.2 + 0.6 * heat);
            self.paint.glow(pen.dst, at, 46.0 * size, SHINE, shine);
            // Das letzte Bild ist das offene Auge
            #[allow(clippy::cast_possible_truncation)]
            let frame = (lid * (c.frames - 1) as f64).round() as i64;
            let alpha = a * (lid * 4.0).min(1.0) * (0.72 + 0.28 * heat);
            let pose = Lay {
                turn,
                ..Lay::at(at.0, at.1, size, alpha)
            };
            lay(pen.dst, &c, frame, pose);
        }
    }
}
