//! Ferne der gemalten Welt: Himmel, Sterne, Mond, Wolken, Berge mit Burg, ferner Wald, Nebel im Tal.

use k3c_platform::{Art, Paint, Rgb};

use super::heaven::Heaven;
use super::pieces::Pieces;
use crate::art::brush::{Brush, MID, Place, UNIT, WALK};

/// Farbreihen der Ferne (`scene.wgsl`: FERN1 … WALD2, BURG).
const RANGE_RAMPS: [u32; 4] = [1, 2, 3, 4];
const CASTLE_RAMP: u32 = 14;
const GROVE_RAMP: u32 = 3;
/// Anteil der Kamerafahrt je Kette.
const RANGE_SCROLL: [f32; 4] = [0.03, 0.08, 0.18, 0.32];
const CASTLE_SCROLL: f32 = 0.05;
/// Lage der Burg im Bild, wenn die Kamera auf dem Hub steht.
const CASTLE_X: f32 = 1018.0;
/// Nebelbänke hinter jeder Kette: Höhe der Unterkante, Streckung, Deckkraft, eigener Lauf (Punkte je Sekunde).
const MISTS: [(f32, f32, f32, f32); 4] = [
    (508.0, 0.6, 0.5, 3.0),
    (552.0, 0.55, 0.6, -4.0),
    (596.0, 0.5, 0.75, 5.0),
    (WALK, 1.0, 0.5, -7.0),
];
/// Wolken des Vorbilds: Lage und gespiegelt.
const CLOUDS: [(f32, f32, bool); 6] = [
    (1560.0, 110.0, false),
    (860.0, 165.0, false),
    (1150.0, 285.0, false),
    (1700.0, 290.0, true),
    (1390.0, 350.0, false),
    (780.0, 325.0, false),
];

/// Was die Ferne vom Augenblick wissen muss.
pub struct Moment<'a> {
    pub sky: &'a Heaven,
    pub clock: f32,
    /// Welt-x des Hubs in Units.
    pub hub: f64,
    /// Wetter: Wolken dichter.
    pub storm: bool,
}

/// Leuchtendes Bild: wird addiert.
fn glowing(tint: Rgb, alpha: f32) -> Paint {
    Paint {
        haze: 1.0,
        tint,
        alpha,
        ..Paint::new(Art::Color)
    }
}

/// Zeichnet alles hinter dem Waldrand.
pub fn draw(b: &mut Brush, p: &Pieces, m: &Moment) {
    b.whole(Some(p.sky.tex), &Paint::new(Art::Sky));
    if m.sky.night > 0.01 {
        b.strip(&p.stars, (0.006, 0.0), (0.0, 1.0), &glowing([1.0; 3], m.sky.night));
    }
    if m.sky.moon {
        let s = &m.sky.source;
        let paint = Paint {
            alpha: s.strength,
            ..Paint::new(Art::Color)
        };
        b.stamp(&p.moon, 0, Place::new(s.x, s.y), &paint);
    }
    clouds(b, p, m);
    for i in 0..RANGE_RAMPS.len() {
        let paint = Paint {
            ramp: RANGE_RAMPS[i],
            haze: 1.0,
            ..Paint::new(Art::Far)
        };
        if i == 1 {
            castle(b, p, m);
        }
        b.strip(&p.ranges[i], (RANGE_SCROLL[i], 300.0), (WALK, 1.0), &paint);
        let (y, ky, alpha, speed) = MISTS[i];
        let mist = Paint {
            alpha,
            ..Paint::new(Art::Fog)
        };
        let drift = m.clock * speed + 640.0 * i as f32;
        b.strip(&p.fog, (RANGE_SCROLL[i] * 1.2, drift), (y, ky), &mist);
    }
}

/// Wolken ziehen langsam; jede kommt links wieder, wenn sie rechts verschwunden ist.
fn clouds(b: &mut Brush, p: &Pieces, m: &Moment) {
    let alpha = if m.storm { 1.0 } else { m.sky.palette.k.cloud };
    for (i, (c, (x, y, flip))) in p.clouds.iter().zip(CLOUDS).enumerate() {
        let paint = Paint {
            alpha,
            ..Paint::new(Art::Cloud)
        };
        let run = m.clock * (3.0 + 0.9 * i as f32) - b.v.cam * 0.015;
        let (from, span) = (b.v.left - 560.0, b.v.right - b.v.left + 1120.0);
        let at = from + (x + run - from).rem_euclid(span);
        b.stamp(c, 0, Place::new(at, y).flipped(flip), &paint);
    }
}

fn castle(b: &mut Brush, p: &Pieces, m: &Moment) {
    #[allow(clippy::cast_possible_truncation)]
    let away = b.v.cam - (m.hub * f64::from(UNIT)) as f32;
    let at = Place::new(CASTLE_X - MID + MID - away * CASTLE_SCROLL, WALK);
    let stone = |ramp| Paint {
        ramp,
        haze: 1.0,
        ..Paint::new(Art::Far)
    };
    b.stamp(&p.castle, 0, at, &stone(CASTLE_RAMP));
    if let Some(tex) = p.castle.glow {
        // Fenster: am Tag aus, abends erste Lichter, nachts alle
        let k = (m.sky.night + 0.7 * (1.0 - m.sky.source.height * 4.0).max(0.0)).min(1.0);
        let windows = crate::art::Clip { tex, ..p.castle };
        b.stamp(&windows, 0, at, &glowing([1.0; 3], k));
    }
    b.stamp(&p.grove, 0, at, &stone(GROVE_RAMP));
}
