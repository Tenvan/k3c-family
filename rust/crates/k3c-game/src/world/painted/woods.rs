//! Wald einer Zelle: Dichte je Unit der Welt (über Sekunden geglättet), daraus Waldgrund, Licht am Waldrand und Laubvorhänge
//! für die Strahlen. Jeder Baum der Simulation behält Reihe, Stamm und Krone, solange er steht.

use k3c_data::painted::Stand;
use k3c_platform::{CURTAINS, Curtain};
use k3c_sim::state::{ResourceNode, World as SimWorld};

use crate::art::brush::{Luck, UNIT, View, smooth};

/// Reichweite eines Baums für die Dichte in Units und die Summe, ab der der Wald geschlossen ist.
const REACH: f64 = 3.0;
const FULL: f32 = 1.25;
/// Zeitkonstante, mit der sich der Wald nach dem Fällen öffnet, in Sekunden.
const OPEN_SECONDS: f64 = 1.2;
/// War der Spieler länger weg (andere Ebene), steht der Wald gleich richtig, ohne dass Gefälltes nachträglich fällt.
const AWAY_SECONDS: f64 = 5.0;
/// Halbe Breite, über die sich das Licht vom Waldrand nach innen verliert, in Units.
const EDGE: usize = 13;
/// Halbe Breite, über die der Schleier die Dichte mittelt, in Units; Anteile, bei denen er beginnt und schließt. So breit, wie es
/// geht, ohne schmale Lichtungen zu schließen: Bricht er zu schnell ab, enden Lichtscheine und ihr Spiegelbild an einer Senkrechten (B-1531).
const RIM: f64 = 12.0;
const VEIL: (f32, f32) = (0.2, 0.98);
/// Abstand der Laubvorhänge in Units.
const CURTAIN_STEP: f64 = 11.0;
/// Sekunden, die ein gefällter Baum fällt.
pub const FALL_SECONDS: f64 = 1.5;

/// Ein Baum im Bild.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Tree {
    pub units: f64,
    pub row: Stand,
    pub luck: Luck,
    /// Neigung: zittert beim Hacken, kippt beim Fallen.
    pub lean: f32,
    pub alpha: f32,
}

#[derive(Clone, Copy, Debug)]
struct Fall {
    x: f64,
    lone: bool,
    since: f64,
}

/// Wald einer Zelle, von Bild zu Bild fortgeschrieben.
#[derive(Clone, Debug, Default)]
pub struct Woods {
    seed: String,
    clock: f64,
    /// Dichte je Unit (Feld i = Unit i … i + 1) und ihr Ziel.
    density: Vec<f32>,
    target: Vec<f32>,
    /// Stehende Bäume beim letzten Abgleich: Kennung, Ort, einzeln stehend.
    known: Vec<(i64, f64, bool)>,
    falls: Vec<Fall>,
    pub curtains: [Curtain; CURTAINS],
}

/// Baum, den die gemalte Welt zeichnet (Bäume der Baumschule zeichnet `props`).
pub fn is_tree(n: &ResourceNode) -> bool {
    n.kind == "tree" && !n.gone && !n.plant
}

#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_precision_loss,
    clippy::cast_sign_loss
)]
impl Woods {
    /// Führt den Wald zur Zeit `clock` nach und hängt die Vorhänge für den Ausschnitt; `sun` = x der Quelle im Bild.
    pub fn update(&mut self, wd: &SimWorld, clock: f64, v: &View, sun: f32) {
        // Zwischenbilder dürfen die Uhr um Bruchteile zurückstellen; erst ein echter Sprung beginnt neu
        let jump = clock < self.clock - 1.0 || clock > self.clock + AWAY_SECONDS;
        let fresh = self.seed != wd.seed || jump || self.density.is_empty();
        let clock = if fresh { clock } else { clock.max(self.clock) };
        self.aim(wd);
        if fresh {
            self.seed.clone_from(&wd.seed);
            self.falls.clear();
            self.known.clear();
            self.density.clone_from(&self.target);
        } else {
            let t = (1.0 - (-(clock - self.clock) / OPEN_SECONDS).exp()) as f32;
            for (d, z) in self.density.iter_mut().zip(&self.target) {
                *d += (z - *d) * t;
            }
        }
        self.clock = clock;
        self.compare(wd, fresh);
        self.hang(v, sun);
    }

