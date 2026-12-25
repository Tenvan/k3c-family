//! Feuer, Fackeln und Portale als Punktlichter der gemalten Szene: Sie beleuchten Boden, Bäume, Bauten und Figuren.

use k3c_platform::{Art, Canvas, Lamp, Paint, Rgb};
use k3c_sim::state::World as SimWorld;

use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::{Clip, Painted};
use crate::world::light::{LightData, has_campfire, torch_flicker};
use crate::world::lightdraw::{TORCH_LIFT, light_asset};

const FIRE: Rgb = [1.0, 0.54, 0.22];
const VIOLET: Rgb = [0.63, 0.23, 0.63];
const MAGENTA: Rgb = [0.75, 0.29, 0.69];
/// Der Steinkreis (Portal Britanniens) leuchtet blau.
const HENGE_FAR: Rgb = [0.28, 0.42, 0.9];
const HENGE_NEAR: Rgb = [0.42, 0.56, 0.96];
/// Lichter weiter als so viele Punkte außerhalb der Zelle fallen weg.
const MARGIN: f32 = 460.0;

/// Ein Licht in Punkten des Vorbilds: Ort, Reichweite, Stärke.
fn lamp(dst: &mut dyn Canvas, v: &View, (x, y): (f32, f32), r: f32, k: f32, color: Rgb) {
    if x < v.left - MARGIN || x > v.right + MARGIN {
        return;
    }
    let (x, y) = v.at(x, y);
    dst.lamp(&Lamp {
        x,
        y,
        r: r * v.s,
        k,
        color,
    });
}

/// Höchstzahl der Lichter aus den Zeilen einer Ebene je Zelle; Fernes ist gemalte Glut.
const MOST: usize = 24;

/// Sammelt Lichter aus den Zeilen; von zu vielen bleiben die nächsten zur Bildmitte.
#[derive(Debug)]
pub struct Nearest {
    lamps: [(f32, Lamp); MOST],
    count: usize,
}

impl Default for Nearest {
    fn default() -> Nearest {
        Nearest {
            lamps: [(0.0, Lamp::default()); MOST],
            count: 0,
        }
    }
}

impl Nearest {
    pub fn offer(&mut self, away: f32, lamp: Lamp) {
        let i = self.lamps[..self.count].partition_point(|l| l.0 <= away);
        if i == MOST {
            return;
        }
        self.count = (self.count + 1).min(MOST);
        self.lamps[i..self.count].rotate_right(1);
        self.lamps[i] = (away, lamp);
    }

    pub fn list(&self) -> impl Iterator<Item = &Lamp> {
        self.lamps[..self.count].iter().map(|l| &l.1)
    }
}

/// Meldet alle Lichter der Stufe in der Welt `wid`; `fire` = Stärke der Feuer, `dark` = Dunkelheit 0 … 1 (unter Tage immer 1).
#[allow(clippy::cast_possible_truncation)]
pub fn draw(
    dst: &mut dyn Canvas,
    v: &View,
    wd: &SimWorld,
    light: &LightData,
    clock: f64,
    (fire, dark): (f32, f32),
    wid: &str,
) {
    let (far, near) = if wid == "britannien" {
        (HENGE_FAR, HENGE_NEAR)
    } else {
        (VIOLET, MAGENTA)
    };
    let wave = |n: usize| 0.82 + 0.3 * torch_flicker(clock, n) as f32;
    if has_campfire(wd) {
        lamp(dst, v, (v.x(wd.castle.x), 598.0), 400.0, 0.6 * fire * wave(0), FIRE);
    }
    light.for_each_torch_at(wd, |n, x, _| {
        let y = WALK - (TORCH_LIFT as f32) * UNIT;
        lamp(dst, v, (v.x(x), y), 290.0, 0.46 * fire * wave(n + 1), FIRE);
    });
    let k = 0.3 + 0.7 * dark;
    for (i, x) in wd.portals.iter().enumerate() {
        let pulse = 1.0 + 0.12 * (clock * 2.6 + i as f64 * 1.9).sin() as f32;
        lamp(dst, v, (v.x(*x), 552.0), 340.0, 0.62 * k * pulse, far);
        lamp(dst, v, (v.x(*x), 622.0), 240.0, 0.8 * k * pulse, near);
    }
}

/// Zeichnet Fackeln, Laternen und Schalen mit lebendiger Flamme; `false`, wenn der Welt `wid` ein gemaltes Blatt fehlt.
pub fn torches(b: &mut Brush, art: &Painted, wd: &SimWorld, light: &LightData, (clock, wid): (f64, &str)) -> bool {
    let mut painted = true;
    light.for_each_torch_at(wd, |_, _, kind| {
        painted &= art.clip(light_asset(wid, kind).0, "idle").is_some();
    });
    if !painted {
        return false;
    }
    light.for_each_torch_at(wd, |n, x, kind| {
        let Some(clip) = art.clip(light_asset(wid, kind).0, "idle") else {
            return;
        };
        let i = clip.at(clock + n as f64 * 0.3);
        let at = Place::new(b.v.x(x), WALK);
        let body = Paint {
            foot: (WALK, 1.0),
            ..Paint::new(Art::Body)
        };
        b.stamp(clip, i, at, &body);
        if let Some(tex) = clip.glow {
            let glow = Paint {
                haze: 1.0,
                ..Paint::new(Art::Color)
            };
            b.stamp(&Clip { tex, ..*clip }, i, at, &glow);
        }
    });
    true
}

#[cfg(test)]
#[path = "lamps_tests.rs"]
mod lamps_tests;
