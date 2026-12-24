//! Viele Münzen an einer Stelle liegen in der gemalten Welt als Haufen (`objekte/muenzhaufen`), nicht als dichte Reihe. Die Lage
//! der Münzen in der Simulation bleibt; wird eingesammelt, schrumpft der Haufen, und die letzten liegen wieder einzeln.

use k3c_sim::state::World;

use super::buildings::Look;
use super::coin_fountain::coin_pose;
use super::nature::{COIN_LOOK, anim_phase};
use super::plan::{Item, Planner, Shape, px, visible};
use crate::view::cell::Camera;

/// Größen des Haufens: ab so vielen Münzen, Bild und Breite des Hügels in Units.
pub const HEAPS: [(usize, Look, f64); 3] = [
    (6, Look::new("objekte/muenzhaufen", "klein"), 1.5),
    (14, Look::new("objekte/muenzhaufen", "mittel"), 2.3),
    (32, Look::new("objekte/muenzhaufen", "gross"), 3.4),
];
/// Münzen mit höchstens diesem Abstand (Units) gehören zusammen; ein Haufen ist nie breiter als `WIDEST`. Eine längere Reihe
/// teilen Linien, die an festen Stellen der Welt liegen (alle `WIDEST` Units): Sonst sprängen beim Aufheben der ersten Münze
/// oder beim Schwenk der Kamera alle Haufen der Reihe.
const CLOSE: f64 = 0.5;
const WIDEST: f64 = 3.4;

/// Ein Haufen aus `n` Münzen zwischen `from` und `to`: Bild und Größe. Dicht gestreute Münzen eines großen Haufens dürfen
/// ihn etwas strecken, er bleibt aber ein Hügel.
pub fn heap_of(n: usize, from: f64, to: f64) -> Option<(Look, f64)> {
    let (_, look, wide) = HEAPS.iter().rev().find(|h| n >= h.0)?;
    Some((*look, ((to - from) / wide).clamp(0.85, 1.15)))
}

impl Planner {
    /// `heaped_coins`: fliegende und einzelne Münzen wie immer, dichte Gruppen als Haufen.
    pub(super) fn heaped_coins(&mut self, w: &World, k: &Camera) {
        let mut rest = std::mem::take(&mut self.roots); // Puffer der Wurzeln, hier frei
        rest.clear();
        for c in &w.coins {
            let (x, lift, shown) = coin_pose(c, w.time);
            let shown = shown && !self.late.contains(&c.id);
            if shown && lift > 0.0 && visible(k, x, 0.5) {
                self.sprite(COIN_LOOK, x, px(lift), anim_phase(c.x, 8));
            } else if shown {
                rest.push(x); // auch außerhalb des Bilds, sonst hinge die Teilung an der Kamera
            }
        }
        rest.sort_unstable_by(f64::total_cmp);
        for row in rest.chunk_by(|a, b| b - a <= CLOSE) {
            let long = row.last().zip(row.first()).is_some_and(|(b, a)| b - a > WIDEST);
            let cell = |x: &f64| (x / WIDEST).floor();
            for group in row.chunk_by(|a, b| !long || cell(a) == cell(b)) {
                self.coin_group(group, k);
            }
        }
        self.roots = rest;
    }

    /// Eine Gruppe benachbarter Münzen (Orte aufsteigend).
    fn coin_group(&mut self, xs: &[f64], k: &Camera) {
        let (Some(a), Some(b)) = (xs.first(), xs.last()) else {
            return;
        };
        if let Some((look, wide)) = heap_of(xs.len(), *a, *b) {
            let x = f64::midpoint(*a, *b);
            if visible(k, x, WIDEST) {
                self.body.push(Item {
                    shape: Shape::Sprite,
                    look,
                    x,
                    w: wide,
                    ..Default::default()
                });
            }
            return;
        }
        for x in xs.iter().filter(|x| visible(k, **x, 0.5)) {
            self.sprite(COIN_LOOK, *x, 0.0, anim_phase(*x, 8));
        }
    }
}
