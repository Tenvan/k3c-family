//! Zeile des Tages, Medaillons der Skills und gemalte Balken des knappen Modus.

use std::f64::consts::{FRAC_PI_2, PI, TAU};

use k3c_platform::Canvas;

use super::Hud;
use super::drawlean::Pen;
use super::fade::{Held, Sign};
use super::layout::Rect;
use super::leanart::{BAR_CUT, Lay, fill, lay, strip};
use super::leanplace::{BAR_H, MEDAL, MEDAL_GAP, RULE_GAP, SIGN_GAP, bar_gap, sign_px, title};
use super::paint::{TextSlot, Z_CONTENT};
use crate::art::gilt::{self, EMBER, GILT, SILVER, Tones};

/// Breite der Zeichen über der Zeile des Tages und Halbmesser eines Medaillons samt Kranz im Blatt.
const SIGN_UNITS: f64 = 76.0;
const MEDAL_UNITS: f64 = 32.0;
/// Halbmesser des Emails, so weit reicht die Abdunklung.
const ENAMEL: f64 = 25.0;
/// Die Füllung endet innerhalb der Rauten.
const FILL_UNITS: f64 = 187.5;
const DIM: [f32; 4] = [0.03, 0.02, 0.06, 0.58];

/// Farbtöne der Ebenen: Wald, Höhle (Moos und Türkis), Mine (Bernstein), Eisenstollen (Glut über kaltem Eisen),
/// Kristallhöhle (Eis über Nachtblau); Magenta gehört den Gegnern.
const LEAF: Tones = [0xfffbe0, 0xf4eeb0, 0xd8dc80, 0xb0c260, 0x86a24e, 0x647f42];
const MOSS: Tones = [0xf2fdf2, 0xd2eede, 0xa6d8c6, 0x78bcae, 0x549c94, 0x3e7c7c];
const AMBER: Tones = [0xfff0c0, 0xffd67e, 0xf6b048, 0xda8a30, 0xb46a28, 0x8c4e28];
const FORGE: Tones = [0xfff2c4, 0xffc470, 0xff9040, 0xe4602c, 0xa85244, 0x74626e];
const ICE: Tones = [0xf8ffff, 0xd4f4ff, 0x9ce0fa, 0x68bcf0, 0x4c94dc, 0x4470c0];
const VENOM: Tones = [0xfff0f8, 0xffc4e0, 0xff8cc0, 0xf05c9e, 0xc83e7c, 0x983060];

/// Metall und Schein der Zeile des Tages.
pub(super) fn look_of(s: Sign) -> (Tones, u32) {
    match s {
        Sign::None | Sign::Day => (GILT, 0xffd070),
        Sign::Dusk => (EMBER, 0xff8a48),
        Sign::Wave => (EMBER, 0xff5a3c),
        Sign::Night => (SILVER, 0x9cc8ec),
        Sign::Forest => (LEAF, 0xc8e07a),
        Sign::Cave => (MOSS, 0x6fd8c4),
        Sign::Mine => (AMBER, 0xffb648),
        Sign::Iron => (FORGE, 0xff7a34),
        Sign::Crystal => (ICE, 0x6cc4ff),
        Sign::Eyes => (VENOM, 0xff4f9e),
    }
}

/// Schatten unter der Zeile des Tages: am Tag schwach, die Sonne daneben soll strahlen.
fn dark_of(s: Sign) -> f64 {
    if matches!(s, Sign::None | Sign::Day | Sign::Dusk | Sign::Wave) {
        0.4
    } else {
        0.7
    }
}

/// Schwingt kurz über das Ziel hinaus: 0 → 1,06 → 1.
fn overshoot(t: f64) -> f64 {
    let u = t - 1.0;
    1.0 + 2.2 * u * u * u + 1.2 * u * u
}

/// Lage der Schrift einer Zeile: Größe, Deckkraft, Verlauf, Element.
pub(super) struct BarLook {
    pub slot: TextSlot,
    pub px: f64,
    pub tones: Tones,
    pub boss: bool,
}

