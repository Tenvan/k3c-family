//! Wald, Boden, Ufer und Vordergrund der gemalten Welt, von hinten nach vorn in vier Zügen: Waldtiefe, Waldrand, große Bäume,
//! nach den Figuren Strahlen, Ufer, Wasser und dunkler Vordergrund.

use k3c_platform::{Art, Paint, Rgb};
use k3c_sim::state::World as SimWorld;

use super::pieces::Pieces;
use super::woods::{Row, Tree, Woods};
use crate::art::brush::{Brush, Luck, Place, WALK, smooth};

const LEAF: u32 = 6;
const GRASS: u32 = 10;
/// Gehlinien der Baumreihen.
const DEEP_Y: f32 = 606.0;
const MID_Y: f32 = 612.0;
const FRONT_Y: f32 = 630.0;
/// Tiefste Mitte einer Krone, wenn die Ansicht höher reicht als die Stämme.
const CROWN_Y: f32 = 78.0;

/// Laub mit Farbreihe, Tiefe im Wald und Helligkeit.
fn leaf(ramp: u32, haze: f32, light: f32, cover: f32) -> Paint {
    Paint {
        ramp,
        haze,
        light,
        cover,
        ..Paint::new(Art::Leaf)
    }
}

fn trunk(haze: f32, strength: f32, cover: f32) -> Paint {
    Paint {
        haze,
        strength,
        cover,
        ..Paint::new(Art::Trunk)
    }
}

/// Lichtstrahlen: Deckkraft, Verdunklung dazwischen, Anteil der Bahnen über das Tal.
fn rays(alpha: f32, haze: f32, strength: f32) -> Paint {
    Paint {
        alpha,
        haze,
        strength,
        ..Paint::new(Art::Rays)
    }
}

fn wood_mist(alpha: f32) -> Paint {
    Paint {
        alpha,
        haze: 1.0,
        ..Paint::new(Art::Fog)
    }
}

/// Alles, was die Züge gemeinsam brauchen.
pub struct Scenery<'a> {
    pub p: &'a Pieces,
    pub woods: &'a Woods,
    pub wd: &'a SimWorld,
    pub clock: f32,
    /// Umgebungslicht für Blüten und Beeren.
    pub ambient: Rgb,
}

