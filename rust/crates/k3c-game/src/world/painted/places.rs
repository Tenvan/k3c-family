//! Orte je Chunk-Art (`places` in `data/painted/<ebene>.json`): einzelne Orte mit Abstand zu allem, was der Spieler braucht,
//! und Strecken aus Kacheln, die über benachbarte Chunks derselben Art ohne Naht laufen. Streuung in einer Chunk-Art läuft
//! über `scatter.rs`, Lava über `lava.rs`. Alles liegt hinter den Figuren; welche Schicht, sagt `list`.

use k3c_data::painted::{Kind, Stage};
use k3c_platform::{Affine, Lamp, Paint};
use k3c_sim::state::World as SimWorld;

use super::lamps::Nearest;
use super::pieces::Drawn;
use super::scenery::Scenery;
use crate::art::Clip;
use crate::art::brush::{Brush, Luck, MID, Place, UNIT};
use crate::world::light::torch_flicker;

/// Chunk-Art mit eigenen Regeln.
pub(super) const LAVA: &str = "lava";
/// Luft neben dem breitesten Stück eines Orts und Schrittweite der Suche (Units).
const AIR: f64 = 1.0;
const STEP: f64 = 0.5;
/// Zufallszahl der Orte: Spiegelung und Spielart je Chunk.
pub(super) const SEED: u32 = 0x9_1ACE;

/// Die Zeilen einer Chunk-Art.
#[derive(Clone, Debug)]
pub struct Site {
    pub chunk: String,
    pub rows: Vec<Drawn>,
}

impl Site {
    pub(super) fn placed(&self) -> impl Iterator<Item = &Drawn> {
        self.rows.iter().filter(|d| d.row.kind == Kind::Place)
    }

    /// Freier Abstand (Units) links und rechts der Mitte, `None` ohne Ort. Die breiteste Zeile bestimmt ihn.
    pub(super) fn need(&self) -> Option<f64> {
        self.placed().map(clearance).reduce(f64::max)
    }
}

/// Was eine Zeile neben ihrer Mitte frei braucht: ihr `clear` oder halbe Breite plus Luft.
fn clearance(d: &Drawn) -> f64 {
    if d.row.clear > 0.0 {
        return d.row.clear;
    }
    let reach = |c: &Clip| c.foot.0.max(c.w - c.foot.0) / c.density;
    let half = d.clips.iter().map(reach).fold(0.0, f32::max) * d.row.size.1;
    f64::from(half + d.row.dx.abs() / UNIT) + AIR
}

/// Der Ort eines Chunks.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Spot {
    /// Nummer der Chunk-Art in den Zeilen und Nummer des Chunks.
    pub(super) site: usize,
    pub(super) chunk: i64,
    /// Mitte in Units.
    pub(super) x: f64,
    pub(super) flip: bool,
}

/// Eine Strecke gleicher Chunks in Units.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Run {
    pub(super) site: usize,
    pub(super) from: f64,
    pub(super) to: f64,
}

/// Orte einer Welt. Sie liegen fest, sobald die Welt zum ersten Mal erscheint: Was später gebaut wird oder wächst, verschiebt
/// sie nicht mehr.
#[derive(Debug, Default)]
pub struct Places {
    pub(super) seed: Option<String>,
    pub(super) spots: Vec<Spot>,
    pub(super) runs: Vec<Run>,
}

/// Freie Stelle, die der Mitte des Chunks am nächsten liegt; `keep` aufsteigend, `need` = Abstand zu jedem Eintrag.
pub(super) fn free(keep: &[f64], mid: f64, width: f64, need: f64) -> Option<f64> {
    let clear = |x: f64| {
        let i = keep.partition_point(|k| *k <= x - need);
        keep.get(i).is_none_or(|k| *k >= x + need)
    };
    // Ein breites Stück bleibt in der Mitte, ein schmales darf rücken, solange es im Chunk bleibt
    let room = (width / 2.0 - need).max(0.0);
    let steps = (0..).map(|i| f64::from(i) * STEP).take_while(|d| *d <= room);
    steps.flat_map(|d| [mid - d, mid + d]).find(|x| clear(*x))
}

