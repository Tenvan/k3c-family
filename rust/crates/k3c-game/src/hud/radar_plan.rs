//! Welche Zeichen das Radar zeigt und wo sie stehen (B-1387): reine Rechnung in Einheiten der gemalten Blätter, ohne
//! Zeichenfläche. Gegner dicht beieinander werden eine Schar; Burg, Portale, Treppen, Hafen und Adern rücken nebeneinander,
//! statt sich zu verdecken. Was sich bewegt, gleitet an seinen neuen Platz.

use super::radar::{Ore, RadarKind, RadarMarker};
use crate::view::MAX_PLAYERS;

/// Rand der Bahn links und rechts, damit auch am Ende der Ebene das ganze Zeichen im Bild steht.
pub const EDGE: f64 = 56.0;

/// Ein gemaltes Zeichen des Blatts `anzeige/radar`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Sign {
    Castle,
    Portal,
    Exit,
    StairsUp,
    StairsDown,
    Harbor,
    Stone,
    Copper,
    Iron,
    Crystal,
    Enemy,
    Horde,
    Boss,
    Blue,
    BlueDown,
    Red,
    RedDown,
    /// Lichtring unter dem eigenen König
    Own,
    /// B-1476: ohne gemaltes Blatt, das Radar zeichnet ein Zelt
    Camp,
}

impl Sign {
    pub const ALL: [Sign; 19] = [
        Sign::Castle,
        Sign::Portal,
        Sign::Exit,
        Sign::StairsUp,
        Sign::StairsDown,
        Sign::Harbor,
        Sign::Stone,
        Sign::Copper,
        Sign::Iron,
        Sign::Crystal,
        Sign::Enemy,
        Sign::Horde,
        Sign::Boss,
        Sign::Blue,
        Sign::BlueDown,
        Sign::Red,
        Sign::RedDown,
        Sign::Own,
        Sign::Camp,
    ];

    /// Bewegung im Blatt und Breite des Körpers in Einheiten (ohne Schein und Schatten).
    pub fn sheet(self) -> (&'static str, f64) {
        match self {
            Sign::Castle => ("burg", 48.0),
            Sign::Portal => ("portal", 44.0),
            Sign::Exit => ("ausgang", 46.0),
            Sign::StairsUp => ("treppe-auf", 48.0),
            Sign::StairsDown => ("treppe-ab", 48.0),
            Sign::Harbor => ("hafen", 54.0),
            Sign::Stone => ("ader-stein", 52.0),
            Sign::Copper => ("ader-kupfer", 50.0),
            Sign::Iron => ("ader-eisen", 46.0),
            Sign::Crystal => ("ader-kristall", 50.0),
            Sign::Enemy => ("gegner", 40.0),
            Sign::Horde => ("schar", 64.0),
            Sign::Boss => ("boss", 78.0),
            Sign::Blue => ("koenig-blau", 46.0),
            Sign::BlueDown => ("koenig-blau-gestuerzt", 46.0),
            Sign::Red => ("koenig-rot", 44.0),
            Sign::RedDown => ("koenig-rot-gestuerzt", 44.0),
            Sign::Own => ("eigen", 66.0),
            Sign::Camp => ("lager", 40.0),
        }
    }

    fn width(self) -> f64 {
        self.sheet().1
    }
}

/// Zeichen einer Marke.
pub fn sign_of(m: &RadarMarker) -> Sign {
    match m.kind {
        RadarKind::Castle => Sign::Castle,
        RadarKind::Camp => Sign::Camp,
        RadarKind::Portal => Sign::Portal,
        RadarKind::Exit => Sign::Exit,
        RadarKind::Harbor => Sign::Harbor,
        RadarKind::StairsUp => Sign::StairsUp,
        RadarKind::StairsDown => Sign::StairsDown,
        RadarKind::Vein(Ore::Stone) => Sign::Stone,
        RadarKind::Vein(Ore::Copper) => Sign::Copper,
        RadarKind::Vein(Ore::Iron) => Sign::Iron,
        RadarKind::Vein(Ore::Crystal) => Sign::Crystal,
        RadarKind::Enemy => Sign::Enemy,
        RadarKind::Boss => Sign::Boss,
        RadarKind::Player => match (m.index.rem_euclid(2), m.down) {
            (0, false) => Sign::Blue,
            (0, true) => Sign::BlueDown,
            (_, false) => Sign::Red,
            (_, true) => Sign::RedDown,
        },
    }
}

/// Ein Zeichen an seinem Platz: Mitte in Einheiten ab dem linken Rand der Hälfte.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Spot {
    pub sign: Sign,
    pub x: f64,
    pub alpha: f64,
}

