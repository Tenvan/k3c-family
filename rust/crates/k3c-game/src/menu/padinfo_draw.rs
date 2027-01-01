//! Das Bild der Seite Controller-Info (`padinfo.rs`): je Gamepad ein dunkler Umriss mit gemalten Tasten. Gedrücktes
//! leuchtet, Sticks wandern, Trigger füllen sich. Bis zwei Controller stehen groß nebeneinander, mehr in zwei Reihen.

use k3c_platform::{Canvas, PadAxis, PadButton, PadKind, Rect};

use super::draw::{Painter, tint};
use super::layout::{Rgba, fade, rgb};
use super::padinfo::{Shown, action_name};
use super::padinfo_shape::{AREA, FIELD, faces, field, letter, outline};
use super::scenic::{DUSK, GOLD, PALE};
use super::scenic_map::stamp;
use super::texts::{TextKey, tr, tr1};
use crate::art::gilt::{self, GILT, crown, rule};
use crate::view::cell::Cell;
use crate::view::settings::Settings;

/// Mehr Controller zeigt die Seite nicht.
const MOST: usize = 4;
/// Deckkraft einer Taste, die nicht gedrückt ist.
const IDLE: f64 = 0.42;
/// Durchmesser des Blatts einer gemalten Taste in seinen Einheiten.
const SHEET: f64 = 46.0;

/// Maßstab und Mitte eines Controllers auf dem Schirm.
#[derive(Clone, Copy)]
struct Spot {
    x: f64,
    y: f64,
    k: f64,
    a: f64,
}

impl Spot {
    fn at(&self, dx: f64, dy: f64) -> (f64, f64) {
        (self.x + dx * self.k, self.y + dy * self.k)
    }
}

#[allow(clippy::cast_possible_truncation)]
fn disc(dst: &mut dyn Canvas, (x, y): (f64, f64), r: f64, clr: Rgba) {
    dst.fill_circle(x as f32, y as f32, r as f32, tint(clr));
}

#[allow(clippy::cast_possible_truncation)]
fn ring(dst: &mut dyn Canvas, (x, y): (f64, f64), r: f64, w: f64, clr: Rgba) {
    dst.stroke_circle(x as f32, y as f32, r as f32, w as f32, tint(clr));
}

/// Lichthof um eine gedrückte Taste.
fn halo(dst: &mut dyn Canvas, at: (f64, f64), r: f64, a: f64) {
    for (grow, share) in [(1.55, 0.14), (1.36, 0.2), (1.18, 0.34)] {
        disc(dst, at, r * grow, fade(rgb(0xffcf70), share * a));
    }
}

impl Painter {
    /// Zeichnet die Seite mit den Controllern `pads`.
    #[allow(clippy::cast_precision_loss)]
    pub(super) fn pad_page(&mut self, dst: &mut dyn Canvas, c: &Cell, pads: &[Shown], set: &Settings) {
        let a = self.lay(dst, c).clamp(0.0, 1.0);
        let (win, k, lang) = (c.rect, c.rect.dy() as f64 / 1080.0, set.language.as_str());
        let (x0, y0) = (win.min.x as f64, win.min.y as f64);
        self.rect(dst, x0, y0, win.dx() as f64, win.dy() as f64, fade(DUSK, 0.78 * a));
        let x = x0 + AREA.0 * k;
        let title = tr(lang, TextKey::PadInfo);
        self.with_title(|f| gilt::draw(dst, f, GILT, &title, (x, y0 + 84.0 * k), 72.0 * k, a));
        let line = (1.6 * k).max(1.0);
        rule(dst, (x, x + 560.0 * k), y0 + 174.0 * k, line, (false, true), a);
        let sub = if set.swap_faces {
            TextKey::PadSwapped
        } else {
            TextKey::PadInfoSub
        };
        self.text(dst, &tr(lang, sub), x, y0 + 192.0 * k, 27.0 * k, fade(PALE, 0.75 * a));
        let shown = &pads[..pads.len().min(MOST)];
        if shown.is_empty() {
            for (i, t) in [TextKey::PadNone, TextKey::PadHelpXbox, TextKey::PadHelpSwitch]
                .into_iter()
                .enumerate()
            {
                let (dy, px, clr) = if i == 0 {
                    (0.0, 46.0, GOLD)
                } else {
                    (30.0 + 52.0 * i as f64, 32.0, PALE)
                };
                self.shadowed(dst, &tr(lang, t), (x, y0 + (330.0 + dy) * k), px * k, (clr, 0.94 * a));
            }
        }
        for (i, s) in shown.iter().enumerate() {
            let (fx, fy, fk) = field(i, shown.len());
            let spot = Spot {
                x: x0 + (fx + FIELD.0 * fk / 2.0) * k,
                y: y0 + (fy + 340.0 * fk) * k,
                k: k * fk,
                a,
            };
            self.pad(dst, &spot, s, i, lang);
        }
        let hint = tr(lang, TextKey::PadInfoHint);
        self.shadowed(dst, &hint, (x, y0 + 1018.0 * k), 25.0 * k, (PALE, 0.78 * a));
    }