impl Places {
    /// Legt die Orte der Welt fest, wenn sie neu ist.
    pub fn update(&mut self, wd: &SimWorld, sites: &[Site], keep: &[f64]) {
        if self.seed.as_deref() == Some(wd.seed.as_str()) {
            return;
        }
        self.seed = Some(wd.seed.clone());
        self.spots.clear();
        self.runs.clear();
        let width = wd.level.chunk_width_units;
        for (i, c) in (0_i64..).zip(&wd.level.chunks) {
            let Some(n) = sites.iter().position(|s| s.chunk == c.kind) else {
                continue;
            };
            self.run(n, c.start_units, width);
            let mid = c.start_units + width / 2.0;
            if let Some(x) = sites[n].need().and_then(|need| free(keep, mid, width, need)) {
                self.spots.push(Spot {
                    site: n,
                    chunk: i,
                    x,
                    flip: sites[n].placed().all(|d| d.row.flip) && Luck::of(SEED, i).chance(0.5),
                });
            }
        }
    }

    /// Hängt einen Chunk an die Strecke derselben Art an oder beginnt eine neue.
    fn run(&mut self, site: usize, from: f64, width: f64) {
        let to = from + width;
        match self.runs.last_mut() {
            Some(r) if r.site == site && (r.to - from).abs() < 1e-6 => r.to = to,
            _ => self.runs.push(Run { site, from, to }),
        }
    }

    /// Ob an der Stelle `u` ein Chunk der genannten Art liegt.
    pub(super) fn is(&self, sites: &[Site], u: f64, chunk: &str) -> bool {
        let i = self.runs.partition_point(|r| r.to <= u);
        let run = self.runs.get(i).filter(|r| r.from <= u);
        run.is_some_and(|r| sites.get(r.site).is_some_and(|s| s.chunk == chunk))
    }
}

/// Lage einer Zeile am Ort; gespiegelt steht auch ihr `dx` auf der anderen Seite.
fn lay(b: &Brush, d: &Drawn, s: &Spot) -> Place {
    let side = if s.flip { -1.0 } else { 1.0 };
    let y = Scenery::level(b, &d.row, d.row.height().0);
    Place::new(b.v.x(s.x) + d.row.dx * side, y)
        .sized(d.row.size.0)
        .flipped(s.flip)
}

/// Spielart einer Zeile, fest je Chunk.
fn pick<'a>(d: &'a Drawn, s: &Spot) -> Option<&'a Clip> {
    Luck::of(d.row.seed.wrapping_add(SEED + 1), s.chunk).pick(&d.clips)
}

/// Ob die Zeile an diesem Ort dasteht: nur in ihren Gegenden. Der Wurf ist fest je Chunk, darum gehört ein Ort im Übergang zu
/// genau einer, und Stück und Lampe entscheiden gleich.
fn stands(s: &Scenery, d: &Drawn, p: &Spot) -> bool {
    let roll = Luck::of(SEED + 2, p.chunk).roll();
    s.regions.stands(d.row.mask, p.x, roll)
}

/// Zeichnet die Zeilen einer Schicht.
pub(super) fn draw(b: &mut Brush, s: &Scenery, (places, sites): (&Places, &[Site]), at: Stage) {
    for (n, site) in sites.iter().enumerate() {
        for d in site.rows.iter().filter(|d| d.row.stage() == at) {
            match d.row.kind {
                Kind::Strip => {
                    let runs = places.runs.iter().filter(|r| r.site == n);
                    runs.for_each(|r| track(b, s, d, r));
                }
                Kind::Scatter => s.scatter(b, d),
                _ => {
                    let spots = places.spots.iter().filter(|p| p.site == n && stands(s, d, p));
                    spots.for_each(|p| place(b, s, d, p));
                }
            }
        }
    }
}