/// Gegner näher beieinander als `JOIN` werden eine Schar und trennen sich erst ab `PART` wieder; länger als `LONG` wird
/// keine Schar (eine bestehende: `LONG_KEEP`).
const JOIN: f64 = 38.0;
const PART: f64 = 50.0;
const LONG: f64 = 84.0;
const LONG_KEEP: f64 = 100.0;
/// So weit rückt eine Ader höchstens; wo dann noch kein Platz ist, steht sie nicht.
const VEIN_SHIFT: f64 = 80.0;
/// Abstand des zweiten Königs zum eigenen, wenn beide am selben Ort stehen.
const KINGS: f64 = 42.0;
/// Abstand zum König als Anteil der Berührung: bis zum ersten Wert ist ein Ort hinter ihm unsichtbar, ab dem zweiten ganz da.
const COVERED: (f64, f64) = (0.35, 0.7);
/// Halber Schritt an den neuen Platz etwa alle 0,1 s; ein neues Zeichen blendet in `RISE` Sekunden ein.
const GLIDE: f64 = 0.14;
/// Schneller gleitet kein Gegnerzeichen (Einheiten je Sekunde), auch nicht auf die andere Seite von Burg und Treppen.
const FAST: f64 = 600.0;
const RISE: f64 = 0.25;
/// Nach einer längeren Lücke im Bild (Laden, Menü) steht alles sofort an seinem Platz.
const LAPSE: f64 = 0.5;

/// Ein Gegner oder eine Schar: Plätze neben den Orten (`from` bis `to`), wahre Mitte und wo ihr Zeichen gerade steht.
#[derive(Clone, Copy, Debug, Default)]
struct Pack {
    from: f64,
    to: f64,
    many: bool,
    real: f64,
    count: f64,
    x: f64,
    alpha: f64,
}

/// Das zweite Zeichen am Ort des eigenen Königs: Seite (−1, 1; 0 = noch keine) und Versatz.
#[derive(Clone, Copy, Debug, Default)]
struct Aside {
    side: f64,
    off: f64,
}

/// Plätze der Zeichen einer Hälfte; merkt sich das letzte Bild, damit nichts springt.
#[derive(Debug)]
pub struct RadarPlan {
    /// was zu zeichnen ist, von hinten nach vorn
    pub spots: Vec<Spot>,
    fixed: Vec<Spot>,
    /// je Gegner Platz neben den Orten und wahrer Ort
    foes: Vec<(f64, f64)>,
    packs: Vec<Pack>,
    old: Vec<Pack>,
    aside: [Aside; MAX_PLAYERS],
    last: Option<(f64, i64, f64)>,
}

impl Default for RadarPlan {
    fn default() -> RadarPlan {
        RadarPlan {
            // Reicht für jede Welle; so entsteht im Bild kein Speicher
            spots: Vec::with_capacity(96),
            fixed: Vec::with_capacity(32),
            foes: Vec::with_capacity(512),
            packs: Vec::with_capacity(64),
            old: Vec::with_capacity(64),
            aside: Default::default(),
            last: None,
        }
    }
}

/// Lage der Marke `pos` auf einer Bahn der Breite `span`.
pub fn track_x(pos: f64, span: f64) -> f64 {
    EDGE + pos * (span - 2.0 * EDGE).max(0.0)
}

/// Nächste Stelle zu `x`, an der ein Zeichen der Breite `width` keines aus `taken` berührt.
fn free_spot(x: f64, width: f64, taken: &[Spot], span: f64) -> Option<f64> {
    let gap = |s: &Spot| (s.sign.width() + width) / 2.0;
    let fits =
        |x: f64| (EDGE / 2.0..=span - EDGE / 2.0).contains(&x) && taken.iter().all(|s| (s.x - x).abs() > gap(s) - 0.01);
    if fits(x) {
        return Some(x);
    }
    let beside = taken.iter().flat_map(|s| [s.x + gap(s), s.x - gap(s)]);
    let near = |a: &f64, b: &f64| (a - x).abs().total_cmp(&(b - x).abs());
    beside.filter(|x| fits(*x)).min_by(near)
}