    /// Ein Controller: Name und Aktion oben, Bild in der Mitte, Zusatztasten unten.
    fn pad(&mut self, dst: &mut dyn Canvas, s: &Spot, p: &Shown, i: usize, lang: &str) {
        let kind = match p.pad.kind {
            PadKind::Xbox => "Xbox-Controller",
            PadKind::SwitchPro => "Switch Pro Controller",
        };
        let (x, y) = s.at(0.0, -336.0);
        self.centered(dst, &format!("{} · {kind}", i + 1), x, y, 34.0 * s.k, fade(GOLD, s.a));
        if let Some((action, _)) = p.last {
            let (x, y) = s.at(0.0, -290.0);
            let text = tr1(lang, TextKey::PadActs, action_name(lang, action));
            self.centered(dst, &text, x, y, 28.0 * s.k, fade(PALE, 0.94 * s.a));
        }
        self.shoulders(dst, s, p);
        body(dst, s);
        self.sticks(dst, s, p);
        for (b, id, anim, dx, dy) in faces(p.pad.kind) {
            self.button(
                dst,
                s,
                (id, anim, letter(b)),
                (186.0 + dx, -56.0 + dy, 52.0),
                p.pad.held(b),
            );
        }
        for (b, id, anim, dx, dy) in [
            (PadButton::Up, "anzeige/taste", "oben", 0.0, -40.0),
            (PadButton::Down, "anzeige/taste-pad", "unten", 0.0, 40.0),
            (PadButton::Left, "anzeige/taste-pad", "links", -40.0, 0.0),
            (PadButton::Right, "anzeige/taste-pad", "rechts", 40.0, 0.0),
        ] {
            self.button(
                dst,
                s,
                (id, anim, letter(b)),
                (-96.0 + dx, 44.0 + dy, 44.0),
                p.pad.held(b),
            );
        }
        let menu = ("anzeige/taste-pad", "menue", letter(PadButton::Menu));
        self.button(dst, s, menu, (58.0, -58.0, 40.0), p.pad.held(PadButton::Menu));
        middle(dst, s, p);
        self.extras(dst, s, p, lang);
    }

    /// Eine runde Taste mit dem Blatt `(id, anim)` bzw. ihrem Zeichen, mittig bei `(x, y)` mit dem Durchmesser `d`.
    fn button(
        &mut self,
        dst: &mut dyn Canvas,
        s: &Spot,
        (id, anim, sign): (&str, &str, &str),
        (x, y, d): (f64, f64, f64),
        on: bool,
    ) {
        let (at, d) = (s.at(x, y), d * s.k);
        let a = if on { s.a } else { IDLE * s.a };
        if on {
            halo(dst, at, d / 2.0, s.a);
        }
        if let Some(c) = self.painted(id, anim) {
            stamp(dst, &c, at, d / SHEET, a);
            return;
        }
        disc(dst, at, d / 2.0, fade(rgb(0x16242c), s.a));
        ring(dst, at, d / 2.0, (2.0 * s.k).max(1.0), fade(GOLD, a));
        let (_, h) = self.measure(sign, 0.6 * d);
        self.centered(dst, sign, at.0, at.1 - h / 2.0, 0.6 * d, fade(PALE, a));
    }

