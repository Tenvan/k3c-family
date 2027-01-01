//! Himmel des Taifuns (RU62.7, B-999): die gemalte Wolkenbank der Vorboten (`effekte/taifun-bank`, B-1417) und, solange er
//! wirkt, ein Schleier über der Welt. Art und Phase kommen aus `World::weather` der Sim, nur an der Oberfläche (Tiefe 0): jede
//! Split-Screen-Hälfte entscheidet für sich. Regen, Wind und Sand malt `fx::painted_weather`, die Flut `painted::flood`.

use k3c_platform::{Art, Canvas, Paint, Rect};

use super::stage_of;
use crate::art::Painted;
use crate::art::brush::{Brush, Place, UNIT, View};
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use crate::view::weather::{Sight, sight_of};

const BANK: &str = "effekte/taifun-bank";
/// Zug der Bank in Punkten je Sekunde und ihr Anteil an der Fahrt der Kamera.
const DRIFT: f64 = 16.0;
const SCROLL: f64 = 0.02;
/// Deckung als Vorbote; wirkt der Taifun, deckt sie ganz.
const FORECAST: f32 = 0.86;
/// Die Tafel der Stunde kennt nur helle Wolken: Derselbe Umriss liegt noch einmal dunkel darüber, Farbe (auf die Tonwerte des
/// Blatts gerechnet) und Deckung.
const GLOOM: ([f32; 3], f32) = ([0.24, 0.13, 0.2], 0.58);

/// Zeichnet den Himmel des Taifuns; nach der fernen Schicht gerufen.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub fn draw_weather_sky(dst: &mut dyn Canvas, f: &Frame, c: &Cell, art: &Painted) {
    let Some(wd) = stage_of(f, c).and_then(|st| st.world.as_deref()) else {
        return;
    };
    let alpha = match sight_of(wd) {
        Sight::TaifunForecast => FORECAST,
        Sight::TaifunActive => 1.0,
        _ => return,
    };
    bank(&mut Brush { dst, v: View::new(c) }, art, f.clock, alpha);
    if alpha >= 1.0 {
        let r = c.world_rect();
        let (x, y, w, h) = (r.min.x as f32, r.min.y as f32, r.dx() as f32, r.dy() as f32);
        dst.rect(Rect::new(x, y, w, h), [0.1, 0.12, 0.18, 0.22]);
    }
}

/// Die Bank am oberen Rand der Zelle, Kachel an Kachel.
#[allow(clippy::cast_possible_truncation)]
fn bank(b: &mut Brush, art: &Painted, clock: f64, alpha: f32) {
    let Some(clip) = art.still(BANK) else {
        #[cfg(test)]
        crate::art::asked::lack(BANK, "ruhe");
        return;
    };
    let wide = clip.w * UNIT / clip.density;
    if wide < 1.0 {
        return;
    }
    let paint = Paint {
        alpha,
        ..Paint::new(Art::Cloud)
    };
    let gloom = Paint {
        alpha: alpha * GLOOM.1,
        tint: GLOOM.0,
        ..Paint::new(Art::Color)
    };
    let run = clock * DRIFT - f64::from(b.v.cam) * SCROLL;
    let mut x = b.v.left + (run.rem_euclid(f64::from(wide))) as f32 - wide;
    while x < b.v.right {
        for p in [&paint, &gloom] {
            b.stamp(&clip, 0, Place::new(x, b.v.top), p);
        }
        x += wide;
    }
}

#[cfg(test)]
#[path = "water_weather_tests.rs"]
mod water_weather_tests;
