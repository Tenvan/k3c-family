//! Zeichnet die Wirkungen der besonderen Bauten (B-1418) nur aus den Lichtern, die jede Ebene ohnehin lädt: Schein, Lichtstrich und
//! Funke. Der Lichtstrahl des Zauberturms steht den ganzen Abend und zeigt zur Seite der stärksten Welle.

use k3c_platform::Rgb;
use k3c_sim::building::special::WIZARD_TOWER;
use k3c_sim::state::World;

use super::painted::{GOLD, SPARK, Show};
use super::wonders::{Running, Wonder, site_x};
use crate::art::brush::{Luck, Place, UNIT, smooth};

pub(super) const SUN: Rgb = [1.0, 0.86, 0.5];
const SAND: Rgb = [1.0, 0.72, 0.4];
const BLUE: Rgb = [0.5, 0.78, 1.0];
const MAGIC: Rgb = [0.66, 0.6, 1.0];
const PINK: Rgb = [1.0, 0.55, 0.7];
const PALE: Rgb = [0.72, 0.8, 1.0];
const RED: Rgb = [1.0, 0.32, 0.22];
/// „Blitze aus“: Alles Helle bleibt, aber gedämpft.
const CALM: f32 = 0.45;
/// Länge des Strahls am Zauberturm und seine Neigung nach oben, in Units.
const RAY: (f32, f32) = (11.0, 2.6);

/// Eine Wolke aus Funken um (x, `up`): Zahl, Breite, Steighöhe (negativ = sinkend) und Größe.
pub(super) struct Cloud {
    n: usize,
    wide: f32,
    rise: f32,
    size: f32,
    tint: Rgb,
}