    /// Schultertasten und darüber die Trigger, die sich mit dem Druck füllen.
    fn shoulders(&mut self, dst: &mut dyn Canvas, s: &Spot, p: &Shown) {
        let rows = [
            (PadButton::LT, "LT", -212.0, -226.0, p.pad.axis(PadAxis::LT)),
            (PadButton::RT, "RT", 212.0, -226.0, p.pad.axis(PadAxis::RT)),
            (PadButton::LB, "LB", -212.0, -174.0, 0.0),
            (PadButton::RB, "RB", 212.0, -174.0, 0.0),
        ];
        for (b, name, x, y, fill) in rows {
            let on = p.pad.held(b);
            let ((cx, cy), w, h) = (s.at(x, y), 132.0 * s.k, 40.0 * s.k);
            let (left, top) = (cx - w / 2.0, cy - h / 2.0);
            let edge = (2.0 * s.k).max(1.0);
            let rim = if on { s.a } else { 0.6 * s.a };
            self.rect(
                dst,
                left - edge,
                top - edge,
                w + 2.0 * edge,
                h + 2.0 * edge,
                fade(GOLD, rim),
            );
            self.rect(dst, left, top, w, h, fade(rgb(0x16242c), s.a));
            let part = if on && fill == 0.0 { 1.0 } else { fill };
            self.rect(dst, left, top, w * part, h, fade(rgb(0xb9832f), s.a));
            let (_, th) = self.measure(name, 25.0 * s.k);
            let clr = fade(PALE, if on { s.a } else { 0.75 * s.a });
            self.centered(dst, name, cx, cy - th / 2.0, 25.0 * s.k, clr);
        }
    }

    /// Beide Sticks; der Knauf wandert mit dem Ausschlag und leuchtet beim Hineindrücken.
    fn sticks(&mut self, dst: &mut dyn Canvas, s: &Spot, p: &Shown) {
        let rows = [
            (PadButton::LS, "L", (-186.0, -56.0), (PadAxis::LX, PadAxis::LY)),
            (PadButton::RS, "R", (96.0, 44.0), (PadAxis::RX, PadAxis::RY)),
        ];
        for (b, name, (x, y), (ax, ay)) in rows {
            let on = p.pad.held(b);
            let (dx, dy) = (p.pad.axis(ax), p.pad.axis(ay));
            let far = dx.hypot(dy).max(1.0); // schräg bliebe der Knauf sonst nicht in der Mulde
            let moved = dx.hypot(dy) > 0.12;
            let (base, knob) = (s.at(x, y), s.at(x + 24.0 * dx / far, y + 24.0 * dy / far));
            disc(dst, base, 52.0 * s.k, fade(rgb(0x070d11), s.a));
            ring(
                dst,
                base,
                52.0 * s.k,
                (2.0 * s.k).max(1.0),
                fade(GOLD, if moved { s.a } else { 0.45 * s.a }),
            );
            if on {
                halo(dst, knob, 30.0 * s.k, s.a);
            }
            disc(
                dst,
                knob,
                30.0 * s.k,
                fade(rgb(if on { 0xb9832f } else { 0x2b3d47 }), s.a),
            );
            ring(
                dst,
                knob,
                30.0 * s.k,
                (2.0 * s.k).max(1.0),
                fade(GOLD, if on || moved { s.a } else { 0.6 * s.a }),
            );
            let (_, h) = self.measure(name, 26.0 * s.k);
            self.centered(dst, name, knob.0, knob.1 - h / 2.0, 26.0 * s.k, fade(PALE, 0.9 * s.a));
        }
    }

