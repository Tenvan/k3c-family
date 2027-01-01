//! Bäume der Simulation im Bild: Stämme und Kronen der drei Waldreihen, einzelne Bäume im Freien (Bestand: `woods.rs`).

use k3c_platform::{Art, Paint};

use super::pieces::Drawn;
use super::scenery::Scenery;
use super::woods::Tree;
use crate::art::brush::{Brush, Luck, Place};

/// Tiefste Mitte einer Krone, wenn die Ansicht höher reicht als die Stämme.
const CROWN_Y: f32 = 78.0;
/// Zufallszahl, nach der ein Baum am Rand zweier Gegenden zu einer gehört.
const GROVE: u32 = 0x6_0B_E5;

impl Scenery<'_> {
    /// Ruft `f` für die Bäume einer Reihe, die in der Gegend der Zeile stehen.
    fn stand(&self, b: &mut Brush, d: &Drawn, mut f: impl FnMut(&mut Brush, &Tree)) {
        let v = b.v;
        self.cover.woods.each_tree(self.wd, &v, |t| {
            let roll = Luck::of(GROVE, t.luck_key()).roll();
            if t.row == d.row.row && self.regions.stands(d.row.mask, t.units, roll) {
                f(b, &t);
            }
        });
    }

    /// Stämme einer Reihe, dazu das Gras an ihrem Fuß.
    pub(super) fn stems(&self, b: &mut Brush, d: &Drawn) {
        let y = d.row.height().0;
        self.stand(b, d, |b, t| {
            let mut l = t.luck;
            let at = Place::new(b.v.x(t.units), y)
                .sized(l.between(1.0, 1.12))
                .flipped(l.chance(0.5))
                .leaning(t.lean);
            if let Some(c) = l.pick(&d.clips) {
                let mut paint = self.paint(b, &d.row, at.x, 1.0);
                paint.alpha = t.alpha;
                b.stamp(c, 0, at, &paint);
            }
            let mut l = Luck::of(37, t.luck_key());
            if let Some(c) = l.pick(&d.second) {
                let grass = Paint {
                    alpha: t.alpha,
                    ..Paint::new(Art::Grass)
                };
                b.stamp(c, 0, Place::new(at.x, y).flipped(l.chance(0.5)), &grass);
            }
        });
    }

    /// Kronen einer Reihe unter der sichtbaren Oberkante; sie kippen mit dem Stamm.
    pub(super) fn crowns(&self, b: &mut Brush, d: &Drawn) {
        let y = d.row.height().0;
        self.stand(b, d, |b, t| {
            let mut l = Luck::of(23, t.luck_key());
            let x = b.v.x(t.units);
            // Stämme enden bei y = 139: Die Krone hängt am oberen Rand, höchstens aber dort, wo sie das Ende noch deckt
            let up = y - (b.v.top - 20.0).max(CROWN_Y) - d.row.base - l.between(-22.0, 26.0);
            let (sin, cos) = t.lean.sin_cos();
            let at = Place::new(x + sin * up + l.between(-46.0, 46.0), y - cos * up)
                .sized(l.between(0.86, 1.1))
                .flipped(l.chance(0.5))
                .leaning(t.lean + 0.006 * (self.clock * 0.7 + x * 0.01).sin());
            if let Some(c) = l.pick(&d.clips) {
                let mut paint = self.paint(b, &d.row, x, 1.0);
                paint.alpha = t.alpha;
                b.stamp(c, 0, at, &paint);
            }
        });
    }

    /// Einzelner Laubbaum: Laub mit Stamm, darüber das helle Holz.
    pub(super) fn lone(&self, b: &mut Brush, d: &Drawn) {
        let y = d.row.height().0;
        self.stand(b, d, |b, t| {
            let mut l = t.luck;
            let at = Place::new(b.v.x(t.units), y)
                .sized(l.between(0.9, 1.12))
                .flipped(l.chance(0.5))
                .leaning(t.lean);
            #[allow(
                clippy::cast_possible_truncation,
                clippy::cast_precision_loss,
                clippy::cast_sign_loss
            )]
            let i = ((l.roll() * d.clips.len() as f32) as usize).min(d.clips.len().saturating_sub(1));
            let (Some(leaf), Some(wood)) = (d.clips.get(i), d.second.get(i)) else {
                return;
            };
            let mut green = self.paint(b, &d.row, at.x, 1.0);
            green.alpha = t.alpha;
            b.stamp(leaf, 0, at, &green);
            let trunk = Paint {
                alpha: t.alpha,
                ..Paint::new(Art::Trunk)
            };
            b.stamp(wood, 0, at, &trunk);
        });
    }
}

impl Tree {
    /// Schlüssel für weiteres Glück dieses Baums.
    #[allow(clippy::cast_possible_truncation)]
    fn luck_key(&self) -> i64 {
        (self.units * 64.0) as i64
    }
}
