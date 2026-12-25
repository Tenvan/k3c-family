//! Zeichnen der Hinweiszeile (`tip.rs`): unten mittig über dem Radar, davor die Taste als goldene Plakette oder das Bild
//! der Anleitung. Dort steht nie ein Preisschild, eine Zeile des Tages oder der Name eines Bosses.

use super::Hud;
use super::drawlean::Pen;
use super::fonts::rgb;
use super::hints::GuideIcon;
use super::layout::Rect;
use super::leanart::{Lay, lay};
use super::paint::TextSlot;
use super::radar_draw::RADAR_TOP;
use super::state::SeatState;
use crate::art::Font;
use crate::view::cell::Cell;

pub(super) const HINT_PX: f64 = 28.0;
/// Abstand zum unteren Rand in Pixeln bei 1080 Zeilen: gleich über dem Radar.
pub(super) const TIP_UP: f64 = RADAR_TOP + 6.0;
/// Höhe der Taste (und damit der Zeile) und ihr Abstand zum Text.
pub(super) const KEY_H: f64 = 46.0;
const KEY_GAP: f64 = 12.0;

/// Farben der Bilder ohne Blatt: Münze und Mond auf Nachtblau.
const COIN_FILL: u32 = 0xffd23c;
const COIN_RIM: u32 = 0xc48a1e;
const MOON_LIGHT: u32 = 0xf3ead4;
const MOON_NIGHT: u32 = 0x0b1026;

/// Platz der Zeile; `lead` ist die Breite von Taste oder Bild samt Abstand davor.
#[derive(Clone, Copy, Debug)]
pub(super) struct Spot {
    pub at: Rect,
    pub lead: f64,
}

impl Hud {
    /// Platz der Hinweiszeile, solange von ihr etwas zu sehen ist.
    pub(super) fn tip_spot(&mut self, st: &SeatState, c: &Cell, k: f64, f: Option<&Font>) -> Option<Spot> {
        let t = &st.lean.tip;
        if t.fade.gone() {
            return None;
        }
        let (w, h) = self
            .paint
            .measure_text(f, c.player, TextSlot::HINT, &t.text, HINT_PX * k);
        let lead = if !t.key.label.is_empty() {
            KEY_GAP * k + self.plaque_width(f, c.player, &t.key, k)
        } else if t.icon != GuideIcon::None {
            KEY_GAP * k + h
        } else {
            0.0
        };
        let (cw, high) = (c.rect.dx() as f64, KEY_H * k);
        let x = c.rect.min.x as f64 + (cw - lead - w) / 2.0;
        let y = c.rect.max.y as f64 - TIP_UP * k - high;
        Some(Spot {
            at: Rect::new(x, y, lead + w, high),
            lead,
        })
    }

    pub(super) fn lean_tip(&mut self, pen: &mut Pen, spot: Spot) {
        let (t, k, r) = (&pen.lean.tip, pen.k, spot.at);
        let (a, px) = (t.fade.alpha(), HINT_PX * k);
        self.paint.shade(pen.dst, r, a);
        let (_, h) = self
            .paint
            .measure_text(pen.f.as_deref(), pen.p, TextSlot::HINT, &t.text, px);
        let (y, wide) = (r.y + r.h / 2.0, spot.lead - KEY_GAP * k);
        if !t.key.label.is_empty() {
            self.lean_key(pen, (r.x + wide / 2.0, y), wide, a);
        } else if spot.lead > 0.0 {
            self.tip_icon(pen, t.icon, (r.x + h / 2.0, y), h / 2.0, a);
        }
        pen.ink(&self.paint, &t.text, (r.x + spot.lead, y - h / 2.0), px, a);
    }

    /// Bild der Anleitung: drehende Münze oder Mond.
    fn tip_icon(&mut self, pen: &mut Pen, icon: GuideIcon, (x, y): (f64, f64), half: f64, a: f64) {
        match (icon, &self.lean_art.coin, &self.lean_art.moon) {
            (GuideIcon::Coin, Some(c), _) => lay(pen.dst, c, (pen.now * 9.0) as i64, Lay::at(x, y, half / 15.0, a)),
            (GuideIcon::Moon, _, Some(c)) => lay(pen.dst, c, 0, Lay::at(x, y, half / 28.0, a)),
            // Dieses Bild kennt keine Deckkraft: Es wächst mit der Blende
            _ => {
                self.plain_icon(pen, icon, (x, y), half * a);
            }
        }
    }

    /// Das Bild ohne Blatt: Münze mit Rand und Glanz, Mond als Sichel auf einer Nachtscheibe.
    fn plain_icon(&self, pen: &mut Pen, icon: GuideIcon, (x, y): (f64, f64), r: f64) {
        let (pt, dst) = (&self.paint, &mut *pen.dst);
        match icon {
            GuideIcon::Coin => {
                pt.circle(dst, x, y, r, rgb(COIN_RIM, 1.0));
                pt.circle(dst, x, y, r * 0.78, rgb(COIN_FILL, 1.0));
                pt.circle(dst, x - r * 0.25, y - r * 0.25, r * 0.22, rgb(0xffffff, 0.6));
            }
            GuideIcon::Moon => {
                pt.circle(dst, x, y, r, rgb(MOON_NIGHT, 0.9));
                pt.circle(dst, x, y, r * 0.72, rgb(MOON_LIGHT, 1.0));
                pt.circle(dst, x - r * 0.3, y - r * 0.18, r * 0.62, rgb(MOON_NIGHT, 1.0));
            }
            GuideIcon::None => {}
        }
    }
}