fn place(b: &mut Brush, s: &Scenery, d: &Drawn, p: &Spot) {
    let at = lay(b, d, p);
    let second = d.also.as_deref().and_then(|a| Some((a, a.clips.first()?)));
    for (d, clip) in pick(d, p).map(|c| (d, c)).into_iter().chain(second) {
        let paint = s.paint(b, &d.row, at.x, s.sky.source.strength);
        s.stamp(b, &d.row, clip, at, &paint);
    }
}

/// Eine Kachel von `left` an, `wide` Punkte breit; in der Höhe bleibt sie wie gemalt.
fn tile(b: &mut Brush, c: &Clip, (left, wide): (f32, f32), y: f32, paint: &Paint) {
    let k = UNIT / c.density;
    let (tx, ty) = b.v.at(left, y - c.foot.1 * k);
    let tf = Affine {
        a: wide / c.w * b.v.s,
        d: k * b.v.s,
        tx,
        ty,
        ..Affine::IDENTITY
    };
    b.dst.paint(Some(c.tex), c.src(0), tf, paint);
}

/// Strecke aus ganzen Kacheln, auf ihre Länge gestreckt (höchstens um eine halbe Kachel im Ganzen), dazu die Enden.
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    clippy::cast_precision_loss
)]
fn track(b: &mut Brush, s: &Scenery, d: &Drawn, r: &Run) {
    let Some(c) = d.clips.first() else {
        return;
    };
    let (from, to) = (b.v.x(r.from), b.v.x(r.to));
    let made = c.w * UNIT / c.density;
    if to < b.v.left - made || from > b.v.right + made || made <= 0.0 {
        return;
    }
    let n = ((to - from) / made).round().max(1.0);
    let wide = (to - from) / n;
    let y = d.row.height().0;
    // Nur die Kacheln im Bild; ihre Kanten sind gemeinsame Punkte, darum bleibt keine Fuge
    let first = ((b.v.left - from) / wide).floor().clamp(0.0, n) as u32;
    let last = ((b.v.right - from) / wide).ceil().clamp(0.0, n) as u32;
    for i in first..last {
        let left = from + i as f32 * wide;
        let paint = s.paint(b, &d.row, left + wide / 2.0, s.sky.source.strength);
        tile(b, c, (left, wide), y, &paint);
    }
    if let Some((edge, c)) = d.also.as_deref().and_then(|a| Some((a, a.clips.first()?))) {
        for (x, flip) in [(from, false), (to, true)] {
            let paint = s.paint(b, &edge.row, x, s.sky.source.strength);
            s.stamp(b, &edge.row, c, Place::new(x, y).flipped(flip), &paint);
        }
    }
}

/// Sammelt die Punktlichter der Orte.
#[allow(clippy::cast_possible_truncation)]
pub(super) fn lights(b: &mut Brush, s: &Scenery, (places, sites): (&Places, &[Site]), out: &mut Nearest) {
    for (n, site) in sites.iter().enumerate() {
        for d in &site.rows {
            let Some(l) = d.row.lamp else { continue };
            if d.row.kind == Kind::Scatter {
                s.lights(b, d, out);
                continue;
            }
            for p in places.spots.iter().filter(|p| p.site == n && stands(s, d, p)) {
                let at = lay(b, d, p);
                let side = if at.flip { -l.dx } else { l.dx };
                let (x, y) = (at.x + side * at.k, at.y + l.dy * at.k);
                if x < b.v.left - l.radius || x > b.v.right + l.radius {
                    continue;
                }
                let turn = usize::try_from(p.chunk).unwrap_or(0);
                let (px, py) = b.v.at(x, y);
                let lamp = Lamp {
                    x: px,
                    y: py,
                    r: l.radius * b.v.s,
                    k: l.k * (1.0 - l.flicker * (1.0 - torch_flicker(s.seat.clock, turn) as f32)),
                    color: l.color,
                };
                out.offer((x - MID).abs(), lamp);
            }
        }
    }
}

#[cfg(test)]
#[path = "places_tests.rs"]
mod tests;
