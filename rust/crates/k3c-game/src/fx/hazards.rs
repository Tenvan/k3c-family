//! Brennender Boden der Bosse: die Flächen der Flammenspur (`World::hazards`), sobald sie schaden. Vorher sind sie nur
//! angekündigt (`warnzones`). Alles folgt aus der Welt des Frames, nichts wird gemerkt. Gemalt zeichnet `painted_hazards`,
//! der Papierschnitt hier eine glühende Fläche.

use std::sync::OnceLock;

use k3c_data::Source;
use k3c_data::bosses::{self, BossAbility, BossesFile};
use k3c_platform::Canvas;
use k3c_sim::boss::data::boss_by_id;
use k3c_sim::state::{Enemy, Hazard, World};

use super::effects::UNIT_PX;
use super::paint::{Stencils, at, rgba};
use crate::view::cell::Cell;

/// Verlöschen: In der letzten Sekunde einer Fläche schlägt kein Schaden mehr zu (einmal je Sekunde, zuerst sofort).
pub const FADE: f64 = 0.9;
/// Aufflammen nach dem Entstehen.
const FLARE: f64 = 0.3;

/// Farben im Papierschnitt: Glut, heller Riss, Flammenspitzen.
const EMBER: u32 = 0xff5a1f;
const CRACK: u32 = 0xffd27a;
/// Fläche unter der Gehlinie und Höhe der Flammen in Welt-px.
const PLATE: f64 = 9.0;
const FLAME: f64 = 13.0;

/// Die Bosse aus data/bosses.json; nicht lesbare Daten meldet das Laden des Spiels.
pub fn bosses() -> &'static BossesFile {
    static B: OnceLock<BossesFile> = OnceLock::new();
    B.get_or_init(|| {
        let raw = Source::from_env().read(bosses::FILE).unwrap_or_default();
        serde_json::from_str(&raw).unwrap_or_default()
    })
}

/// Fähigkeit, die der Boss gerade nutzt: beim Endboss die seiner Phase (ohne eigene die davor), solange er kämpft.
pub fn ability(e: &Enemy) -> Option<&'static BossAbility> {
    let b = boss_by_id(bosses(), &e.kind).filter(|_| e.boss)?;
    if b.kind != "end" {
        return Some(&b.ability);
    }
    let phase = usize::try_from(e.phase).unwrap_or(0).min(b.phases.len());
    b.phases[..phase].iter().rev().find_map(|p| p.ability.as_ref())
}

/// Zustand einer Fläche, je 0 … 1: `glow` Glut des Risses, `fire` Größe der Flammen, `ground` Deckkraft der Kruste.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Blaze {
    pub glow: f32,
    pub fire: f32,
    pub ground: f32,
}

/// Wie `h` jetzt brennt. Der Riss deckt vom ersten Takt an, solange die Fläche schadet.
#[allow(clippy::cast_possible_truncation)]
pub fn blaze(h: &Hazard) -> Blaze {
    // Ohne Ursache (geladener Spielstand) ist die Dauer unbekannt: Dann brennt sie schon
    let long = boss_by_id(bosses(), &h.cause).map(|b| {
        let own = b.phases.iter().filter_map(|p| p.ability.as_ref());
        let all = own.chain([&b.ability]).filter(|a| a.r#type == "flameTrail");
        all.map(|a| a.duration_seconds).fold(0.0, k3c_det::fmax)
    });
    let age = long
        .filter(|d| *d > 0.0)
        .map_or(FLARE, |d| (d - h.seconds_left).max(0.0));
    let (up, rest) = (smooth((age / FLARE) as f32), smooth((h.seconds_left / FADE) as f32));
    Blaze {
        glow: (0.7 + 0.3 * up) * rest,
        fire: (0.35 + 0.65 * up) * rest,
        ground: smooth((h.seconds_left / FADE * 1.6) as f32),
    }
}

/// Flächen, die schon brennen; angekündigte zeichnet `warnzones`.
pub fn burning(w: &World) -> impl Iterator<Item = &Hazard> {
    w.hazards.iter().filter(|h| h.warn_in <= 0.0)
}

/// Weicher Anlauf von 0 auf 1.
fn smooth(t: f32) -> f32 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

impl Stencils {
    /// Brennender Boden im Papierschnitt: Glutfläche genau über dem Schadensbereich, darin ein heller Riss und kleine Flammen.
    pub fn hazards(&self, dst: &mut dyn Canvas, w: &World, c: &Cell, now: f64) {
        for h in burning(w) {
            let b = blaze(h);
            self.plate(dst, c, (h.x, h.radius), 0.75 * f64::from(b.ground));
            self.flames(dst, c, h, (now, f64::from(b.fire)));
        }
    }

    fn plate(&self, dst: &mut dyn Canvas, c: &Cell, (x, r): (f64, f64), alpha: f64) {
        if !c.camera.visible(x, r) {
            return;
        }
        let (px, y, s) = at(c, x, 0.0);
        let half = r * UNIT_PX * s;
        self.pixel_at(dst, px - half, y - 2.0 * s, 2.0 * half, PLATE * s, rgba(EMBER, alpha));
        self.pixel_at(dst, px - half, y, 2.0 * half, 2.0 * s, rgba(CRACK, alpha));
    }

    /// Reihe kleiner Flammen; jede atmet ruhig in ihrem Takt.
    fn flames(&self, dst: &mut dyn Canvas, c: &Cell, h: &Hazard, (now, fire): (f64, f64)) {
        let half = h.radius * UNIT_PX;
        let n = (half / 11.0).floor().max(1.0);
        let (px, y, s) = at(c, h.x, 0.0);
        let mut i = 0.5;
        while i < n && c.camera.visible(h.x, h.radius) {
            let lick = 0.75 + 0.25 * (now * 7.0 + i * 2.4).sin();
            let (dx, high) = ((i / n * 2.0 - 1.0) * half, FLAME * lick * fire);
            let wide = 7.0 * s;
            self.stamp(
                dst,
                self.tri,
                px + dx * s - wide / 2.0,
                y - high * s,
                wide,
                high * s,
                rgba(EMBER, 0.85 * fire),
            );
            i += 1.0;
        }
    }
}

#[cfg(test)]
#[path = "hazards_tests.rs"]
mod hazards_tests;
