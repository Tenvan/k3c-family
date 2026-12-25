//! Gemalte Flut: Der Fluss tritt über die Ufer (Wasserstand: `tide.rs`). Vor den Figuren ist es der Fluss selbst: Seine
//! Wasserlinie steigt je Stelle (`Surge` in der Szene, `water.wgsl`), er deckt Böschung und Weg bis über die Füße und
//! spiegelt dort. Hinter den Figuren bleibt nur ein schmaler Streifen bis zur Uferlinie auf der Wiese; seine Blätter sind
//! farblos (`tools/paint/assets/things-worlds/flood.ts`), die Farbe kommt je Stelle aus der Tafel der Stunde. Dazu kommen
//! Schaum am Ufer, Grashalme im Seichten und Kräuseln um alles, was im Wasser steht.
//!
//! Die Streifen bestehen aus Spalten von einer halben Unit, schräg geschnitten: So folgen sie dem Ufer ohne Stufen.

use k3c_platform::{Affine, Art, Paint, Rect, Rgb, SURGE, SURGE_STEPS, Surge};
use k3c_sim::state::World as SimWorld;

use super::scenery::Scenery;
use super::tide::{EDGE, Level, REST, Tide};
use crate::art::brush::{Brush, Place, UNIT, View, WALK, smooth};
use crate::art::{Clip, Painted};

const SHEET: &str = "effekte/flut-welle";
const SPLASH: &str = "effekte/flut-gischt";
/// Mittlerer Ton der gemalten Fläche (`TON` im Maler).
const TONE: f32 = 0.62;
/// Breite einer Spalte in Units.
const STEP: f64 = 0.5;
/// Farbreihe der Tafel: Licht zwischen den Stämmen.
const DEPTHS: usize = 5;
/// Zug von Fläche und Schaum in Punkten je Sekunde.
const DRIFT: (f64, f64) = (9.0, -5.0);
/// Überlappung des hinteren Streifens mit dem Fluss, und ab wann die Uferkante ganz im Wasser liegt.
const UNDER: f32 = 24.0;
const DROWNED: f32 = REST - 30.0;
/// Schaum an der Kante der Sperre: so viele Wirbel von der Wiese bis zum Bett, dazu so viele Fäden im Gefälle.
const BRINK: u16 = 15;
const CRESTS: u16 = 5;
/// Halber Abstand der Beinpaare eines Reittiers in Units.
const HOOVES: f64 = 0.62;

/// Blätter und Stand der Flut für ein Bild.
pub(super) struct Flood<'a> {
    art: &'a Painted,
    tide: Tide,
    clock: f64,
}

/// Spalte im Bild: linke Kante in Punkten und in Units, Stand links und rechts, Farbe des Wassers dort.
struct Column {
    x: f32,
    units: f64,
    ends: [Level; 2],
    color: Rgb,
}

fn mix(a: Rgb, b: Rgb, t: f32) -> Rgb {
    [0, 1, 2].map(|i| a[i] + (b[i] - a[i]) * t)
}

fn colored(tint: Rgb, alpha: f32) -> Paint {
    Paint {
        tint,
        alpha,
        ..Paint::new(Art::Color)
    }
}

