//! Umgebungsklänge der gemalten Welt (B-1338): Vögel, Grillen, Laub, Fluss und Feuer nach Ort und Tageszeit, dazu Wetter
//! und Hufschlag. Reine Logik mit Zustand über Takte: Jede Schicht bekommt je Takt einen Zielpegel und gleitet dorthin,
//! nichts beginnt oder endet mit einem Sprung.
//!
//! Die Dateien sind alle gleich laut (-26 LUFS, `tools/soundpaint`); die Pegel stehen in
//! data/sounds.json › mischung › landschaft (`tuning::Landscape`), hier stehen nur die Kurven über den Tag.
//! Es gilt das lauteste Ohr: Bei zwei Spielern klingt eine Schicht so laut wie für den, der ihr am nächsten ist.

use std::collections::BTreeMap;

use k3c_sim::state::{CycleInfo, World};

use super::ears::ears_in;
use super::events::{Ear, attenuation, night_gain, riding, weather_ambient};
use super::mix::Loop;
use super::music::TPS;
use super::register::Register;
use super::tuning::{Landscape, River};
use crate::view::frame::{Frame, Scenery};

/// Schlüssel der Schichten; darunter liegen Hufschlag (Spieler) und Wetter.
pub const LAYER_KEY: i64 = 2000;
pub const WIND: (i64, &str) = (LAYER_KEY, "ambient:wind");
pub const BIRDS_DAWN: (i64, &str) = (LAYER_KEY + 1, "ambient:voegel-morgen");
pub const BIRDS_DAY: (i64, &str) = (LAYER_KEY + 2, "ambient:voegel-tag");
pub const CRICKETS: (i64, &str) = (LAYER_KEY + 3, "ambient:grillen");
pub const OWL: (i64, &str) = (LAYER_KEY + 4, "ambient:kauz");
pub const RIVER: (i64, &str) = (LAYER_KEY + 5, "ambient:fluss");
pub const FIRE: (i64, &str) = (LAYER_KEY + 6, "ambient:feuer");

/// Hufschlag vom Schritt zum Galopp.
pub const HOOVES: [&str; 3] = ["ambient:huf-schritt", "ambient:huf-trab", "ambient:huf-galopp"];

/// Leiser gilt eine Schicht als verklungen (-54 dB).
const SILENT: f64 = 0.002;

/// Eine klingende oder gerade verklingende Schicht.
#[derive(Clone, Copy, Debug)]
struct Layer {
    key: i64,
    slot: &'static str,
    level: f64,
    want: f64,
    seconds: f64,
}

/// Was die Welt außer der Lage im Frame bestimmt.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Mood {
    /// Ein Angriff läuft: Grillen und Käuzchen schweigen, die Vögel werden leiser.
    pub danger: bool,
    /// Hinter dem Menü klingt nur die Landschaft, kein Hufschlag; im Startfilm folgen die Schichten den Schnitten.
    pub scenery: Scenery,
}

/// Führt alle Schichten nach.
#[derive(Clone, Debug, Default)]
pub struct Ambience {
    layers: Vec<Layer>,
    ears: Vec<Ear>,
}

/// Anteile der Tageszeit 0 … 1.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
struct Hour {
    light: f64,
    /// Amseln und Rotkehlchen am Morgen und in der Abenddämmerung
    dawn_birds: f64,
    day_birds: f64,
    night: f64,
    river: f64,
}