impl Hud {
    /// Zeile des Tages: Zeichen, Schrift in Metall, Zierlinien mit Raute; sie geht beim Einblenden auf.
    pub(super) fn lean_day(&mut self, pen: &mut Pen, r: Rect, px: f64) {
        let (l, k) = (&pen.lean.day, pen.k);
        let (a, g) = (l.fade.alpha(), l.grown());
        let (tones, shine) = look_of(l.sign);
        let (w, h) = self
            .paint
            .measure_text(pen.title.as_deref(), pen.p, TextSlot::CLOCK, &l.text, px);
        let (x, side) = (r.x + r.w / 2.0, sign_px(self.cells) * k);
        // Allein steht das Zeichen über der Schrift, bei zwei Ansichten ist dort kein Platz: Dann steht es davor
        let lead = if self.cells > 1 { side + SIGN_GAP * k } else { 0.0 };
        // Ganze Pixel je Stufe: Jede Größe legt eigene Buchstaben an
        let q = (px * (0.9 + 0.1 * g)).round() / px;
        let (tw, top) = (w * q, r.y + r.h - h + h * (1.0 - q) / 2.0);
        let dark = dark_of(l.sign);
        self.paint
            .shade_near(pen.dst, Rect::new(x - (tw - lead) / 2.0, top, tw, h * q), dark * a);
        let (from, y) = ((tw + lead) / 2.0 + RULE_GAP * k, r.y + r.h - h * 0.48);
        let rise = 12.0 * k * (1.0 - g);
        let at = if lead > 0.0 {
            (x - (tw + lead - side) / 2.0, y + rise)
        } else {
            (x, r.y + side / 2.0 + rise)
        };
        let breath = 0.5 + 0.5 * (pen.now * 2.4).sin();
        self.paint.glow(
            pen.dst,
            at,
            side * (0.9 + 0.06 * breath),
            shine,
            (0.4 + 0.1 * breath) * a,
        );
        if let Some(c) = &self.lean_art.sign {
            let turn = if l.sign == Sign::Day { 0.12 * pen.now } else { 0.0 };
            let size = side / SIGN_UNITS * (0.6 + 0.4 * overshoot(g));
            lay(
                pen.dst,
                c,
                0,
                Lay {
                    turn,
                    ..Lay::at(at.0, at.1, size, a)
                },
            );
        }
        pen.metal(tones, &l.text, (x - (tw - lead) / 2.0, top), px * q, a);
        let far = from + (r.w / 2.0 - from).max(0.0) * (0.2 + 0.8 * g);
        pen.dst.layer(Z_CONTENT);
        gilt::rule(pen.dst, (x - far, x - from), y, 2.0 * k, (true, false), a);
        gilt::rule(pen.dst, (x + from, x + far), y, 2.0 * k, (false, true), a);
        for s in [-1.0, 1.0] {
            gilt::gem(pen.dst, x + s * from, y + k, 6.0 * k * (0.5 + 0.5 * g), a);
        }
        if let Some(c) = &self.lean_art.spark {
            // Beim Aufgehen läuft ein Funke die Linien hinaus
            let run = (PI * g).sin() * a;
            for s in [-1.0, 1.0] {
                let at = Lay::at(x + s * (from + (far - from) * g), y + k, 0.5 * k, 0.9 * run);
                lay(pen.dst, c, 0, at);
            }
        }
    }

    /// Medaillons der benutzten Skills, von links nach rechts.
    pub(super) fn lean_medals(&mut self, pen: &mut Pen, r: Rect) {
        let (k, a, art) = (pen.k, pen.lean.medals.fade.alpha(), self.lean_art);
        let (unit, y) = (MEDAL * k / (2.0 * MEDAL_UNITS), r.y + r.h / 2.0 + 16.0 * k * (1.0 - a));
        let mut x = r.x + MEDAL * k / 2.0;
        for (m, sheet) in pen.lean.medals.list.iter().zip(&art.medals).filter(|(m, _)| m.used()) {
            let flash = m.flash();
            let size = unit * (1.0 + 0.14 * flash * flash);
            let shine = (1.4 * MEDAL * k / 2.0) * (1.0 + 0.5 * (1.0 - flash));
            self.paint.glow(pen.dst, (x, y), shine, 0xffe39a, 0.9 * flash * a);
            match sheet {
                Some(c) => lay(pen.dst, c, 0, Lay::at(x, y, size, a)),
                None => self
                    .paint
                    .circle(pen.dst, x, y, ENAMEL * size, super::fonts::rgb(0x2f5a94, a)),
            }
            let share = m.share(pen.lag);
            dim(pen.dst, (x, y), ENAMEL * size, share, a);
            if let Some(c) = art.hand.as_ref().filter(|_| share > 0.0) {
                let turn = TAU * (1.0 - share);
                lay(
                    pen.dst,
                    c,
                    0,
                    Lay {
                        turn,
                        ..Lay::at(x, y, size, a)
                    },
                );
            }
            if let Some(c) = &art.ring {
                lay(pen.dst, c, 0, Lay::at(x, y, size, a));
            }
            if let Some(c) = art.spark.as_ref().filter(|_| flash > 0.0) {
                let at = Lay {
                    turn: 0.7 * (1.0 - flash),
                    ..Lay::at(x, y, k * (0.7 + 0.8 * (1.0 - flash)), flash * a)
                };
                lay(pen.dst, c, 0, at);
            }
            x += (MEDAL + MEDAL_GAP) * k;
        }
    }