/// Wo die Uferlinie im Fluss liegt, ist nichts zu malen.
fn shown(l: &Level) -> f32 {
    1.0 - smooth(REST - 26.0, REST - 3.0, l.shore)
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
impl<'a> Flood<'a> {
    /// Die Flut der Stufe; `None` ohne Hochwasser.
    pub fn of(art: &'a Painted, wd: &SimWorld, clock: f64) -> Option<Flood<'a>> {
        let tide = Tide::of(wd)?;
        Some(Flood { art, tide, clock })
    }

    /// Stand samt Buchten und kleinen Wellen; sie wandern langsam und verschwinden, wo das Wasser endet.
    fn level(&self, u: f64) -> Level {
        let (l, t) = (self.tide.at(u), self.clock);
        let bay = 4.0 * (u * 0.8).sin() + 1.8 * (u * 1.9 + 1.0).sin();
        let wave = 1.3 * (u * 1.7 - t * 1.1).sin() + 0.6 * (u * 3.9 + t * 1.6).sin() + 1.6 * (t * 0.55 + u * 0.2).sin();
        Level {
            shore: l.shore + (bay + wave) as f32 * shown(&l),
            depth: l.depth + 0.4 * wave as f32 * (l.depth / 6.0).min(1.0),
            ..l
        }
    }

    /// Farbe des Flusses an der Stelle `u`: was sich dort spiegelt, dazu das Wasser der Stunde; tiefes Wasser ist dunkler.
    fn color(&self, s: &Scenery, u: f64, deep: f32) -> Rgb {
        let p = &s.sky.palette;
        let ramp = &p.ramps[DEPTHS];
        let open = 1.0 - s.cover.at(u);
        let bright = 0.4 + 0.4 * s.cover.light(u) + 0.9 * open;
        let base = if bright < 1.0 {
            mix(ramp[0], ramp[1], bright)
        } else {
            mix(ramp[1], ramp[2], bright - 1.0)
        };
        mix(mix(base, p.water, 0.3), p.haze, 0.4 * open).map(|c| c * (0.92 - 0.2 * deep))
    }

    /// Ruft `f` für jede Spalte im Bild, in der Wasser über dem Bett steht.
    fn columns(&self, b: &mut Brush, s: &Scenery, mut f: impl FnMut(&mut Brush, &Column)) {
        let first = (b.v.units(b.v.left) / STEP).floor();
        let last = (b.v.units(b.v.right) / STEP).ceil();
        let mut at = self.level(first * STEP);
        let mut i = first;
        while i < last {
            let units = i * STEP;
            let next = self.level(units + STEP);
            if shown(&at).max(shown(&next)) > 0.0 {
                let color = self.color(s, units + STEP / 2.0, at.deep);
                let x = b.v.x(units);
                f(
                    b,
                    &Column {
                        x,
                        units,
                        ends: [at, next],
                        color,
                    },
                );
            }
            at = next;
            i += 1.0;
        }
    }

    /// Hub der Wasserlinie für die Szene: im Seichten bis zur Uferlinie, im Tiefen bis zur Höhe an den Beinen.
    pub fn surge(&self, v: &View) -> Surge {
        let step = f64::from((v.right - v.left) / SURGE_STEPS / UNIT);
        let first = ((v.units(v.left) / step).floor() - 1.0) * step;
        Surge {
            x: v.x(first),
            lift: std::array::from_fn::<f32, SURGE, _>(|i| REST - front(&self.level(first + step * i as f64))),
        }
    }

    /// Hinter den Figuren: schmaler Streifen von der Uferlinie auf der Wiese bis unter die Kante des Flusses davor.
    pub fn behind(&self, b: &mut Brush, s: &Scenery) {
        let (Some(body), Some(rim)) = (self.sheet("vorn"), self.sheet("hinten")) else {
            return;
        };
        let light = self.foam(s);
        self.columns(b, s, |b, c| {
            let tops = c.ends.map(|l| l.shore);
            let end = front(&c.ends[0]).min(front(&c.ends[1])) + UNDER;
            if tops[0].min(tops[1]) < WALK {
                let paint = colored(c.color.map(|v| v / TONE), 1.0);
                ribbon(b, body, c, tops, end, DRIFT.0 * self.clock, &paint);
                ribbon(b, rim, c, tops, end, DRIFT.1 * self.clock, &colored(light, 0.75));
            }
        });
    }

    /// Deckung der Uferkante über dem Fluss: Sie versinkt, während er im Bett steigt. (Ein Ausschnitt an der Wasserlinie ginge
    /// nicht: Das Bild ordnet nach Ausschnitten und fiele aus der Szene.)
    pub fn bank(&self) -> f32 {
        smooth(DROWNED, REST - 1.0, self.tide.low())
    }

    /// Auf dem Wasser: Schaum am Ufer, Halme im Seichten, Kräuseln um alles, was darin steht.
    pub fn surface(&self, b: &mut Brush, s: &Scenery) {
        let Some(rim) = self.sheet("hinten") else { return };
        let light = self.foam(s);
        self.columns(b, s, |b, c| {
            // Auf der Wiese liegt der Saum hinter den Figuren, auf Weg und Böschung davor
            let near = smooth(WALK - 5.0, WALK + 6.0, c.ends[0].shore) * shown(&c.ends[0]);
            if near > 0.0 {
                let shore = c.ends.map(|l| l.shore);
                ribbon(
                    b,
                    rim,
                    c,
                    shore,
                    f32::MAX,
                    DRIFT.1 * self.clock,
                    &colored(light, 0.85 * near),
                );
            }
        });
        self.tufts(b, s);
        self.brink(b, s);
        self.legs(b, s);
    }

    fn sheet(&self, anim: &str) -> Option<&'a Clip> {
        self.clip(SHEET, anim)
    }

    /// Ein Blatt der Flut; fehlt es, bleibt nur seine Stelle leer.
    fn clip(&self, id: &str, anim: &str) -> Option<&'a Clip> {
        let clip = self.art.clip(id, anim);
        #[cfg(test)]
        if clip.is_none() {
            crate::art::asked::lack(id, anim);
        }
        clip
    }

    /// Farbe des Schaums: Glanz der Stunde, im Dunst gebrochen.
    fn foam(&self, s: &Scenery) -> Rgb {
        let p = &s.sky.palette;
        mix(p.haze, p.glint, 0.45).map(|c| c * (1.0 - 0.52 * s.sky.night))
    }

    /// Die Kante der Sperre: Das Wasser bricht über das Gefälle in die Tiefe, der Schaum läuft als Band von der Wiese bis ins
    /// Bett. So sieht man, wo der Weg endet.
    fn brink(&self, b: &mut Brush, s: &Scenery) {
        let (Some(rim), Some(spray)) = (self.sheet("hinten"), self.clip(SPLASH, "lauf")) else {
            return;
        };
        // Heller als der übrige Schaum: Auch nachts muss die Grenze auffallen
        let p = &s.sky.palette;
        let light = mix(p.haze, p.glint, 0.8).map(|c| c * (1.0 - 0.12 * s.sky.night));
        for (edge, side, over) in self.tide.edges().filter(|(_, _, over)| *over > 0.0) {
            let steps = (EDGE / STEP).ceil() as i32 + 1;
            for i in 0..steps {
                let units = ((edge / STEP).floor() + f64::from(i) * side) * STEP;
                let ends = [self.level(units), self.level(units + STEP)];
                let (x, color) = (b.v.x(units), light);
                let c = Column { x, units, ends, color };
                for n in 0..CRESTS {
                    let down = 7.0 * f32::from(n);
                    let tops = [front(&ends[0]) + down, front(&ends[1]) + down];
                    let paint = colored(light, over * (1.0 - 0.15 * f32::from(n)));
                    ribbon(
                        b,
                        rim,
                        &c,
                        tops,
                        f32::MAX,
                        DRIFT.1 * 4.0 * self.clock + f64::from(n) * 131.0,
                        &paint,
                    );
                }
            }
            for i in 0..BRINK {
                let t = f32::from(i) / f32::from(BRINK - 1);
                let sway = 0.35 * (self.clock * 0.9 + f64::from(i) * 1.7).sin() + 0.25 * (f64::from(i) * 2.9).sin();
                let units = edge + side * (0.45 * EDGE + sway);
                let top = front(&self.level(units));
                let at = Place::new(b.v.x(units), top + 3.0 + (REST - top) * t).sized(0.85 + 0.75 * t);
                b.stamp(
                    spray,
                    spray.at(self.clock + f64::from(i) * 0.31),
                    at,
                    &colored(light, over * (1.0 - 0.4 * t)),
                );
            }
        }
    }

    /// Büschel, deren Spitzen aus dem seichten Wasser ragen; der versunkene Fuß wird nicht gezeichnet.
    fn tufts(&self, b: &mut Brush, s: &Scenery) {
        let Some(ring) = self.clip(SPLASH, "idle") else {
            return;
        };
        let foam = self.foam(s);
        b.raster(97, 21.0, 1.0, 40.0, |b, x, mut luck| {
            let l = self.level(b.v.units(x));
            let id = luck.pick(&[
                "landschaft/bueschel-1",
                "landschaft/bueschel-2",
                "landschaft/bueschel-3",
            ]);
            let Some(c) = id.and_then(|id| self.art.still(id)) else {
                return;
            };
            let (down, size, keep) = (luck.roll(), luck.between(1.0, 1.9), luck.between(0.55, 0.85));
            // Seicht dicht, zum tiefen Teil hin verschwinden sie
            let shallow = smooth(REST - 24.0, REST - 50.0, l.shore) * (1.0 - smooth(9.0, 17.0, l.depth));
            if luck.roll() > 0.85 * shallow {
                return;
            }
            let top = front(&l) + 7.0;
            let at = Place::new(x, top + down * down * (REST + 6.0 - top).max(0.0)).sized(size);
            let paint = Paint {
                light: s.cover.light(b.v.units(x)) * 0.4 + 0.66,
                ..Paint::new(Art::Grass)
            };
            dipped(b, &c, at, keep, &paint);
            b.stamp(
                ring,
                ring.at(self.clock + f64::from(x)),
                at.sized(0.4),
                &colored(foam, 0.5),
            );
        });
    }

    /// Kräuseln und Spritzer an den Beinen aller, die im Wasser stehen.
    fn legs(&self, b: &mut Brush, s: &Scenery) {
        let (Some(ring), Some(spray)) = (self.clip(SPLASH, "idle"), self.clip(SPLASH, "lauf")) else {
            return;
        };
        let foam = self.foam(s);
        each_leg(s.wd, |u, size, walks| {
            let l = self.level(u);
            let k = smooth(0.5, 5.0, l.depth);
            if k <= 0.0 {
                return;
            }
            // Im tiefen Teil spritzt es höher: Dort gilt die Regel
            let at = Place::new(b.v.x(u), WALK - l.depth + 2.0).sized(size * (0.6 + 0.4 * l.deep));
            let clock = self.clock + u * 0.37;
            b.stamp(ring, ring.at(clock), at, &colored(foam, 0.9 * k));
            if walks {
                b.stamp(spray, spray.at(clock), at, &colored(foam, k));
            }
        });
    }
}

