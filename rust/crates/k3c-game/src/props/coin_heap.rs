//! Viele Münzen an einer Stelle liegen als Haufen (`objekte/muenzhaufen`), nicht als dichte Reihe. Die Lage
//! der Münzen in der Simulation bleibt; wird eingesammelt, schrumpft der Haufen, und die letzten liegen wieder einzeln.

use k3c_sim::economy::spill::SPILL_ORDER;
use k3c_sim::island::founding::{CASTLE_OFFSET, HEAP_OFFSET};
use k3c_sim::state::World;

use super::buildings::Look;
use super::coin_fountain::coin_pose;
use super::nature::{COIN_LOOK, IDLE, anim_phase};
use super::plan::{Item, Planner, Shape, px, visible};
use super::plan_cost::resource_icon;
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

/// B-1469: so viele Münzen des Startkapitals zeigt der Haufen höchstens; Scheit und Lage (Versatz x, Höhe) des Holzstapels.
const PILE_SHOWN: i64 = 100;
/// B-1563: erster Stapel des Überlaufs rechts der Burg und Abstand der Stapel (Units).
const SPILL_OFFSET: f64 = 6.0;
const SPILL_GAP: f64 = 2.2;
const LOG_LOOK: Look = Look::new("icons/icon-holz", "idle");
const STACK: [(f64, f64); 10] = [
    (-0.9, 0.0),
    (-0.3, 0.0),
    (0.3, 0.0),
    (0.9, 0.0),
    (-0.6, 0.35),
    (0.0, 0.35),
    (0.6, 0.35),
    (-0.3, 0.7),
    (0.3, 0.7),
    (0.0, 1.05),
];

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
                self.piece(COIN_LOOK, x, px(lift), anim_phase(c.x, 8));
            } else if shown {
                rest.push(x); // auch außerhalb des Bilds, sonst hinge die Teilung an der Kamera
            }
        }
        // B-1469: das Startkapital am Platz, Holz als Stapel links
        let right = w.hub_x + HEAP_OFFSET;
        rest.extend((0..w.gold_pile.min(PILE_SHOWN)).map(|i| right + (i % 25) as f64 * 0.04));
        let castle = w.castle.x + CASTLE_OFFSET;
        rest.extend((0..w.castle_gold.min(PILE_SHOWN)).map(|i| castle + (i % 25) as f64 * 0.04));
        self.wood_stack(w, k);
        self.spill_stacks(w, k);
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

    /// B-1469: der Holzstapel des Startkapitals, je 10 Holz ein Scheit (höchstens drei Lagen).
    fn wood_stack(&mut self, w: &World, k: &Camera) {
        let x = w.hub_x - HEAP_OFFSET;
        if w.wood_pile <= 0 || !visible(k, x, 2.0) {
            return;
        }
        let logs = usize::try_from((w.wood_pile + 9) / 10).unwrap_or(0);
        for (i, (dx, y)) in STACK.iter().take(logs).enumerate() {
            self.piece(LOG_LOOK, x + dx, px(*y), anim_phase(x + i as f64, 8));
        }
    }

    /// B-1563, B-1564: was nicht ins Lager passt, liegt rechts neben der Burg als Stapel je Rohstoff, ein Stück je 10.
    fn spill_stacks(&mut self, w: &World, k: &Camera) {
        let mut x = w.castle.x + SPILL_OFFSET;
        for (resource, amount) in SPILL_ORDER.iter().zip(w.spill) {
            if amount <= 0 {
                continue;
            }
            if visible(k, x, 2.0) {
                let pieces = usize::try_from((amount + 9) / 10).unwrap_or(0);
                let icon = Look::new(resource_icon(resource), IDLE);
                for (dx, y) in STACK.iter().take(pieces) {
                    let look = if *resource == "wood" { LOG_LOOK } else { icon };
                    self.piece(look, x + dx, px(*y), 0);
                }
            }
            x += SPILL_GAP;
        }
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
            self.piece(COIN_LOOK, *x, 0.0, anim_phase(*x, 8));
        }
    }
}