    /// Name in Metall über dem gemalten Balken; beim Boss läuft der Verlust hell nach.
    pub(super) fn lean_bar(&mut self, pen: &mut Pen, held: &Held, shares: (f64, f64), look: &BarLook, r: Rect) {
        let (a, k, art) = (held.fade.alpha(), pen.k, self.lean_art);
        let (s, px) = (title(&held.text), look.px * k);
        let (w, h) = self.paint.measure_text(pen.title.as_deref(), pen.p, look.slot, s, px);
        self.paint.shade(pen.dst, r, 0.8 * a);
        pen.metal(look.tones, s, (r.x + (r.w - w) / 2.0, r.y), px, a);
        // Beim Einblenden zieht sich der Balken aus der Mitte auf
        let (mid, half) = (r.x + r.w / 2.0, (r.w / 2.0 - 26.0 * k) * (0.7 + 0.3 * a));
        let (x, y) = (
            (mid - half, mid + half),
            r.y + h + (bar_gap(self.cells) + BAR_H / 2.0) * k,
        );
        let inset = (1.0 - FILL_UNITS / BAR_CUT.0) * BAR_CUT.0 * k;
        let (inner, (share, trail)) = ((x.0 + inset, x.1 - inset), shares);
        let front = inner.0 + (inner.1 - inner.0) * share.clamp(0.0, 1.0);
        let Some(bar) = &art.bar else {
            let at = Rect::new(x.0, y - 5.0 * k, x.1 - x.0, 10.0 * k);
            let clr = if look.boss { 0xd8432f } else { 0xffd166 };
            self.paint.slim_bar(pen.dst, at, share, clr, a);
            return;
        };
        strip(pen.dst, bar, x, y, k, BAR_CUT, a);
        if let Some(c) = &art.loss {
            fill(pen.dst, c, inner, y, k, (share, trail), a);
        }
        if let Some(c) = if look.boss { &art.boss } else { &art.travel } {
            fill(pen.dst, c, inner, y, k, (0.0, share), a);
        }
        // Glut an der Kante: beim Boss, solange der Verlust nachläuft, auf der Reise immer
        let heat = if look.boss {
            ((trail - share) * 12.0).min(1.0)
        } else {
            0.55 + 0.25 * (pen.now * 3.0).sin()
        };
        if let Some(c) = art.spark.as_ref().filter(|_| share > 0.0 && heat > 0.0) {
            lay(pen.dst, c, 0, Lay::at(front, y, 0.55 * k, heat * a));
        }
    }
}

/// Dunkler Sektor der Restzeit, im Uhrzeigersinn schwindend.
fn dim(dst: &mut dyn Canvas, (x, y): (f64, f64), r: f64, share: f64, a: f64) {
    if share <= 0.0 || a <= 0.0 {
        return;
    }
    const WEDGES: usize = 6;
    const POINTS: usize = 7;
    dst.layer(Z_CONTENT);
    let at = |w: f64, r: f64| [(x + w.cos() * r) as f32, (y + w.sin() * r) as f32];
    let (from, step) = (-FRAC_PI_2 + TAU * (1.0 - share), TAU * share / WEDGES as f64);
    let clr = [DIM[0], DIM[1], DIM[2], DIM[3] * a as f32];
    for i in 0..WEDGES {
        // Je höchstens ein Sechstel des Kreises: immer konvex
        let mut p = [at(0.0, 0.0); POINTS + 1];
        for (j, q) in p.iter_mut().skip(1).enumerate() {
            let t = (i as f64 + j as f64 / (POINTS - 1) as f64) * step;
            *q = at(from + t, r);
        }
        dst.fill_path(&p, clr);
    }
}

#[cfg(test)]
#[path = "drawsign_tests.rs"]
mod drawsign_tests;