/// Kante des Flusses vor den Figuren: die Höhe an den Beinen, im Seichten die Uferlinie.
fn front(l: &Level) -> f32 {
    l.shore.max(WALK - l.depth)
}

/// Ruft `f` mit Welt-x, Größe und Gang für jedes Beinpaar am Boden: Reittiere haben zwei.
fn each_leg(w: &SimWorld, mut f: impl FnMut(f64, f32, bool)) {
    for p in &w.players {
        let walks = p.vx.abs() > 0.05;
        for side in [-HOOVES, HOOVES] {
            f(p.x + side, 1.0, walks);
        }
    }
    for t in &w.troops {
        f(t.x, 0.72, (t.target_x - t.x).abs() > 0.1);
    }
    for e in w
        .enemies
        .iter()
        .filter(|e| !e.traits.iter().any(|t| t == "ignoresWalls"))
    {
        f(e.x, 0.8, true);
    }
}

/// Stück ohne seinen unteren Teil: `keep` = Anteil der Höhe, der aus dem Wasser ragt; er steht auf `at`.
fn dipped(b: &mut Brush, c: &Clip, at: Place, keep: f32, p: &Paint) {
    let k = at.k * UNIT / c.density;
    let tall = c.foot.1.min(c.h) * keep;
    let (tx, ty) = b.v.at(at.x - c.foot.0 * k, at.y - tall * k);
    let s = k * b.v.s;
    let tf = Affine {
        a: s,
        d: s,
        tx,
        ty,
        ..Affine::IDENTITY
    };
    let src = c.src(0);
    b.dst.paint(Some(c.tex), Rect::new(src.x, src.y, src.w, tall), tf, p);
}