impl RadarPlan {
    /// Setzt die Zeichen der Marken `marks` auf eine Bahn der Breite `span` zur Zeit `now`; auf einer anderen Ebene
    /// (`stage`) beginnt alles neu.
    pub fn lay(&mut self, marks: &[RadarMarker], span: f64, now: f64, stage: i64) {
        let step = self
            .last
            .filter(|(_, s, w)| *s == stage && (*w - span).abs() < 0.5)
            .map(|(t, ..)| now - t)
            .filter(|dt| (0.0..LAPSE).contains(dt));
        self.last = Some((now, stage, span));
        if step.is_none() {
            self.packs.clear();
            self.aside = Default::default();
        }
        self.places(marks, span);
        self.herd(marks, span, step);
        self.spots.clear();
        let solid = |sign, x| Spot { sign, x, alpha: 1.0 };
        // Von hinten nach vorn: Adern, Gegner, Orte, Burg, Bosse, Könige
        let vein = |s: &&Spot| rank(s.sign) == Some(2);
        self.spots.extend(self.fixed.iter().filter(vein));
        self.spots.extend(self.packs.iter().map(|p| Spot {
            sign: if p.many { Sign::Horde } else { Sign::Enemy },
            x: p.x,
            alpha: p.alpha,
        }));
        self.spots.extend(self.fixed.iter().filter(|s| !vein(s)).rev());
        let boss = marks.iter().filter(|m| m.kind == RadarKind::Boss);
        self.spots.extend(boss.map(|m| solid(Sign::Boss, track_x(m.pos, span))));
        self.kings(marks, span, step);
    }

    /// Feste Orte in der Reihenfolge ihres Vorrangs: Wer schon steht, bleibt; der Nächste rückt daneben.
    fn places(&mut self, marks: &[RadarMarker], span: f64) {
        self.fixed.clear();
        for turn in 0..3 {
            for m in marks {
                let (sign, at) = (sign_of(m), track_x(m.pos, span));
                if rank(sign) != Some(turn) {
                    continue;
                }
                let spot = free_spot(at, sign.width(), &self.fixed, span);
                let x = match spot {
                    Some(x) if turn < 2 || (x - at).abs() <= VEIN_SHIFT => x,
                    _ if turn < 2 => at,
                    _ => continue,
                };
                self.fixed.push(Spot { sign, x, alpha: 1.0 });
            }
        }
    }

    /// Bündelt die Gegner und lässt ihre Zeichen an den neuen Platz gleiten. Neben Burg, Portal, Treppe und Hafen stehen
    /// sie vor der Tür, statt darunter zu verschwinden.
    fn herd(&mut self, marks: &[RadarMarker], span: f64, step: Option<f64>) {
        let doors = self.fixed.iter().filter(|s| rank(s.sign) != Some(2)).count();
        let doors = &self.fixed[..doors];
        self.foes.clear();
        for m in marks.iter().filter(|m| m.kind == RadarKind::Enemy) {
            let real = track_x(m.pos, span);
            let x = free_spot(real, Sign::Horde.width(), doors, span).unwrap_or(real);
            self.foes.push((x, real));
        }
        self.foes
            .sort_unstable_by(|a, b| a.0.total_cmp(&b.0).then(a.1.total_cmp(&b.1)));
        std::mem::swap(&mut self.packs, &mut self.old);
        self.packs.clear();
        for &(x, real) in &self.foes {
            if let Some(p) = self.packs.last_mut() {
                let held = self
                    .old
                    .iter()
                    .any(|o| o.many && o.from - 8.0 <= p.to && x <= o.to + 8.0);
                let (gap, long) = if held { (PART, LONG_KEEP) } else { (JOIN, LONG) };
                if x - p.to <= gap && x - p.from <= long {
                    (p.to, p.many, p.count) = (x, true, p.count + 1.0);
                    p.real += (real - p.real) / p.count;
                    continue;
                }
            }
            self.packs.push(Pack {
                from: x,
                to: x,
                real,
                count: 1.0,
                ..Pack::default()
            });
        }
        self.glide(step);
    }

    /// Jede Schar übernimmt Platz und Deckkraft der nächsten aus dem letzten Bild und geht von dort weiter. Es zählt der
    /// wahre Ort: Wer an einem Portal vorbeizieht, wechselt die Seite, bleibt aber dasselbe Zeichen.
    fn glide(&mut self, step: Option<f64>) {
        let mut least = f64::NEG_INFINITY;
        for i in 0..self.packs.len() {
            let p = self.packs[i];
            let aim = ((p.from + p.to) / 2.0).max(least);
            least = aim + 0.8 * JOIN + if p.many { 12.0 } else { 0.0 };
            let (mut x, mut alpha) = (aim, 1.0);
            if let Some(dt) = step {
                let same = nearest(&self.old, p.real).filter(|o| nearest(&self.packs, self.old[*o].real) == Some(i));
                alpha = dt / RISE;
                if let Some(o) = same.map(|o| self.old[o]).filter(|o| (o.real - p.real).abs() < LONG) {
                    x = o.x + ((aim - o.x) * ease(dt)).clamp(-FAST * dt, FAST * dt);
                    alpha += o.alpha;
                }
            }
            (self.packs[i].x, self.packs[i].alpha) = (x, alpha.min(1.0));
        }
    }

