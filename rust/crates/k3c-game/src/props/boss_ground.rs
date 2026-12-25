//! Gebiet des Endbosses im gemalten Look (NW8.4, B-1384): Stücke, Licht und Glut aus
//! `data/painted-scenes/boss-grounds.json` um den Ort des Bosses (Level-Entität `lair`). Am linken Levelrand steht es
//! gespiegelt. Fehlt ein Blatt der Ebene, bleibt der bisherige Bau (`plan_lair.rs`). Nur Darstellung.

use k3c_data::scenes::{BossGrounds, Depth, Piece};
use k3c_platform::{Art, Canvas, Lamp, Paint};
use k3c_sim::state::World;

use crate::art::boss_ground::{IDLE, lair_of, layout};
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;

pub use crate::art::boss_ground::{Spot, covers, sheets, spot};

/// Welche Schichten ein Durchgang zeichnet.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Pass {
    /// hinten und mitte, dazu die Lichter: hinter den Figuren
    Behind,
    /// vorn: über den Figuren
    Front,
    /// alles hinter den Figuren, solange kein Drawer für vorn angemeldet ist
    All,
}

impl Pass {
    fn takes(self, depth: Depth) -> bool {
        match self {
            Pass::Behind => depth != Depth::Front,
            Pass::Front => depth == Depth::Front,
            Pass::All => true,
        }
    }
}

/// Ein Bild für das Gebiet der Welt `w` in der Zelle `c`.
struct Scene<'a> {
    grounds: &'static BossGrounds,
    art: &'a Painted,
    lair: f64,
    left: bool,
    clock: f64,
    /// Anteil der Lichtstärke nach Tageszeit (nachts und unter Tage 1).
    shine: f32,
}

/// `draw` zeichnet die Schichten `pass` des Gebiets; ohne Bau oder ohne alle Blätter geschieht nichts.
pub fn draw(dst: &mut dyn Canvas, art: &Painted, w: &World, c: &Cell, clock: f64, pass: Pass) {
    let level = w.biome.id.as_str();
    let Some((lair, left)) = lair_of(w) else {
        return;
    };
    let Some((grounds, list)) = layout(level).filter(|_| covers(Some(art), level)) else {
        return;
    };
    let day = grounds.lamp.day;
    #[allow(clippy::cast_possible_truncation)]
    let scene = Scene {
        grounds,
        art,
        lair,
        left,
        clock,
        shine: day + (1.0 - day) * dst.sky().map_or(1.0, |s| s.night),
    };
    let b = &mut Brush { dst, v: View::new(c) };
    for (i, p) in list.iter().enumerate() {
        if pass.takes(p.layer) {
            scene.piece(b, p);
        }
        if pass != Pass::Front {
            scene.lamp(b, p, i);
        }
    }
}

#[allow(clippy::cast_possible_truncation)]
impl Scene<'_> {
    /// Ein Stück samt Glut, Fuß auf seinem Platz.
    fn piece(&self, b: &mut Brush, p: &Piece) {
        let Some(clip) = self.art.clip(&p.asset, IDLE) else {
            return;
        };
        let s = spot(p, self.lair, self.left);
        let y = WALK - s.up as f32 * UNIT;
        let at = Place::new(b.v.x(s.x), y).sized(p.scale).flipped(s.flip);
        // Takt nach dem Ort: Paare mit gleichem Fußpunkt (Ofen und Glut, Druse und Herz) laufen gemeinsam
        let i = clip.at(self.clock + s.x * 0.37);
        let body = Paint {
            foot: (y, 1.0),
            ..Paint::new(Art::Body)
        };
        b.stamp(clip, i, at, &body);
        if let Some(tex) = clip.glow {
            let glow = Paint {
                haze: 1.0,
                alpha: self.shine,
                ..Paint::new(Art::Color)
            };
            b.stamp(&Clip { tex, ..*clip }, i, at, &glow);
        }
    }

    /// Meldet das Licht eines Stücks an die Szene der Zelle.
    fn lamp(&self, b: &mut Brush, p: &Piece, n: usize) {
        let Some(l) = p.light else {
            return;
        };
        let s = spot(p, self.lair, self.left);
        let (x, r) = (b.v.x(s.x), l.radius * UNIT);
        if x + r < b.v.left || x - r > b.v.right {
            return;
        }
        let (px, py) = b.v.at(x, WALK - (s.up + l.y) as f32 * UNIT);
        let flicker = 1.0 - self.grounds.lamp.flicker * (1.0 - flame(self.clock, n) as f32);
        b.dst.lamp(&Lamp {
            x: px,
            y: py,
            r: r * b.v.s,
            k: self.grounds.lamp.k * self.shine * flicker,
            color: l.color.0,
        });
    }
}

/// Flackern um 1 herum (Spanne 0,2 bis 1,0), je Licht `n` versetzt.
#[allow(clippy::cast_precision_loss)]
fn flame(t: f64, n: usize) -> f64 {
    let shift = n as f64 * 2.3;
    0.6 + 0.25 * (t * 7.3 + shift).sin() + 0.15 * (t * 13.1 + shift * 1.7).sin()
}

#[cfg(test)]
#[path = "boss_ground_tests.rs"]
mod boss_ground_tests;
