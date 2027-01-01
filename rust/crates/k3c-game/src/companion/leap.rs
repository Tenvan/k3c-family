//! Licht beim Kommen, Gehen und Springen und beim Heilen: ein kurzer Schein mit aufsteigenden Funken in der Farbe des Umhangs.

use k3c_platform::{Art, Canvas, Lamp, Paint, Rgb};

use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::cloak::cloak;
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;
use crate::view::companion::number;
use crate::view::frame::{Event, Frame};

const GLOW: &str = "effekte/schein";
const SPARK: &str = "effekte/lichtfunke";
const LEAF: &str = "idle";
/// Halbmesser des gemalten Scheins in Punkten des Vorbilds.
const GLOW_R: f32 = 47.0;
const SECONDS: f64 = 0.7;
const SPARKS: i64 = 12;
/// Schein bei Nacht: Höhe der Mitte und Halbmesser in Units, Stärke bei voller Nacht.
const AURA_UP: f32 = 1.35;
const AURA: f32 = 1.9;
const AURA_LIGHT: f32 = 0.55;
/// Reichweite (Units) und Stärke der Lampe.
const LAMP: f32 = 2.6;
const LAMP_LIGHT: f32 = 0.8;
const HEALING: Rgb = [0.45, 1.0, 0.5];

/// Ein Licht an einer Stelle der Stufe.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Burst {
    pub stage: i64,
    pub x: f64,
    pub start: f64,
    tint: Rgb,
    /// Halbmesser am Boden in Units; 0 = Säule des Sprungs
    wide: f32,
}

fn burst(e: &Event, now: f64) -> Option<Burst> {
    let num = |key: &str| e.data.get(key).and_then(serde_json::Value::as_f64);
    #[allow(clippy::cast_possible_truncation)]
    let n = number(num("companion")? as i64)?;
    let (tint, wide) = match e.type_() {
        "companionArrived" | "companionLeft" => (cloak(n), 0.0),
        "companionHeal" => (HEALING, 4.5),
        _ => return None,
    };
    Some(Burst {
        stage: e.stage,
        x: num("x")?,
        start: now,
        tint,
        wide,
    })
}

pub fn listen(all: &mut Vec<Burst>, f: &Frame) {
    all.retain(|b| (0.0..SECONDS).contains(&(f.clock - b.start)));
    all.extend(f.events.iter().filter_map(|e| burst(e, f.clock)));
}

/// Kleines Licht bei Nacht (`k` 0 … 1): ein Schein hinter der Figur und eine Lampe, die sie selbst erhellt. Sonst geht sie
/// neben den Reitern vor dunklen Mauern unter.
#[allow(clippy::cast_possible_truncation)]
pub fn aura(b: &mut Brush, art: &Painted, (x, n): (f64, usize), k: f32) {
    if k <= 0.01 {
        return;
    }
    let (at, tint) = (Place::new(b.v.x(x), WALK - AURA_UP * UNIT), cloak(n));
    shine(b, art, GLOW, at.sized(AURA * UNIT / GLOW_R), (tint, AURA_LIGHT * k));
    let (x, y) = b.v.at(at.x, at.y);
    b.dst.lamp(&Lamp {
        x,
        y,
        r: LAMP * UNIT * b.v.s,
        k: LAMP_LIGHT * k,
        color: tint.map(|c| 0.5 + 0.5 * c), // blass: Haut und Hemd behalten ihre Farbe
    });
}

fn shine(b: &mut Brush, art: &Painted, id: &str, at: Place, (tint, k): (Rgb, f32)) {
    let Some(c) = art.clip(id, LEAF) else { return };
    let Some(tex) = c.glow else { return };
    let paint = Paint {
        haze: 1.0,
        light: k,
        tint,
        ..Paint::new(Art::Color)
    };
    b.stamp(&Clip { tex, ..*c }, 0, at, &paint);
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub fn draw(all: &[Burst], dst: &mut dyn Canvas, art: &Painted, (c, stage, now): (&Cell, i64, f64)) {
    let v = View::new(c);
    let b = &mut Brush { dst, v };
    for l in all.iter().filter(|l| l.stage == stage) {
        let t = ((now - l.start) / SECONDS) as f32;
        if !(0.0..1.0).contains(&t) {
            continue;
        }
        let (x, fade) = (v.x(l.x), (1.0 - t) * (1.0 - t));
        let halo = |r: f32| r * UNIT / GLOW_R;
        if l.wide > 0.0 {
            let at = Place::new(x, WALK - 0.7 * UNIT);
            shine(
                b,
                art,
                GLOW,
                at.sized(halo(l.wide * (0.4 + 0.6 * t))),
                (l.tint, 0.4 * fade),
            );
        } else {
            // Säule: drei Scheine übereinander, die mit den Funken steigen
            for i in 0..3 {
                let up = 0.4 + 0.75 * i as f32 + 0.8 * t;
                let at = Place::new(x, WALK - up * UNIT).sized(halo(1.15 - 0.2 * i as f32));
                shine(b, art, GLOW, at, (l.tint, 0.7 * fade));
            }
        }
        for i in 0..SPARKS {
            let (a, h) = (i as f32 * 2.4, 0.5 + (i * 7 % 12) as f32 / 12.0);
            let r = if l.wide > 0.0 { l.wide * 0.7 } else { 0.75 };
            let at = Place::new(x + a.sin() * r * UNIT, WALK - (0.2 + 2.6 * h * t.sqrt()) * UNIT);
            shine(b, art, SPARK, at.sized(0.9 - 0.4 * t), (l.tint, 1.3 * fade));
        }
    }
}
