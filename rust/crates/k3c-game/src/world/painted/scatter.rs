//! Streuung: Stücke auf festen Plätzen im Weltraster und die Punktlichter, die sie tragen.

use k3c_data::painted::Row;
use k3c_platform::{Art, Lamp, Paint};

use super::heaven::aside;
use super::lamps::Nearest;
use super::pieces::Drawn;
use super::regions::{backdrop, home};
use super::scenery::Scenery;
use crate::art::Clip;
use crate::art::brush::{Brush, Luck, MID, Place, smooth};
use crate::world::light::torch_flicker;

/// Ab dieser Verschattung gilt der zweite Wert von `chance`.
const DENSE: f32 = 0.05;

/// Ein Platz der Streuung: Stück, Lage, x des Rasterfelds, Deckkraft nach der Verschattung.
struct Spot<'a> {
    clip: Option<&'a Clip>,
    at: Place,
    x: f32,
    fade: f32,
}

/// Größe nach dem Platz unter dem Ufer: In der geteilten Ansicht bleibt weniger.
fn room(b: &Brush, r: &Row) -> f32 {
    let k = ((b.v.bottom - 690.0) / 390.0).clamp(0.4, 1.0);
    r.fit.0 + r.fit.1 * k
}

/// Stück einer Zeile: ein einzelnes ohne Würfeln, sonst eine Spielart.
fn pick<'a>(d: &'a Drawn, l: &mut Luck) -> Option<&'a Clip> {
    if d.row.family.is_empty() {
        d.clips.first()
    } else {
        l.pick(&d.clips)
    }
}

impl Scenery<'_> {
    /// Ob die Stelle nahe an etwas liegt, das der Spieler braucht (Bauplatz, Rohstoff, Portal, Ausgang).
    fn blocked(&self, u: f64, clear: f64) -> bool {
        let i = self.keep.partition_point(|k| *k < u - clear);
        clear > 0.0 && self.keep.get(i).is_some_and(|k| *k <= u + clear)
    }

    /// Ruft `f` für jedes Stück der Zeile im Bild. Die Folge der Würfe ist fest, sonst stünde alles woanders: Wahrscheinlichkeit,
    /// Spielart, Höhe, Größe, Spiegelung; in Gruppen Abstand, Größe, Spiegelung, Spielart.
    fn spots(&self, b: &mut Brush, d: &Drawn, mut f: impl FnMut(&Self, &mut Brush, &Spot)) {
        let r = &d.row;
        let room = room(b, r);
        b.raster(r.seed, r.step, r.scroll, d.margin, |b, x, mut l| {
            let dense = self.dense(b, x);
            let fade = r.fade.map_or(1.0, |s| smooth(s.0, s.1, dense));
            let away = r.over.is_some_and(|v| dense <= v) || r.under.is_some_and(|v| dense > v);
            let fade = fade * r.open.map_or(1.0, |o| aside(self.light, &self.seat, o, x));
            if away || fade <= 0.0 || self.blocked(b.v.units(x), r.clear) {
                return;
            }
            if !r.chunk.is_empty() && !self.places.is(self.sites, b.v.units(x), &r.chunk) {
                return;
            }
            // Eigener Wurf, damit die Folge der anderen gleich bleibt
            let mut own = l;
            if !backdrop(r) && !self.regions.stands(r.mask, home(&b.v, x, r.scroll), own.roll()) {
                return;
            }
            let chance = if dense > DENSE { r.chance.1 } else { r.chance.0 };
            if (r.chance.0 < 1.0 || r.chance.1 < 1.0) && !l.chance(chance) {
                return;
            }
            let [lean, speed, shift] = r.sway;
            let sway = if lean == 0.0 {
                0.0
            } else {
                lean * (self.clock * speed + x * shift).sin()
            };
            let size = |l: &mut Luck| {
                let s = r.size;
                room * if s.0 < s.1 { l.between(s.0, s.1) } else { s.0 }
            };
            let height = r.height();
            if let Some(g) = r.group {
                for i in 0..g.count {
                    #[allow(clippy::cast_precision_loss)]
                    let off = (i as f32 - (g.count - 1) as f32 / 2.0) * l.between(g.spread.0, g.spread.1);
                    let at = Place::new(x + off, Self::level(b, r, height.0))
                        .sized(size(&mut l))
                        .flipped(r.flip && l.chance(0.5))
                        .leaning(sway);
                    let clip = pick(d, &mut l);
                    f(self, b, &Spot { clip, at, x, fade });
                }
                return;
            }
            let clip = pick(d, &mut l);
            let y = if height.0 < height.1 {
                l.between(height.0, height.1)
            } else {
                height.0
            };
            let at = Place::new(x, Self::level(b, r, y))
                .sized(size(&mut l))
                .flipped(r.flip && l.chance(0.5))
                .leaning(sway);
            f(self, b, &Spot { clip, at, x, fade });
        });
    }

    pub(super) fn scatter(&self, b: &mut Brush, d: &Drawn) {
        let own = self.sky.source.strength;
        self.spots(b, d, |s, b, spot| {
            let second = d.also.as_deref().and_then(|a| Some((a, a.clips.first()?)));
            for (d, clip) in spot.clip.map(|c| (d, c)).into_iter().chain(second) {
                let mut paint = s.paint(b, &d.row, spot.x, own);
                paint.alpha *= spot.fade;
                s.stamp(b, &d.row, clip, spot.at, &paint);
            }
            let wood = spot.clip.and_then(|c| d.clips.iter().position(|k| std::ptr::eq(k, c)));
            if let Some(wood) = wood.and_then(|i| d.second.get(i)) {
                let trunk = Paint {
                    alpha: s.paint(b, &d.row, spot.x, own).alpha * spot.fade,
                    ..Paint::new(Art::Trunk)
                };
                b.stamp(wood, 0, spot.at, &trunk);
            }
        });
    }

    /// Sammelt die Punktlichter einer Zeile.
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    pub(super) fn lights(&self, b: &mut Brush, d: &Drawn, out: &mut Nearest) {
        let Some(l) = d.row.lamp else {
            return;
        };
        self.spots(b, d, |s, b, spot| {
            let side = if spot.at.flip { -l.dx } else { l.dx };
            let (x, y) = (spot.at.x + side * spot.at.k, spot.at.y + l.dy * spot.at.k);
            if x < b.v.left - l.radius || x > b.v.right + l.radius {
                return;
            }
            let n = b.v.units(spot.x).abs() as usize;
            let k = l.k * (1.0 - l.flicker * (1.0 - torch_flicker(s.seat.clock, n) as f32));
            let (px, py) = b.v.at(x, y);
            let lamp = Lamp {
                x: px,
                y: py,
                r: l.radius * b.v.s,
                k: k * spot.fade,
                color: l.color,
            };
            out.offer((x - MID).abs(), lamp);
        });
    }
}

#[cfg(test)]
#[path = "scatter_tests.rs"]
mod scatter_tests;