impl Scenery<'_> {
    /// Helligkeit des Laubs am x: außen am Waldrand hell, innen gedämpft.
    fn glow(&self, b: &Brush, x: f32) -> f32 {
        0.66 + 0.42 * self.woods.light(b.v.units(x))
    }

    fn dense(&self, b: &Brush, x: f32) -> f32 {
        self.woods.at(b.v.units(x))
    }

    /// Zeichnet einen Baum der Reihe: Stamm, dazu `crown` = Krone (Ort über der Oberkante, Deckkraft der Verdeckung).
    fn bole(&self, b: &mut Brush, t: &Tree, y: f32, paint: Paint) -> Place {
        let mut l = t.luck;
        let list = match t.row {
            Row::Front => &self.p.front,
            Row::Mid => &self.p.mid,
            _ => &self.p.deep,
        };
        let at = Place::new(b.v.x(t.units), y)
            .sized(l.between(1.0, 1.12))
            .flipped(l.chance(0.5))
            .leaning(t.lean);
        if let Some(c) = l.pick(list) {
            let paint = Paint {
                alpha: t.alpha,
                ..paint
            };
            b.stamp(c, 0, at, &paint);
        }
        at
    }

    /// Krone eines Baums unter der sichtbaren Oberkante; kippt mit dem Stamm.
    fn crown(&self, b: &mut Brush, t: &Tree, at: Place, base: f32, paint: Paint) {
        let mut l = Luck::of(23, t.luck_key());
        let list = if t.row == Row::Deep {
            &self.p.deep_crowns
        } else {
            &self.p.crowns
        };
        // Stämme enden bei y = 139: Die Krone hängt am oberen Rand, höchstens aber dort, wo sie das Ende noch deckt
        let up = at.y - (b.v.top - 20.0).max(CROWN_Y) - base - l.between(-22.0, 26.0);
        let (sin, cos) = t.lean.sin_cos();
        let place = Place::new(at.x + sin * up + l.between(-46.0, 46.0), at.y - cos * up)
            .sized(l.between(0.86, 1.1))
            .flipped(l.chance(0.5))
            .leaning(t.lean + 0.006 * (self.clock * 0.7 + at.x * 0.01).sin());
        if let Some(c) = l.pick(list) {
            let paint = Paint {
                alpha: t.alpha,
                ..paint
            };
            b.stamp(c, 0, place, &paint);
        }
    }

    fn row(&self, b: &mut Brush, want: Row, mut f: impl FnMut(&Self, &mut Brush, &Tree)) {
        let v = b.v;
        self.woods.each_tree(self.wd, &v, |t| {
            if t.row == want {
                f(self, b, &t);
            }
        });
    }

    /// Waldtiefe: Waldgrund, ferne und mittlere Stämme mit Kronen, Dunst und die ersten Strahlen.
    pub fn depths(&self, b: &mut Brush) {
        let ground = Paint {
            alpha: 0.9,
            ..Paint::new(Art::Depths)
        };
        b.whole(None, &ground);
        self.row(b, Row::Deep, |s, b, t| {
            s.bole(b, t, DEEP_Y, trunk(0.66, 0.5, 0.7));
        });
        self.row(b, Row::Deep, |s, b, t| {
            let at = Place::new(b.v.x(t.units), DEEP_Y);
            s.crown(b, t, at, 4.0, leaf(LEAF, 0.6, 0.8, 0.3));
        });
        b.strip(&self.p.fog, (0.9, self.clock * 4.0), (680.0, 1.6), &wood_mist(0.5));
        b.whole(None, &rays(1.0, 0.1, 0.0));
        b.raster(31, 84.0, 1.0, 120.0, |b, x, mut l| {
            if self.dense(b, x) > 0.4
                && let Some(c) = l.pick(&self.p.bushes)
            {
                let at = Place::new(x, 608.0).sized(l.between(0.8, 1.1)).flipped(l.chance(0.5));
                b.stamp(c, 0, at, &leaf(LEAF, 0.45, 0.8, 0.0));
            }
        });
        self.row(b, Row::Mid, |s, b, t| {
            s.bole(b, t, MID_Y, trunk(0.32, 0.9, 1.0));
        });
        self.row(b, Row::Mid, |s, b, t| {
            let at = Place::new(b.v.x(t.units), MID_Y);
            s.crown(b, t, at, -8.0, leaf(LEAF, 0.28, s.glow(b, at.x), 0.5));
        });
        b.strip(
            &self.p.fog,
            (1.0, 900.0 - self.clock * 6.0),
            (650.0, 1.1),
            &wood_mist(0.45),
        );
        b.whole(None, &rays(0.7, 0.1, 1.0));
    }

    /// Wiese, Büsche, Tannen und einzelne Bäume am Waldrand.
    pub fn edge(&self, b: &mut Brush) {
        let meadow = Paint {
            haze: 0.4,
            ..Paint::new(Art::Grass)
        };
        b.strip(&self.p.meadow, (1.0, 0.0), (WALK, 1.0), &meadow);
        b.raster(57, 900.0, 1.0, 260.0, |b, x, mut l| {
            if self.dense(b, x) > 0.12 || !l.chance(0.5) {
                return;
            }
            for i in 0..3 {
                let at = Place::new(x + (i as f32 - 1.0) * l.between(44.0, 80.0), 624.0)
                    .sized(l.between(0.62, 0.95))
                    .flipped(l.chance(0.5));
                if let Some(c) = l.pick(&self.p.firs) {
                    b.stamp(c, 0, at, &leaf(LEAF, 0.0, 0.92, 0.6));
                }
            }
        });
        b.raster(61, 270.0, 1.0, 120.0, |b, x, mut l| {
            let d = self.dense(b, x);
            if l.chance(if d > 0.05 { 0.5 } else { 0.16 })
                && let Some(c) = l.pick(&self.p.bushes)
            {
                b.stamp(
                    c,
                    0,
                    Place::new(x, 627.0).flipped(l.chance(0.5)),
                    &leaf(LEAF, 0.0, self.glow(b, x), 0.0),
                );
            }
        });
        self.row(b, Row::Lone, |s, b, t| s.lone(b, t));
    }

    /// Einzelner Laubbaum: Laub mit Stamm, darüber das helle Holz.
    fn lone(&self, b: &mut Brush, t: &Tree) {
        let mut l = t.luck;
        let at = Place::new(b.v.x(t.units), 627.0)
            .sized(l.between(0.9, 1.12))
            .flipped(l.chance(0.5))
            .leaning(t.lean);
        if let Some(tree) = l.pick(&self.p.broadleaf) {
            let green = Paint {
                alpha: t.alpha,
                ..leaf(LEAF, 0.0, 1.0, 0.8)
            };
            b.stamp(&tree.leaf, 0, at, &green);
            let wood = Paint {
                alpha: t.alpha,
                ..trunk(0.0, 1.0, 0.0)
            };
            b.stamp(&tree.wood, 0, at, &wood);
        }
    }

    /// Große Bäume dicht hinter dem Weg, Farn und Wurzelgras.
    pub fn front(&self, b: &mut Brush) {
        self.row(b, Row::Front, |s, b, t| {
            let at = s.bole(b, t, FRONT_Y, trunk(0.0, 1.0, 1.0));
            let mut l = Luck::of(37, t.luck_key());
            if let Some(c) = l.pick(&s.p.roots) {
                let grass = Paint {
                    alpha: t.alpha,
                    ..Paint::new(Art::Grass)
                };
                b.stamp(c, 0, Place::new(at.x, FRONT_Y).flipped(l.chance(0.5)), &grass);
            }
        });
        self.row(b, Row::Front, |s, b, t| {
            let at = Place::new(b.v.x(t.units), FRONT_Y);
            s.crown(b, t, at, -14.0, leaf(LEAF, 0.0, s.glow(b, at.x), 0.8));
        });
        b.raster(67, 138.0, 1.0, 80.0, |b, x, mut l| {
            if self.dense(b, x) > 0.3
                && l.chance(0.6)
                && let Some(c) = l.pick(&self.p.ferns)
            {
                b.stamp(
                    c,
                    0,
                    Place::new(x, 632.0).flipped(l.chance(0.5)),
                    &leaf(GRASS, 0.0, self.glow(b, x), 0.0),
                );
            }
        });
        self.flowers(b);
    }

    /// Blumenstreifen im Freien, am Tag bunt, nachts im Umgebungslicht.
    fn flowers(&self, b: &mut Brush) {
        b.raster(71, 1500.0, 1.0, 500.0, |b, x, mut l| {
            if self.dense(b, x) > 0.1 || !l.chance(0.6) {
                return;
            }
            let at = Place::new(x, 630.0).flipped(l.chance(0.5));
            b.stamp(&self.p.flowers, 0, at, &Paint::new(Art::Grass));
            let bloom = Paint {
                tint: self.ambient,
                ..Paint::new(Art::Color)
            };
            b.stamp(&self.p.blossoms, 0, at, &bloom);
        });
    }

    /// Nach den Figuren: Strahlen davor, Ufer mit Gras, Wasser mit Spiegelbild, dunkler Vordergrund.
    pub fn shore(&self, b: &mut Brush) {
        b.whole(None, &rays(0.62, 0.05, 0.0));
        self.bank(b);
        b.dst.water(self.p.water.tex);
        self.bank(b);
        self.foreground(b);
    }

    fn bank(&self, b: &mut Brush) {
        b.strip(&self.p.bank, (1.0, 0.0), (WALK, 1.0), &Paint::new(Art::Bank));
        b.strip(&self.p.sward, (1.0, 0.0), (WALK, 1.0), &Paint::new(Art::Grass));
        b.raster(73, 150.0, 1.0, 60.0, |b, x, mut l| {
            if l.chance(0.75)
                && let Some(c) = l.pick(&self.p.tufts)
            {
                b.stamp(
                    c,
                    0,
                    Place::new(x, 632.0).flipped(l.chance(0.5)),
                    &Paint::new(Art::Grass),
                );
            }
        });
        b.raster(79, 340.0, 1.0, 80.0, |b, x, mut l| {
            if l.chance(0.6)
                && let Some(c) = l.pick(&self.p.reeds)
            {
                let sway = 0.025 * (self.clock * 1.1 + x * 0.013).sin();
                let at = Place::new(x, l.between(694.0, 704.0))
                    .flipped(l.chance(0.5))
                    .leaning(sway);
                b.stamp(c, 0, at, &Paint::new(Art::Grass));
            }
        });
    }

    /// Schilf am unteren Rand und Äste von oben, dunkel und schneller als der Boden.
    fn foreground(&self, b: &mut Brush) {
        let dark = Paint::new(Art::Front);
        let (bottom, top) = (b.v.bottom, b.v.top);
        // In der geteilten Ansicht bleibt weniger Platz unter dem Ufer
        let k = ((bottom - 690.0) / 390.0).clamp(0.4, 1.0);
        b.raster(83, 1150.0, 1.3, 420.0, |b, x, mut l| {
            let sway = 0.016 * (self.clock * 0.8 + x * 0.004).sin();
            if let Some(c) = l.pick(&self.p.near_reeds) {
                let at = Place::new(x, bottom + 8.0)
                    .sized(k * l.between(0.8, 1.0))
                    .flipped(l.chance(0.5));
                b.stamp(c, 0, at.leaning(sway), &dark);
            }
        });
        b.raster(89, 2300.0, 1.45, 560.0, |b, x, mut l| {
            let d = smooth(0.3, 0.6, self.dense(b, x));
            if d > 0.0
                && let Some(c) = l.pick(&self.p.boughs)
            {
                let paint = Paint { alpha: d, ..dark };
                let at = Place::new(x, top + 16.0).sized(0.6 + 0.4 * k).flipped(l.chance(0.5));
                b.stamp(c, 0, at.leaning(0.012 * (self.clock * 0.6 + x * 0.002).sin()), &paint);
            }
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
