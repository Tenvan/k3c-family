//! Kleine Anzeige der Begleiter in der Bildhälfte ihres Monarchen: je Begleiter eine Zeile links unten mit Nummer, Beutel,
//! Münzen und den Tasten für Heilen und Wechseln. Eine ablaufende Wartezeit verdunkelt die Taste wie ein Zifferblatt.

use std::f64::consts::TAU;

use k3c_platform::{Affine, Canvas};
use k3c_sim::companion::Companion;

use crate::art::brush::SIGNS;
use crate::art::cloak::cloak;
use crate::art::gilt::facet;
use crate::art::ink::INK;
use crate::art::{Clip, Font, Library, OUTLINE8, OutlineCache, Painted};
use crate::view::cell::Cell;
use crate::view::companion::number;
use crate::view::frame::Frame;
use crate::view::input::DeviceKind;

/// Lage in Pixeln bei 1080 Zeilen: links unten über dem Wasser. Dort stehen weder Figuren noch Tafeln oder die Zeile des
/// Tages; ohne Teilung bleiben darunter die Medaillons der Skills frei.
const LEFT: f64 = 28.0;
const OVER_RADAR: f64 = 104.0;
const OVER_MEDALS: f64 = 196.0;
pub const ROW: f64 = 58.0;
const BAG: f64 = 42.0;
const PX: f64 = 28.0;
const DISC: f64 = 19.0;
const LABEL_PX: f64 = 17.0;
/// Höhe des Beutels im Blatt in Einheiten.
const BAG_UNITS: f64 = 60.0;
/// Ebene der Anzeige, wie das HUD
pub const FRONT: u32 = 800 + SIGNS;
/// Ein halbvoller Beutel sieht halbvoll aus: Anteile der Bilder.
const FILL: [(f64, &str); 4] = [(0.75, "prall"), (0.45, "viel"), (0.2, "halb"), (0.001, "wenig")];

/// Bildpunkte je Pixel bei 1080 Zeilen.
#[allow(clippy::cast_precision_loss)]
pub fn unit(f: &Frame, c: &Cell) -> f64 {
    c.rect.dy() as f64 * f.cells.len().max(1) as f64 / 1080.0
}

/// Schrift mit dunkler Kontur, Ecke links oben bei `at`.
pub fn write(dst: &mut dyn Canvas, font: &mut Font, s: &str, at: (f64, f64), px: f64, alpha: f64) {
    dst.layer(FRONT);
    OutlineCache::default().draw(dst, Some(font), s, at.0, at.1, px, INK, &OUTLINE8, alpha);
}

/// Eine gemalte Taste oder der Beutel: Fuß bei `at`, `k` Bildpunkte je Einheit.
#[allow(clippy::cast_possible_truncation)]
pub fn put(dst: &mut dyn Canvas, c: &Clip, at: (f64, f64), k: f64, alpha: f64) {
    if c.density <= 0.0 {
        return;
    }
    let s = (k / f64::from(c.density)) as f32;
    let mut g = Affine::IDENTITY;
    g.translate(-c.foot.0, -c.foot.1)
        .scale(s, s)
        .translate(at.0 as f32, at.1 as f32);
    dst.layer(FRONT);
    dst.sprite_tf(c.tex, c.src(0), g, [1.0, 1.0, 1.0, alpha as f32]);
}

#[derive(Clone, Copy, PartialEq)]
enum Skill {
    Heal,
    Swap,
}

/// Zeichen in der Taste: Kreuz oder zwei Pfeile gegeneinander.
fn sign(dst: &mut dyn Canvas, what: Skill, (x, y): (f64, f64), r: f64, a: f32) {
    let p = |dx: f64, dy: f64| [x + dx * r, y + dy * r];
    if what == Skill::Heal {
        let green = [0.62, 0.95, 0.55, a];
        facet(
            dst,
            &[p(-0.2, -0.62), p(0.2, -0.62), p(0.2, 0.62), p(-0.2, 0.62)],
            green,
        );
        facet(
            dst,
            &[p(-0.62, -0.2), p(0.62, -0.2), p(0.62, 0.2), p(-0.62, 0.2)],
            green,
        );
        return;
    }
    let pale = [1.0, 0.93, 0.76, a];
    for (dir, row) in [(1.0, -0.28), (-1.0, 0.28)] {
        let q = |dx: f64, dy: f64| [x + dir * dx * r, y + (row + dir * dy) * r];
        facet(dst, &[q(-0.6, -0.1), q(0.2, -0.1), q(0.2, 0.1), q(-0.6, 0.1)], pale);
        facet(dst, &[q(0.12, -0.3), q(0.66, 0.0), q(0.12, 0.3)], pale);
    }
}

/// Runde Taste um `at`: `rest` ist der Anteil der Wartezeit, der noch bleibt.
#[allow(clippy::cast_possible_truncation)]
fn button(dst: &mut dyn Canvas, what: Skill, at: (f64, f64), r: f64, rest: f64, rim: [f32; 3]) {
    let (x, y) = (at.0 as f32, at.1 as f32);
    let ready = rest <= 0.0;
    dst.layer(FRONT);
    dst.fill_circle(x, y, r as f32, [0.07, 0.06, 0.09, 0.72]);
    sign(dst, what, at, r, if ready { 1.0 } else { 0.45 });
    if !ready {
        // Kuchenstück im Uhrzeigersinn ab oben, je Zwölftel ein Dreieck
        let (rest, n) = (rest.clamp(0.0, 1.0), 12);
        for i in 0..n {
            let (a, b) = (f64::from(i) / f64::from(n), f64::from(i + 1) / f64::from(n));
            if a >= rest {
                break;
            }
            let p = |t: f64| {
                let w = -t.min(rest) * TAU;
                [(at.0 + r * w.sin()) as f32, (at.1 - r * w.cos()) as f32]
            };
            dst.fill_path(&[[x, y], p(b), p(a)], [0.0, 0.0, 0.0, 0.55]);
        }
    }
    let a = if ready { 0.95 } else { 0.4 };
    dst.stroke_circle(x, y, r as f32, (r * 0.11) as f32, [rim[0], rim[1], rim[2], a]);
}

