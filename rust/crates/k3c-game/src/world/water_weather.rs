//! Himmel des Taifuns (RU62.7, B-999): dunkle Wolkenbank der Vorboten und, solange er wirkt, ein Schleier über der Welt. Art und
//! Phase kommen aus `World::weather` der Sim, nur an der Oberfläche (Tiefe 0): jede Split-Screen-Hälfte entscheidet für sich.
//! Regen, Wind und Sand malt `fx::painted_weather`, die Flut `painted::flood`.

use k3c_platform::{Canvas, Rect};

use super::stage_of;
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use crate::view::weather::{Sight, fade_strips, sight_of};

/// Höhe der Wolkenbank (Anteil der Welt-Höhe).
const CLOUD_SHARE: f32 = 0.3;

/// Zeichnet den Himmel des Taifuns; nach der fernen Schicht gerufen.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub fn draw_weather_sky(dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
    let Some(wd) = stage_of(f, c).and_then(|st| st.world.as_deref()) else {
        return;
    };
    let sight = sight_of(wd);
    if !matches!(sight, Sight::TaifunForecast | Sight::TaifunActive) {
        return;
    }
    #[cfg(test)]
    crate::art::asked::form("Taifun-Himmel");
    let r = c.world_rect();
    let (x, y, w, h) = (r.min.x as f32, r.min.y as f32, r.dx() as f32, r.dy() as f32);
    for (top, tall, a) in fade_strips(y, h * CLOUD_SHARE * 1.3, 0.28, 0.0) {
        dst.rect(Rect::new(x, top, w, tall), [0.12, 0.13, 0.18, a]);
    }
    if sight == Sight::TaifunActive {
        dst.rect(Rect::new(x, y, w, h), [0.1, 0.12, 0.18, 0.22]);
    }
}

#[cfg(test)]
#[path = "water_weather_tests.rs"]
mod water_weather_tests;
