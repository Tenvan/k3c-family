//! Lava auf dem Weg: je Lava-Chunk ein Streifen, genau so breit wie die Schadenszone der Simulation. Die Stücke nennt
//! `places.lava` der Ebene: erste Zeile der Weg, zweite das Ufer, jede weitere Zeile liegt am Ufer (Dampf). Weg und Ufer sind
//! für [`MADE`] Units gemalt und werden auf die Breite der Daten gestreckt; ihr `also` ist die Einfassung, die an der linken
//! Kante steht und gespiegelt an der rechten.

use k3c_data::Source;
use k3c_data::biome;
use k3c_platform::{Lamp, Rgb};
use k3c_sim::state::World as SimWorld;

use super::lamps::Nearest;
use super::pieces::Drawn;
use super::scenery::Scenery;
use crate::art::brush::{Brush, MID, Place, UNIT, View, WALK};
use crate::world::light::torch_flicker;

/// Breite der glühenden Fläche in den Bildern (Units), siehe `tools/paint/assets/ironhold/hazard.ts`.
const MADE: f32 = 8.0;
/// Glut der Fläche als Punktlichter: Farbe, Höhe, Reichweite, Stärke; je eines links und rechts der Mitte.
const EMBER: Rgb = [1.0, 0.47, 0.15];
const LAMP: (f32, f32, f32) = (604.0, 380.0, 1.15);
/// Rand in Punkten, um den die Bilder über die Zone hinausragen; der Schein der Lampen reicht weiter.
const MARGIN: f32 = 120.0;

/// Ein Streifen im Bild: Mitte und halbe Breite in Punkten.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Strip {
    mid: f32,
    half: f32,
}

impl Strip {
    /// Streckung der Bilder auf die Breite der Zone.
    fn k(self) -> f32 {
        self.half * 2.0 / (MADE * UNIT)
    }
}

/// Linke und rechte Kante (Units) der Schadenszone im Chunk i der Welt; `None` ohne Lava.
fn lava_span(w: &SimWorld, i: usize) -> Option<(f64, f64)> {
    let ch = &w.level.chunks[i];
    let half = w.biome.lava.width_units / 2.0;
    if ch.kind != "lava" || half <= 0.0 {
        return None;
    }
    let mid = ch.start_units + w.level.chunk_width_units / 2.0;
    Some((mid - half, mid + half))
}

/// Streifen des Chunks i, wenn er samt `margin` Punkten Rand in die Zelle reicht; seine Kanten sind die der Schadenszone.
fn strip(v: &View, wd: &SimWorld, i: usize, margin: f32) -> Option<Strip> {
    let (l, r) = lava_span(wd, i)?;
    let (l, r) = (v.x(l), v.x(r));
    (r + margin > v.left && l - margin < v.right).then(|| Strip {
        mid: f32::midpoint(l, r),
        half: (r - l) / 2.0,
    })
}

/// Ruft `f` für jeden Streifen im Bild und bis `margin` Punkte daneben.
fn strips(b: &mut Brush, s: &Scenery, margin: f32, mut f: impl FnMut(&mut Brush, Strip)) {
    for i in 0..s.wd.level.chunks.len() {
        if let Some(t) = strip(&b.v, s.wd, i, margin) {
            f(b, t);
        }
    }
}

/// Fläche der Zeile über der ganzen Zone, die Einfassung an ihren beiden Kanten.
fn span(b: &mut Brush, s: &Scenery, d: &Drawn) {
    strips(b, s, MARGIN, |b, t| {
        let y = d.row.height().0;
        if let Some(c) = d.clips.first() {
            let paint = s.paint(b, &d.row, t.mid, 1.0);
            s.stamp(b, &d.row, c, Place::new(t.mid, y).sized(t.k()), &paint);
        }
        let Some((edge, c)) = d.also.as_deref().and_then(|a| Some((a, a.clips.first()?))) else {
            return;
        };
        for (x, flip) in [(t.mid - t.half, false), (t.mid + t.half, true)] {
            let paint = s.paint(b, &edge.row, x, 1.0);
            s.stamp(b, &edge.row, c, Place::new(x, y).flipped(flip), &paint);
        }
    });
}

/// Streifen auf dem Weg, vor den Figuren.
pub(super) fn path(b: &mut Brush, s: &Scenery, rows: &[Drawn]) {
    if let Some(d) = rows.first() {
        span(b, s, d);
    }
}

/// Streifen über Kaimauer und Wasserkante samt Dampf; läuft zweimal, vor und nach dem Spiegelbild.
pub(super) fn shore(b: &mut Brush, s: &Scenery, rows: &[Drawn]) {
    let Some((d, more)) = rows.get(1..).and_then(<[Drawn]>::split_first) else {
        return;
    };
    span(b, s, d);
    for d in more {
        let Some(c) = d.clips.first() else { continue };
        strips(b, s, MARGIN, |b, t| {
            let x = t.mid + d.row.dx;
            let paint = s.paint(b, &d.row, x, 1.0);
            s.stamp(b, &d.row, c, Place::new(x, d.row.height().0), &paint);
        });
    }
}

/// Punktlichter der Streifen im Bild: Die Glut leuchtet Figuren und Pfeiler von unten an.
#[allow(clippy::cast_possible_truncation)]
pub(super) fn lights(b: &mut Brush, s: &Scenery, rows: &[Drawn], out: &mut Nearest) {
    if rows.is_empty() {
        return;
    }
    let (y, radius, k) = LAMP;
    let beat = 0.94 + 0.06 * torch_flicker(f64::from(s.clock), 7) as f32;
    strips(b, s, radius, |b, t| {
        for x in [t.mid - t.half * 0.5, t.mid + t.half * 0.5] {
            let (px, py) = b.v.at(x, y);
            let lamp = Lamp {
                x: px,
                y: py,
                r: radius * b.v.s,
                k: k * beat,
                color: EMBER,
            };
            out.offer((x - MID).abs(), lamp);
        }
    });
}

/// Ob die Level dieses Bioms Streifen aus Lava haben können.
fn burns(level: &str) -> Result<bool, String> {
    let raw = Source::from_env()
        .read(&format!("biomes/{level}.json"))
        .map_err(|e| e.to_string())?;
    let b = biome::load(level, &raw).map_err(|e| e.to_string())?;
    Ok(b.lava.width_units > 0.0 && b.chunk_weights.get("lava").is_some_and(|w| *w > 0.0))
}

/// Fehler, wenn das Biom der Ebene Lava-Chunks hat und keine zwei Stücke dafür da sind: Ohne sichtbaren Streifen darf die
/// Ebene nicht gemalt erscheinen, sonst brennt der Spieler auf Boden, der harmlos aussieht.
pub(super) fn check(level: &str, rows: &[Drawn]) -> Result<(), String> {
    let named = rows.len() >= 2 && rows.iter().all(|d| !d.clips.is_empty());
    let level_walk = rows.first().is_none_or(|d| (d.row.height().0 - WALK).abs() < 0.5);
    if (named && level_walk) || !burns(level)? {
        return Ok(());
    }
    Err(format!(
        "data/painted/{level}.json: places.lava braucht zwei Zeilen, Weg (y {WALK}) und Ufer: Das Biom hat Lava auf dem Weg"
    ))
}

#[cfg(test)]
#[path = "lava_tests.rs"]
mod tests;