    /// Die Könige ganz vorn, der eigene zuletzt auf seinem Lichtring; stehen beide am selben Ort, rückt der andere daneben.
    fn kings(&mut self, marks: &[RadarMarker], span: f64, step: Option<f64>) {
        let king = |m: &&RadarMarker| m.kind == RadarKind::Player;
        let own = marks.iter().filter(king).find(|m| m.own);
        let at = own.map(|m| track_x(m.pos, span));
        for m in marks.iter().filter(king).filter(|m| !m.own) {
            let mut x = track_x(m.pos, span);
            let slot = usize::try_from(m.index).ok().and_then(|i| self.aside.get_mut(i));
            if let (Some(own), Some(a)) = (at, slot) {
                x = a.step(own, x, span, step);
            }
            self.push(sign_of(m), x);
        }
        if let (Some(m), Some(x)) = (own, at) {
            self.push(Sign::Own, x);
            self.push(sign_of(m), x);
        }
        self.clear_behind();
    }

    /// Hafen, Portal, Treppe oder Ader hinter einem König verblassen, sobald nur noch Zipfel zu sehen wären. Die Burg
    /// bleibt: An ihrer Fahne findet man heim.
    fn clear_behind(&mut self) {
        let n = self.spots.iter().filter(|s| is_king(s.sign)).count() + 1;
        let at = self.spots.len().saturating_sub(n);
        let (back, front) = self.spots.split_at_mut(at);
        for s in back.iter_mut().filter(|s| matches!(rank(s.sign), Some(1 | 2))) {
            let apart = |k: &Spot| (k.x - s.x).abs() / ((k.sign.width() + s.sign.width()) / 2.0);
            let near = front.iter().filter(|k| is_king(k.sign)).map(apart).fold(1.0, f64::min);
            s.alpha = ((near - COVERED.0) / (COVERED.1 - COVERED.0)).clamp(0.0, 1.0);
        }
    }

    fn push(&mut self, sign: Sign, x: f64) {
        self.spots.push(Spot { sign, x, alpha: 1.0 });
    }
}

impl Aside {
    /// Platz des anderen Königs bei `x` neben dem eigenen bei `own`: Er bleibt auf seiner Seite, bis er wirklich vorbei ist.
    fn step(&mut self, own: f64, x: f64, span: f64, step: Option<f64>) -> f64 {
        let d = x - own;
        if self.side == 0.0 || d * self.side < -KINGS {
            self.side = if d < 0.0 { -1.0 } else { 1.0 };
        }
        if !(EDGE / 2.0..=span - EDGE / 2.0).contains(&(own + KINGS * self.side)) {
            self.side = -self.side;
        }
        let aim = self.side * (d * self.side).max(KINGS) - d;
        self.off += (aim - self.off) * step.map_or(1.0, ease);
        x + self.off
    }
}

/// Die Schar, deren wahre Mitte `real` am nächsten liegt.
fn nearest(packs: &[Pack], real: f64) -> Option<usize> {
    let off = |p: &Pack| (p.real - real).abs();
    (0..packs.len()).min_by(|a, b| off(&packs[*a]).total_cmp(&off(&packs[*b])))
}

/// Anteil des Wegs, den ein Zeichen in `dt` Sekunden zurücklegt.
fn ease(dt: f64) -> f64 {
    1.0 - (-dt / GLIDE).exp()
}

fn is_king(s: Sign) -> bool {
    matches!(s, Sign::Blue | Sign::BlueDown | Sign::Red | Sign::RedDown)
}

/// Vorrang fester Orte: 0 Burg, 1 Portal, Treppe, Ausgang und Hafen, 2 Adern; `None` bewegt sich.
fn rank(s: Sign) -> Option<usize> {
    match s {
        Sign::Castle => Some(0),
        Sign::Portal | Sign::Exit | Sign::StairsUp | Sign::StairsDown | Sign::Harbor | Sign::Camp => Some(1),
        Sign::Stone | Sign::Copper | Sign::Iron | Sign::Crystal => Some(2),
        _ => None,
    }
}

#[cfg(test)]
#[path = "radar_plan_tests.rs"]
mod radar_plan_tests;