    /// Zusatztasten mit der Nummer, die auch Windows nennt (ab 1); jede bleibt stehen, sobald sie einmal kam.
    fn extras(&mut self, dst: &mut dyn Canvas, s: &Spot, p: &Shown, lang: &str) {
        if p.seen == 0 {
            return;
        }
        let px = 28.0 * s.k;
        let label = tr(lang, TextKey::PadExtra);
        let (w, h) = self.measure(&label, px);
        let step = 54.0 * s.k;
        let half = (w + step * f64::from(p.seen.count_ones())) / 2.0;
        let (cx, cy) = s.at(0.0, 262.0);
        self.text(dst, &label, cx - half, cy - h / 2.0, px, fade(PALE, 0.8 * s.a));
        let mut x = cx - half + w + 0.6 * step;
        for bit in (0..32).filter(|b| p.seen & (1 << b) != 0) {
            let on = p.pad.extra & (1 << bit) != 0;
            if on {
                halo(dst, (x, cy), 21.0 * s.k, s.a);
            }
            disc(
                dst,
                (x, cy),
                21.0 * s.k,
                fade(rgb(if on { 0xb9832f } else { 0x16242c }), s.a),
            );
            ring(
                dst,
                (x, cy),
                21.0 * s.k,
                (2.0 * s.k).max(1.0),
                fade(GOLD, if on { s.a } else { 0.6 * s.a }),
            );
            let name = (bit + 1).to_string();
            let (_, h) = self.measure(&name, 0.8 * px);
            self.centered(dst, &name, x, cy - h / 2.0, 0.8 * px, fade(PALE, s.a));
            x += step;
        }
    }
}

/// Der Umriss des Controllers mit goldener Kante.
#[allow(clippy::cast_possible_truncation)]
fn body(dst: &mut dyn Canvas, s: &Spot) {
    let points: Vec<[f32; 2]> = outline()
        .into_iter()
        .map(|(x, y)| {
            let (x, y) = s.at(x, y);
            [x as f32, y as f32]
        })
        .collect();
    dst.fill_path(&points, tint(fade(rgb(0x1b2b34), s.a)));
    let width = (2.6 * s.k).max(1.0) as f32;
    for (i, p) in points.iter().enumerate() {
        let q = points[(i + 1) % points.len()];
        dst.stroke_line(p[0], p[1], q[0], q[1], width, tint(fade(GOLD, 0.8 * s.a)));
    }
}

/// View (zwei Fenster) und Home (Krone) in der Mitte.
#[allow(clippy::cast_possible_truncation)]
fn middle(dst: &mut dyn Canvas, s: &Spot, p: &Shown) {
    for (b, x, y, r) in [
        (PadButton::View, -58.0, -58.0, 20.0),
        (PadButton::Home, 0.0, -92.0, 24.0),
    ] {
        let (on, at, r) = (p.pad.held(b), s.at(x, y), r * s.k);
        let a = if on { s.a } else { 0.6 * s.a };
        if on {
            halo(dst, at, r, s.a);
        }
        disc(dst, at, r, fade(rgb(if on { 0xb9832f } else { 0x16242c }), s.a));
        ring(dst, at, r, (2.0 * s.k).max(1.0), fade(GOLD, a));
        if b == PadButton::Home {
            crown(dst, at.0, at.1 + 0.42 * r, 1.05 * r, a);
            continue;
        }
        for d in [-0.18, 0.18] {
            let (w, h) = (0.72 * r, 0.52 * r);
            let area = Rect::new(
                (at.0 + d * r - w / 2.0) as f32,
                (at.1 + d * r - h / 2.0) as f32,
                w as f32,
                h as f32,
            );
            dst.stroke_rect(area, (1.8 * s.k).max(1.0) as f32, tint(fade(PALE, a)));
        }
    }
}