/// Weicher Übergang von 0 (bei `a`) nach 1 (bei `b`).
fn ramp(x: f64, a: f64, b: f64) -> f64 {
    let t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

fn hour(c: &CycleInfo, river: &River) -> Hour {
    let q = c.progress;
    match c.phase.as_str() {
        "dawn" => Hour {
            light: q,
            dawn_birds: ramp(q, 0.0, 0.35),
            day_birds: 0.0,
            night: 1.0 - ramp(q, 0.05, 0.5),
            river: river.dawn,
        },
        "day" => Hour {
            light: 1.0,
            dawn_birds: (1.0 - ramp(q, 0.05, 0.2)).max(0.8 * ramp(q, 0.85, 1.0)),
            day_birds: ramp(q, 0.05, 0.2) * (1.0 - 0.6 * ramp(q, 0.85, 1.0)),
            night: 0.0,
            river: river.day,
        },
        "dusk" => Hour {
            light: 1.0 - q,
            dawn_birds: 0.8 * (1.0 - ramp(q, 0.35, 0.8)),
            day_birds: 0.4 * (1.0 - ramp(q, 0.0, 0.25)),
            night: ramp(q, 0.45, 1.0),
            river: river.dusk,
        },
        "night" => Hour {
            night: 1.0,
            river: river.night,
            ..Hour::default()
        },
        _ => Hour::default(),
    }
}

/// Dichte des Walds 0 … 1 um die Bildmitte.
#[allow(clippy::cast_precision_loss)]
fn grove(w: &World, center: f64, l: &Landscape) -> f64 {
    let near = |x: f64| (x - center).abs() <= l.grove_radius;
    let n = w
        .nodes
        .iter()
        .filter(|n| !n.gone && n.kind == "tree" && near(n.x))
        .count();
    (n as f64 / l.grove_full).min(1.0)
}

/// Nähe einer Flamme 0 … 1: voll am Feuer, quadratisch bis zur Reichweite.
fn warmth(distance: f64, at_fire: f64, reach: f64) -> f64 {
    let t = 1.0 - (distance - at_fire).max(0.0) / reach;
    if t <= 0.0 { 0.0 } else { t.min(1.0).powi(2) }
}

/// Lautstärke der Flammen an `center`: das Lagerfeuer brennt immer, Fackeln (gebaute Plätze, Burg ab Stufe 2) hört man
/// vor allem nachts.
fn flames(w: &World, torches: &BTreeMap<String, Vec<f64>>, center: f64, light: f64, l: &Landscape) -> f64 {
    let far = |x: f64| (x - center).abs();
    let camp = w.hub_level <= 1;
    let mut nearest = if camp { f64::INFINITY } else { far(w.castle.x) };
    for s in w.sites.iter().filter(|s| s.state == "built") {
        let side = if s.x < w.hub_x { -1.0 } else { 1.0 };
        for o in torches.get(&s.kind).into_iter().flatten() {
            nearest = nearest.min(far(s.x + side * o));
        }
    }
    let shine = 1.0 - (1.0 - l.torch_day) * light;
    let torch = l.torch * shine * warmth(nearest, l.at_fire, l.torch_reach);
    let fire = if camp {
        l.campfire * warmth(far(w.castle.x), l.at_fire, l.campfire_reach)
    } else {
        0.0
    };
    fire.max(torch)
}

impl Ambience {
    /// Rechnet einen Takt: Ziele aus dem Frame, Pegel nachgeführt, Ergebnis in `out`.
    /// Ohne Stellwerte im Register bleibt die Umgebung still.
    pub fn plan(&mut self, f: &Frame, reg: &Register, mood: Mood, out: &mut Vec<Loop>) {
        let Some(l) = &reg.landscape else { return };
        for y in &mut self.layers {
            y.want = 0.0;
        }
        for st in &f.stages {
            let Some(w) = st.world.as_deref() else { continue };
            let mut ears = std::mem::take(&mut self.ears);
            ears_in(f, st.index, &mut ears);
            if let Some(kind) = weather_ambient(w) {
                self.ask(kind, l.weather, l.slow);
            }
            for e in &ears {
                self.landscape(w, e.center, (reg, l), mood);
            }
            if mood.scenery != Scenery::Menu && !f.paused {
                self.hooves(w, &ears, l);
            }
            self.ears = ears;
        }
        let pace = if mood.scenery == Scenery::Film {
            l.film_pace
        } else {
            1.0
        };
        self.follow(if f.paused { l.pause } else { 1.0 }, pace);
        out.extend(self.layers.iter().map(|y| Loop {
            key: y.key,
            slot: y.slot,
            gain: y.level,
        }));
    }

    /// Wald, Wind und Fluss an der Oberfläche, Feuer überall.
    fn landscape(&mut self, w: &World, center: f64, (reg, l): (&Register, &Landscape), mood: Mood) {
        let h = hour(&w.cycle, &l.river);
        self.ask(FIRE, flames(w, &reg.torches, center, h.light, l), l.near);
        if w.biome.depth != 0 {
            return;
        }
        let wood = grove(w, center, l);
        let trees = |open: f64| open + (1.0 - open) * wood;
        let (song, chirp) = if mood.danger { (l.birds_danger, 0.0) } else { (1.0, 1.0) };
        let birds = song * trees(l.birds_open);
        self.ask(WIND, l.wind + l.wind_wood * wood, l.slow);
        self.ask(RIVER, h.river, l.slow);
        self.ask(BIRDS_DAWN, l.birds_dawn * h.dawn_birds * birds, l.slow);
        self.ask(BIRDS_DAY, l.birds_day * h.day_birds * birds, l.slow);
        self.ask(CRICKETS, l.crickets * h.night * chirp * trees(l.crickets_open), l.hush);
        self.ask(OWL, l.owl * h.night * chirp * trees(l.owl_open), l.hush);
    }

    /// Hufschlag je reitendem Monarch in seiner Gangart, gedämpft nach Abstand, nachts leiser.
    fn hooves(&mut self, w: &World, ears: &[Ear], l: &Landscape) {
        let gaits = [l.walk, l.trot, l.gallop];
        for m in w.players.iter().filter(|m| riding(Some(m))) {
            let gain = attenuation(m.x, true, ears, false) * night_gain(&w.cycle.phase);
            // schnellste passende Gangart; der Schlüssel trennt sie, damit sie ineinander blenden
            let passed = gaits.iter().zip(HOOVES).zip(0i64..);
            if let Some(((g, slot), i)) = passed.filter(|((g, _), _)| m.vx.abs() >= g.from).last() {
                self.ask((m.index * 4 + i, slot), gain * g.level, l.hooves);
            }
        }
    }

    /// Verlangt eine Schicht mit mindestens diesem Pegel; das lauteste Ohr gewinnt.
    fn ask(&mut self, (key, slot): (i64, &'static str), gain: f64, seconds: f64) {
        if let Some(l) = self.layers.iter_mut().find(|l| l.key == key) {
            l.want = l.want.max(gain);
            return;
        }
        if gain > 0.0 {
            self.layers.push(Layer {
                key,
                slot,
                level: 0.0,
                want: gain,
                seconds,
            });
        }
    }

    /// Führt alle Pegel einen Takt nach; verklungene Schichten fallen weg.
    #[allow(clippy::cast_precision_loss)]
    fn follow(&mut self, scale: f64, pace: f64) {
        for l in &mut self.layers {
            let step = 1.0 - (-3.0 * pace / (l.seconds * TPS as f64)).exp();
            l.level += (l.want * scale - l.level) * step;
        }
        self.layers.retain(|l| l.want > 0.0 || l.level > SILENT);
    }
}

#[cfg(test)]
#[path = "ambient_tests.rs"]
mod ambient_tests;