pub(super) const fn puff(n: usize, wide: f32, rise: f32, size: f32, tint: Rgb) -> Cloud {
    Cloud {
        n,
        wide,
        rise,
        size,
        tint,
    }
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
impl Show<'_> {
    /// Alle laufenden Wirkungen, dazu das Zeichen des Zauberturms.
    pub(super) fn wonders(&mut self, list: &[Running], w: &World, no_flash: bool) {
        let calm = if no_flash { CALM } else { 1.0 };
        self.omen_ray(w, calm);
        for r in list {
            let x = r.what.source().and_then(|k| site_x(w, k, r.x)).unwrap_or(r.x);
            let t = self.clock - r.at;
            let p = (t / r.what.seconds()) as f32;
            if (0.0..1.0).contains(&p) {
                self.wonder(&Running { x, ..*r }, p, calm);
            }
        }
    }

    fn wonder(&mut self, r: &Running, p: f32, calm: f32) {
        let fade = (1.0 - p) * (1.0 - p);
        let x = r.x;
        match r.what {
            Wonder::Roar { side } => {
                let from = self.anchor("gebaeude-paper/sphinx", "stand", "maul", x, side);
                self.sound(from, side, p, 7.0, SAND);
            }
            Wonder::Drum { side } => {
                let from = self.anchor("gebaeude-paper/trommelturm", "stand", "trommel", x, 1.0);
                self.sound(from, side, p, 8.0, GOLD);
            }
            Wonder::DrumEnd => {
                let at = self.anchor("gebaeude-paper/trommelturm", "stand", "trommel", x, 1.0);
                self.halo(at, 1.0 + p, GOLD, 0.3 * fade);
            }
            Wonder::Beam { to } => self.beam(x, to, p, calm),
            Wonder::Water { rich } => {
                let at = self.anchor("gebaeude-paper/nilpegel", "stand", "wasser", x, 1.0);
                let tint = if rich { GOLD } else { BLUE };
                self.halo(at, 1.3, tint, 0.45 * fade);
                self.cloud(r, 1.0, p, &puff(14, 1.2, 1.4, 1.3, tint));
            }
            Wonder::Petals => self.cloud(r, 5.2, p, &puff(26, 2.8, -4.6, 1.5, PINK)),
            _ => self.wonder_on_spot(r, p, calm),
        }
    }

    /// Wirkungen am Ort des Ereignisses: Helden, Schwert, Münzen; dazu die Weissagung.
    fn wonder_on_spot(&mut self, r: &Running, p: f32, calm: f32) {
        let fade = (1.0 - p) * (1.0 - p);
        let x = r.x;
        match r.what {
            Wonder::Hero => {
                self.pillar(x, 3.4, GOLD, 0.5 * fade * calm);
                self.lamp(self.at(x, 1.6), 190.0, GOLD, 0.4 * fade);
                self.cloud(r, 0.4, p, &puff(20, 0.9, 3.0, 1.5, GOLD));
            }
            Wonder::HeroFell => {
                self.pillar(x, 1.2 + 4.0 * p, PALE, 0.36 * fade * calm);
                self.cloud(r, 0.6, p, &puff(12, 0.7, 3.6, 1.3, PALE));
            }
            Wonder::Sword { won } => self.sword_pull(r, won, p, calm),
            Wonder::Omen { side } => {
                let at = self.lens(x, side);
                self.halo(at, 1.2 + 1.2 * p, MAGIC, 0.8 * fade * calm);
                self.lamp(at, 210.0, MAGIC, 0.35 * fade);
            }
            Wonder::Paid => self.cloud(r, 1.2, p, &puff(9, 0.8, 1.4, 1.2, GOLD)),
            Wonder::Rejected => {
                self.halo(self.at(x, 1.3), 0.9, RED, 0.5 * fade);
                self.cloud(r, 1.3, p, &puff(5, 0.6, -1.0, 1.0, RED));
            }
            _ => {}
        }
    }

    /// Merkpunkt eines Blatts mit Fuß bei `x`; `side` < 0 spiegelt ihn auf die andere Seite.
    fn anchor(&self, id: &str, anim: &str, name: &str, x: f64, side: f64) -> Place {
        let [dx, dy] = self.art.point(id, anim, name, 0).unwrap_or([0.0, -3.0]);
        self.at(x + if side < 0.0 { -dx } else { dx }, -dy as f32)
    }

    /// Die Linse des Fernrohrs, das zur Seite `side` zeigt.
    fn lens(&self, x: f64, side: f64) -> Place {
        let anim = if side < 0.0 { "links" } else { "rechts" };
        self.anchor("objekte/zauberturm-fernrohr", anim, "linse", x, 1.0)
    }

    /// Drei Schallbögen laufen von `from` zur Seite `side` und werden dabei weiter und blasser.
    fn sound(&mut self, from: Place, side: f64, p: f32, reach: f32, tint: Rgb) {
        const PARTS: usize = 9;
        let dir = if side < 0.0 { -1.0 } else { 1.0 };
        self.halo(from, 1.4 + p, tint, 0.9 * (1.0 - p) * (1.0 - p));
        for ring in 0..3 {
            let q = p * 1.5 - ring as f32 * 0.22;
            if !(0.0..1.0).contains(&q) {
                continue;
            }
            let r = (0.5 + reach * q) * UNIT;
            let k = (q * 8.0).min(1.0) * (1.0 - q * q);
            let bend = |i: f32| {
                let a = (i / PARTS as f32 - 0.5) * 1.5;
                (from.x + dir * r * a.cos(), from.y + r * a.sin() * 0.8)
            };
            for i in 0..PARTS {
                let edge = 1.0 - (2.0 * (i as f32 + 0.5) / PARTS as f32 - 1.0).abs() * 0.7;
                // Die Striche laufen an den Enden aus: Erst übereinander geben sie einen ganzen Bogen
                let i = i as f32;
                self.streak(bend(i - 0.7), bend(i + 1.7), 20.0 + 22.0 * q, tint, k * edge);
            }
        }
    }

    /// Der Sonnenstrahl: heller Kern im breiten Schein, am Ziel ein Fleck glühenden Bodens. Er blendet kurz ein, statt zu blitzen.
    fn beam(&mut self, x: f64, to: f64, p: f32, calm: f32) {
        let k = smooth(0.0, 0.14, p) * (1.0 - smooth(0.45, 1.0, p)) * calm;
        let (tip, hit) = (
            self.anchor("gebaeude-paper/sonnentempel", "stand", "spitze", x, 1.0),
            self.at(to, 0.8),
        );
        let line = ((tip.x, tip.y), (hit.x, hit.y));
        self.streak(line.0, line.1, 46.0, SAND, 0.55 * k);
        for _ in 0..2 {
            self.streak(line.0, line.1, 15.0, SUN, k);
        }
        self.halo(tip, 1.5, SUN, 0.9 * k);
        self.halo(hit, 1.7, SUN, 0.9 * k);
        self.lamp(hit, 260.0, SUN, 0.6 * k);
        let r = Running {
            what: Wonder::Beam { to },
            x: to,
            at: 0.0,
        };
        self.cloud(&r, 0.5, p, &puff(14, 1.1, 2.4, 1.4, SUN));
    }

    /// Lichtsäule vom Boden bis `high` Units.
    pub(super) fn pillar(&mut self, x: f64, high: f32, tint: Rgb, k: f32) {
        let (a, b) = (self.at(x, -0.2), self.at(x, high));
        self.streak((a.x, a.y), (b.x, b.y), 60.0, tint, 0.6 * k);
        self.streak((a.x, a.y), (b.x, b.y), 18.0, tint, k);
    }

    /// Funken, je Wirkung fest gestreut: Sie steigen oder sinken und pendeln dabei.
    pub(super) fn cloud(&mut self, r: &Running, up: f32, p: f32, c: &Cloud) {
        let mut luck = Luck::of(97, (r.at * 30.0).round() as i64 * 31 + (r.x * 10.0).round() as i64);
        for n in 0..c.n {
            let (dx, wait, sway) = (luck.between(-1.0, 1.0), luck.between(0.0, 0.4), luck.between(0.0, 6.3));
            let (far, size) = (luck.between(0.6, 1.0), luck.between(0.7, 1.2));
            let q = (p - wait) / 0.6;
            if !(0.0..1.0).contains(&q) {
                continue;
            }
            let x = r.x + f64::from(c.wide * dx + 0.18 * (sway + q * 5.0).sin());
            let at = self.at(x, (up + c.rise * far * q).max(0.05));
            let k = (q * 8.0).min(1.0) * (1.0 - q * q);
            self.shine(
                SPARK,
                (self.clock * 12.0) as i64 + n as i64,
                at.sized(c.size * size),
                c.tint,
                k,
            );
        }
    }

    /// Der Strahl aus dem Fernrohr und der Stern an seinem Ende, solange die Weissagung gilt.
    fn omen_ray(&mut self, w: &World, calm: f32) {
        let Some(side) = w.special.omen else { return };
        let Some(x) = site_x(w, WIZARD_TOWER, w.hub_x) else {
            return;
        };
        let from = self.lens(x, side);
        let dir = if side < 0.0 { -1.0 } else { 1.0 };
        let breath = (0.85 + 0.15 * (self.clock * 1.3).sin() as f32) * calm;
        let end = |k: f32| (from.x + dir * RAY.0 * k * UNIT, from.y - RAY.1 * k * UNIT);
        self.streak((from.x, from.y), end(1.0), 46.0, MAGIC, 0.36 * breath);
        self.streak((from.x, from.y), end(0.8), 9.0, PALE, 0.42 * breath);
        self.halo(from, 0.6, MAGIC, 0.6 * breath);
        let (sx, sy) = end(0.86);
        let star = Place::new(sx, sy);
        self.halo(star, 1.1, MAGIC, 0.7 * breath);
        for (dx, dy) in [(1.5, 0.0), (0.0, 1.5)] {
            let (dx, dy) = (dx * UNIT, dy * UNIT);
            self.streak((sx - dx, sy - dy), (sx + dx, sy + dy), 7.0, PALE, breath);
        }
    }
}
