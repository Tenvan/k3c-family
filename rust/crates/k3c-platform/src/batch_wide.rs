//! Seitenverhältnis des Fensters: Gezeichnet wird 1080 hoch und so breit, wie das Fenster im Verhältnis ist; bei 16:9 sind
//! das 1920. Rechtecke, Dreiecke, Fluss und Spiegel rechnen ihre Shader fest mit 1920 um. Darum bringt [`Frame::finish`]
//! das geordnete Bild hier, an genau einer Stelle, auf diese Breite. Die gemalte Szene bekommt ihre Breite mit
//! ([`SceneCall::width`]) und bleibt, wie sie ist.

use super::{Frame, SceneCall};
use crate::{LOGICAL, Rect};

/// Schmaler oder breiter wird die Fläche nicht; darüber hinaus streckt sich das Bild.
const NARROW: f32 = 1200.0;
const WIDE: f32 = 3840.0;
/// So nah an 16:9 gilt 16:9 (1366x768, 1360x768).
const NEAR: f32 = 8.0;

/// Logische Breite eines Fensters der Größe `w` × `h` Pixel.
fn width_of(w: u32, h: u32) -> f32 {
    let wide = (LOGICAL.1 * w.max(1) as f32 / h.max(1) as f32).round();
    if (wide - LOGICAL.0).abs() <= NEAR {
        LOGICAL.0
    } else {
        wide.clamp(NARROW, WIDE)
    }
}

fn squeeze(r: Rect, q: f32) -> Rect {
    Rect::new(r.x * q, r.y, r.w * q, r.h)
}

impl Frame {
    /// Nimmt die Größe des Fensters in Pixeln an; gilt ab dem nächsten Bild.
    pub fn set_window(&mut self, w: u32, h: u32) {
        self.wide = Some(width_of(w, h));
    }

    /// Logische Breite der Zeichenfläche.
    pub(crate) fn width(&self) -> f32 {
        self.wide.unwrap_or(LOGICAL.0)
    }

    /// Bringt das geordnete Bild auf die Breite der Shader; bei 16:9 bleibt jeder Wert.
    pub(super) fn fit_width(&mut self) {
        let q = LOGICAL.0 / self.width();
        if q == 1.0 {
            return;
        }
        for i in &mut self.quads {
            (i.m[0], i.m[1], i.t[0]) = (i.m[0] * q, i.m[1] * q, i.t[0] * q);
        }
        for v in &mut self.verts {
            v.pos[0] *= q;
        }
        for r in &mut self.rivers {
            r.dst = squeeze(r.dst, q);
            r.u.origin[0] *= q;
            // Kachelbreite und erste Kachelkante je Reihe
            for row in r.u.rows.as_chunks_mut::<4>().0 {
                (row[2], row[3]) = (row[2] * q, row[3] * q);
            }
        }
        for m in &mut self.mirrors {
            m.dst = squeeze(m.dst, q);
            m.u.wobble *= q;
        }
        for r in &mut self.runs {
            r.clip = r.clip.map(|c| squeeze(c, q));
        }
    }
}

impl SceneCall {
    /// Zelle der Szene in der Breite der Shader, wie die Ausschnitte der übrigen Aufrufe.
    pub fn area(&self) -> Rect {
        squeeze(self.scene.rect, LOGICAL.0 / self.width)
    }
}

#[cfg(test)]
#[path = "batch_wide_tests.rs"]
mod tests;