    /// Zieldichte aus den stehenden Bäumen.
    fn aim(&mut self, wd: &SimWorld) {
        let n = wd.width_units.max(1.0).ceil() as usize + 1;
        self.target.clear();
        self.target.resize(n, 0.0);
        self.density.resize(n, 0.0);
        for t in wd.nodes.iter().filter(|t| is_tree(t)) {
            let from = (t.x - REACH).floor().max(0.0) as usize;
            let to = (t.x + REACH).ceil().max(0.0) as usize;
            for (i, d) in self.target.iter_mut().enumerate().take(to).skip(from) {
                *d += (1.0 - (i as f64 + 0.5 - t.x).abs() / REACH).max(0.0) as f32;
            }
        }
        self.target.iter_mut().for_each(|d| *d = (*d / FULL).min(1.0));
    }

    /// Merkt sich, welche Bäume seit dem letzten Bild verschwunden sind: Sie fallen noch.
    fn compare(&mut self, wd: &SimWorld, fresh: bool) {
        let clock = self.clock;
        self.falls.retain(|f| clock - f.since < FALL_SECONDS);
        let standing = wd.nodes.iter().filter(|n| is_tree(n)).count();
        if !fresh && standing == self.known.len() {
            return;
        }
        let old = std::mem::take(&mut self.known);
        for n in wd.nodes.iter().filter(|n| is_tree(n)) {
            let before = old.binary_search_by_key(&n.id, |k| k.0).ok().map(|i| old[i].2);
            self.known.push((n.id, n.x, before.unwrap_or_else(|| self.lonely(n.x))));
        }
        self.known.sort_unstable_by_key(|k| k.0);
        for &(id, x, lone) in &old {
            if self.known.binary_search_by_key(&id, |k| k.0).is_err() {
                self.falls.push(Fall { x, lone, since: clock });
            }
        }
    }

    /// Steht ein Baum bei `x` fast allein? Er selbst zählt dabei nicht.
    fn lonely(&self, x: f64) -> bool {
        self.at(x) - 1.0 / FULL * 0.9 < 0.12 && self.at(x - 2.5) < 0.35 && self.at(x + 2.5) < 0.35
    }

    /// Dichte 0 … 1 am Welt-x `u` (Units).
    pub fn at(&self, u: f64) -> f32 {
        let p = u - 0.5;
        let i = p.floor();
        let get = |j: f64| {
            if j < 0.0 {
                return self.density.first().copied().unwrap_or(0.0);
            }
            self.density
                .get(j as usize)
                .or(self.density.last())
                .copied()
                .unwrap_or(0.0)
        };
        let t = (p - i) as f32;
        get(i) * (1.0 - t) + get(i + 1.0) * t
    }

    /// Schleier 0 … 1 am Welt-x `u`: wie viel Waldgrund und Strahlen dort wirken. Am Rand läuft er über mehrere Units aus,
    /// ohne Sprung und ohne Knick, schmale Lichtungen lässt er offen.
    pub fn veil(&self, u: f64) -> f32 {
        let (mut sum, mut all) = (0.0, 0.0);
        for i in (u - RIM).floor() as i64..=(u + RIM).floor() as i64 {
            let c = i as f64 + 0.5;
            if (c - u).abs() < RIM {
                let w = 1.0 + (std::f64::consts::PI * (c - u) / RIM).cos();
                sum += w * f64::from(self.at(c));
                all += w;
            }
        }
        smooth(VEIL.0, VEIL.1, (sum / all) as f32)
    }

