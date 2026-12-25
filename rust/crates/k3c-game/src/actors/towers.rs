//! Schützen auf gemalten Türmen (Entscheidung 015): Sie stehen am Fußpunkt `platz` der Ausbaustufe hinter der Brüstung und vor
//! dem Dach. Die Brüstung ist ein eigenes Blatt (`+brust`), das nach den Figuren noch einmal über sie kommt.

use k3c_platform::{Art, Canvas, Paint};
use k3c_sim::state::{Site, Troop, World as SimWorld};

use super::Actors;
use super::figures::on_tower;
use crate::art::Painted;
use crate::art::brush::{Brush, Place, View, WALK};
use crate::art::skins::tower_sheet;
use crate::view::cell::Cell;

/// Bild und Brüstung je Ausbaustufe (wie `props::buildings::site_look`: über Stufe 5 gilt die Grundform).
const STAGES: [(&str, &str); 5] = [
    ("stand", "stand+brust"),
    ("stand.s2", "stand.s2+brust"),
    ("stand.s3", "stand.s3+brust"),
    ("stand.s4", "stand.s4+brust"),
    ("stand.s5", "stand.s5+brust"),
];
/// Zwei Schützen teilen sich den Turm: So weit neben der Mitte stehen der erste und der zweite (Units).
const SIDES: [f64; 2] = [-0.42, 0.5];

/// Die Blätter eines Turms der Stufe `level`.
fn stage(level: i64) -> (&'static str, &'static str) {
    let i = usize::try_from(level.max(1) - 1).unwrap_or(0);
    STAGES.get(i).copied().unwrap_or(STAGES[0])
}

/// Helligkeit eines beschädigten Turms (wie `props::buildings::DAMAGE_SHADE`, damit die Brüstung zum Turm passt).
pub fn wear(hp: f64, max_hp: f64) -> f32 {
    if max_hp <= 0.0 || hp >= max_hp {
        1.0
    } else if hp / max_hp >= 2.0 / 3.0 {
        0.88
    } else if hp / max_hp >= 1.0 / 3.0 {
        0.75
    } else {
        0.6
    }
}

/// Höhe des Fußpunkts der Schützen in Units, wenn der Turm gemalt ist.
fn deck(art: &Painted, w: &SimWorld, level: i64) -> Option<f64> {
    art.point(tower_sheet(w, art), stage(level).0, "platz", 0)
        .map(|p| -p[1])
}

impl Actors {
    /// Höhe und seitlicher Platz der Truppe `t` auf ihrem gemalten Turm; `None` für den Papierturm.
    pub(super) fn tower_place(&self, w: &SimWorld, t: &Troop) -> Option<(f64, f64)> {
        let site = w.sites.iter().find(|s| Some(s.id) == t.tower_id)?;
        let lib = self.lib.as_ref().filter(|_| self.stage_painted)?.borrow();
        let up = deck(lib.painted.as_deref()?, w, site.level)?;
        let before = w
            .troops
            .iter()
            .take_while(|o| o.id != t.id)
            .filter(|o| o.tower_id == t.tower_id);
        Some((up, SIDES[before.count() % SIDES.len()]))
    }

    /// Legt die Brüstung jedes besetzten gemalten Turms über die Schützen.
    pub(super) fn draw_parapets(&self, dst: &mut dyn Canvas, c: &Cell, w: &SimWorld) {
        let Some(lib) = &self.lib else {
            return;
        };
        let l = lib.borrow();
        let Some(art) = l.painted.as_deref() else {
            return;
        };
        let manned = |s: &Site| w.troops.iter().any(|t| t.tower_id == Some(s.id) && on_tower(w, t));
        for s in w.sites.iter().filter(|s| s.kind == "tower" && s.state == "built") {
            let Some(clip) = art.clip(tower_sheet(w, art), stage(s.level).1).filter(|_| manned(s)) else {
                continue;
            };
            let v = View::new(c);
            let at = Place::new(v.x(s.x), WALK);
            let paint = Paint {
                tint: [wear(s.hp, s.max_hp); 3],
                foot: (WALK, 1.0),
                ..Paint::new(Art::Body)
            };
            Brush { dst, v }.stamp(clip, 0, at, &paint);
        }
    }
}

#[cfg(test)]
#[path = "towers_tests.rs"]
mod towers_tests;