/// Was eine Zeile zeigt.
#[derive(Clone, Debug, PartialEq)]
pub struct Line {
    pub index: i64,
    pub gold: i64,
    /// Anteil des Beutels
    pub full: f64,
    /// Anteil der Wartezeit von Heilen und Wechsel; `None`: gerade kein anderer Monarch da
    pub heal: f64,
    pub swap: Option<f64>,
    pub keys: [&'static str; 2],
}

/// Die Zeilen der Zelle `c`: nur Begleiter, die beim Monarchen dieser Hälfte stehen.
#[allow(clippy::cast_precision_loss)]
pub fn lines(f: &Frame, c: &Cell) -> Vec<Line> {
    let cfg = f.world(c).and_then(|w| w.companions.cfg.as_deref());
    let share = |left: f64, all: f64| if all > 0.0 { (left / all).clamp(0.0, 1.0) } else { 0.0 };
    let line = |b: &Companion| {
        let kind = f.companions.iter().find(|s| s.index == b.index).map(|s| s.device.kind);
        Line {
            index: b.index,
            gold: b.gold,
            full: cfg.map_or(0.5, |c| share(b.gold as f64, c.purse_max as f64)),
            heal: cfg.map_or(0.0, |c| share(b.heal_cooldown, c.heal.cooldown)),
            swap: b
                .can_swap
                .then(|| cfg.map_or(0.0, |c| share(b.swap_wait, c.swap_wait_seconds))),
            keys: match kind {
                Some(DeviceKind::Keyboard) => ["Q", "R"],
                _ => ["LB", "RB"],
            },
        }
    };
    f.own_companions(c).map(line).collect()
}

/// Linke Kante und Mitte der Zeile `i` (0 = unterste); die Hinweise für freie Controller stehen darüber.
#[allow(clippy::cast_precision_loss)]
pub fn place(f: &Frame, c: &Cell, i: usize) -> (f64, f64) {
    let up = if f.cells.len() > 1 { OVER_RADAR } else { OVER_MEDALS };
    let k = unit(f, c);
    let y = c.rect.max.y as f64 - (up + (i as f64 + 0.5) * ROW) * k;
    (c.rect.min.x as f64 + LEFT * k, y)
}

pub fn draw(dst: &mut dyn Canvas, l: &mut Library, art: Option<&Painted>, f: &Frame, c: &Cell) {
    let k = unit(f, c);
    for (i, line) in lines(f, c).iter().rev().enumerate() {
        row(dst, &mut l.font, art, line, place(f, c, i), k);
    }
    dst.layer(0);
}

/// Eine Zeile ab der linken Kante `x`, mittig bei `mid`.
#[allow(clippy::cast_possible_truncation)]
fn row(dst: &mut dyn Canvas, font: &mut Font, art: Option<&Painted>, l: &Line, (x, mid): (f64, f64), k: f64) {
    let Some(n) = number(l.index) else { return };
    let (tint, badge) = (cloak(n), 14.0 * k);
    let mut x = x + badge;
    let (cx, cy) = (x as f32, mid as f32);
    dst.layer(FRONT);
    dst.fill_circle(cx, cy, (badge + 2.0 * k) as f32, [0.05, 0.04, 0.06, 0.8]);
    dst.fill_circle(cx, cy, badge as f32, [tint[0], tint[1], tint[2], 1.0]);
    let name = (l.index + 1).to_string();
    let (w, h) = font.measure(&name, 21.0 * k);
    write(dst, font, &name, (x - w / 2.0, mid - h / 2.0), 21.0 * k, 1.0);
    x += badge + (BAG / 2.0 + 6.0) * k;
    let fill = FILL
        .iter()
        .find(|(from, _)| l.full >= *from)
        .map_or("leer", |(_, a)| *a);
    if let Some(bag) = art.and_then(|a| a.clip("anzeige/beutel", fill)) {
        put(dst, bag, (x, mid + BAG / 2.0 * k), BAG * k / BAG_UNITS, 1.0);
    }
    x += (BAG / 2.0 + 6.0) * k;
    let text = l.gold.to_string();
    let (_, h) = font.measure(&text, PX * k);
    write(dst, font, &text, (x, mid - h / 2.0), PX * k, 1.0);
    // feste Breite für zwei Ziffern: Die Tasten springen nicht mit der Zahl
    let r = DISC * k;
    x += font.measure("88", PX * k).0 + r + 12.0 * k;
    let skills = [(Skill::Heal, Some(l.heal), l.keys[0]), (Skill::Swap, l.swap, l.keys[1])];
    for (what, rest, key) in skills {
        let Some(rest) = rest else { continue };
        button(dst, what, (x, mid - 5.0 * k), r, rest, tint);
        let (w, _) = font.measure(key, LABEL_PX * k);
        write(dst, font, key, (x - w / 2.0, mid + r - 11.0 * k), LABEL_PX * k, 0.95);
        x += 2.0 * r + 12.0 * k;
    }
}