    /// Licht im Waldgrund: hell zum Rand hin, innen dunkel mit helleren Stellen.
    pub fn light(&self, u: f64) -> f32 {
        let (from, to) = ((u.floor() as i64 - EDGE as i64), (u.floor() as i64 + EDGE as i64));
        let mut open = 0.0;
        for i in from..=to {
            let w = 1.0 - (i as f64 + 0.5 - u).abs() as f32 / (EDGE as f32 + 1.0);
            open += (1.0 - self.at(i as f64 + 0.5)) * w.max(0.0);
        }
        let edge = (open / (EDGE as f32 + 1.0) * 1.9).min(1.0);
        let wave = ((u * 0.31).sin() * 0.5 + (u * 0.137 + 1.7).sin() * 0.5) as f32;
        edge.max(0.3 + 0.16 * wave)
    }

    /// Hängt die Laubvorhänge: je Feld dort, wo der Wald zur Quelle hin am stärksten aufreißt.
    fn hang(&mut self, v: &View, sun: f32) {
        self.curtains = [Curtain::default(); CURTAINS];
        let first = (v.units(v.left) / CURTAIN_STEP).floor() as i64 - 1;
        for (slot, k) in (first..first + CURTAINS as i64).enumerate() {
            let mut l = Luck::of(41, k);
            let start = k as f64 * CURTAIN_STEP;
            let toward = sun - v.x(start + CURTAIN_STEP / 2.0);
            let side = f64::from(toward.signum());
            let drop = |u: f64| (self.at(u - side * 2.5) - self.at(u + side * 3.0)).max(0.0);
            let mut best = (start + CURTAIN_STEP * f64::from(l.between(0.2, 0.8)), 0.0);
            for i in 0..CURTAIN_STEP as usize {
                let u = start + i as f64 + 0.5;
                if drop(u) > best.1 + 0.3 {
                    best = (u, drop(u));
                }
            }
            let x = v.x(best.0);
            // Steht die Quelle fast über dem Vorhang, wechselt seine Seite: dann darf er nicht wirken
            let near = (toward.abs().min((sun - x).abs()) / 260.0).min(1.0);
            self.curtains[slot] = Curtain {
                x,
                strength: (0.3 * self.at(best.0) + 0.75 * drop(best.0)).min(0.94) * near,
                depth: l.between(140.0, 200.0),
                pattern: l.between(0.0, 60.0),
            };
        }
    }

    /// Ruft `f` für jeden Baum im Ausschnitt samt Rand (Kronen ragen weit hinein).
    pub fn each_tree(&self, wd: &SimWorld, v: &View, mut f: impl FnMut(Tree)) {
        let margin = f64::from(420.0 / UNIT);
        let (l, r) = (v.units(v.left) - margin, v.units(v.right) + margin);
        for n in wd.nodes.iter().filter(|n| is_tree(n) && n.x >= l && n.x <= r) {
            let lone = self
                .known
                .binary_search_by_key(&n.id, |k| k.0)
                .is_ok_and(|i| self.known[i].2);
            let shake = if n.progress > 0.0 {
                (self.clock * 23.0).sin() * 0.0035
            } else {
                0.0
            };
            f(tree(n.x, lone, shake as f32, 1.0));
        }
        for g in self.falls.iter().filter(|g| g.x >= l && g.x <= r) {
            let t = ((self.clock - g.since) / FALL_SECONDS) as f32;
            let side = if Luck::of(7, g.x as i64).chance(0.5) { -1.0 } else { 1.0 };
            f(tree(g.x, g.lone, side * 0.95 * t.powf(2.4), 1.0 - smooth(0.45, 1.0, t)));
        }
    }
}

/// Aussehen eines Baums aus seinem Ort.
#[allow(clippy::cast_possible_truncation)]
fn tree(units: f64, lone: bool, lean: f32, alpha: f32) -> Tree {
    let mut luck = Luck::of(17, (units * 64.0) as i64);
    let row = match luck.roll() {
        _ if lone => Stand::Lone,
        r if r < 0.17 => Stand::Front,
        r if r < 0.46 => Stand::Mid,
        _ => Stand::Deep,
    };
    Tree {
        units,
        row,
        luck,
        lean,
        alpha,
    }
}

#[cfg(test)]
#[path = "woods_tests.rs"]
mod woods_tests;