/// Spalte `c` aus dem umlaufenden Blatt: Seine Bezugslinie folgt `tops` (links, rechts), unter `end` wird es abgeschnitten.
/// Läuft das Blatt in der Spalte um, sind es zwei Teile.
#[allow(clippy::cast_possible_truncation)]
fn ribbon(b: &mut Brush, clip: &Clip, c: &Column, tops: [f32; 2], end: f32, drift: f64, p: &Paint) {
    let (k, width) = (UNIT / clip.density, STEP as f32 * UNIT);
    let (wide, slope) = (clip.w * k, (tops[1] - tops[0]) / width);
    let tall = (clip.h * k).min(end - tops[0].min(tops[1]) + clip.foot.1 * k);
    if p.alpha <= 0.0 || wide < width || tall <= 0.0 {
        return;
    }
    let from = (c.units * f64::from(UNIT) - drift).rem_euclid(f64::from(wide)) as f32;
    let (src, s) = (clip.src(0), b.v.s);
    let split = (wide - from).min(width);
    for (at, u, part) in [(0.0, from, split), (split, 0.0, width - split)] {
        if part <= 0.01 {
            continue;
        }
        let (tx, ty) = b.v.at(c.x + at, tops[0] + slope * at - clip.foot.1 * k);
        let tf = Affine {
            a: k * s,
            b: 0.0,
            c: slope * k * s,
            d: k * s,
            tx,
            ty,
        };
        let piece = Rect::new(src.x + u / k, src.y, part / k, tall / k);
        b.dst.paint(Some(clip.tex), piece, tf, p);
    }
}

#[cfg(test)]
#[path = "flood_tests.rs"]
mod tests;
