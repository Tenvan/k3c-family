//! Standplätze der eigenen Leute (B-1396, nur native Regeln, kampf.md § 3.3): Wer steht, steht allein. Laufen darf jeder an
//! jedem vorbei.
//!
//! Jede Figur, die stehen will, belegt vorher ihren Platz (`Troop::spot`), entweder in einer Reihe (`in_row`: Posten, Trupp,
//! Endboss) oder so nah wie möglich an einem Ort (`beside`: Arbeit, Schutzplatz, Bummeln, Warten). Zum nächsten Platz sind es
//! mindestens `GAP` Units, dazu eine Streuung, die je Figur feststeht (eigener Zufallsstrom, die Würfe des Spiels bleiben).
//!
//! Niemand rückt auf: Der Platz bleibt, solange der Zweck (`Key`) bleibt; eine Lücke füllt der nächste Neue. Verschiebt sich
//! der Bezugsort (Mauer, Ziel, Monarch), zieht die Reihe geschlossen mit; erst wenn er stillhält, weicht, wer im Weg steht.
//!
//! Kampfkraft: Wer seinen Platz in der Reihe erreicht hat, wirkt auch von der Front der Reihe aus (`effect_x`). So kämpft der
//! Zwanzigste mit, als stünde er vorn wie vor B-1396.

use k3c_rng::Rng;

use super::ARRIVE;
use crate::state::common::outer_wall;
use crate::state::{Troop, World};
use crate::weather::flood::{dry, in_zone};
use crate::world::lava::{lava_strips, off_lava};

/// Mindestabstand zweier Stehender in Units und wie viel je Figur dazukommen kann.
pub const GAP: f64 = 0.9;
pub const LOOSE: f64 = 0.5;
/// Rundung beim Vergleich mit dem Mindestabstand.
const EPS: f64 = 1e-6;
/// Rand der Stufe, den niemand als Platz bekommt.
const EDGE: f64 = 1.0;
/// So viele Units hinter dem ersten freien Platz gehört jemand noch zur Reihe.
const BEHIND: f64 = 6.0;
/// Reicht der Platz nicht, stehen sie enger: Anteil des Abstands und ob Bauplätze in der Reihe frei bleiben.
const PASSES: [(f64, bool); 5] = [(1.0, true), (1.0, false), (0.5, false), (0.25, false), (0.1, false)];

/// Wozu jemand einen Platz belegt.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Duty {
    /// Kein Platz: unterwegs, auf dem Turm
    #[default]
    None,
    /// Aus dem Spielstand: steht noch dort, wo er beim Speichern war
    Loaded,
    Gate,
    /// Gegenfeuer kurz vor der Mauer (NW10.3)
    Sally,
    /// Am Heilplatz (NW10.4)
    Rest,
    /// Hinter einem Baum vor der Mauer (B-1431)
    Hide,
    Boss,
    Halt,
    Squad,
    Follow,
    Shelter,
    Idle,
    Work,
    Wait,
}

/// Zweck eines Platzes; ändert er sich, sucht die Figur einen neuen.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Key {
    pub duty: Duty,
    /// Richtung, in die die Reihe wächst (±1), sonst 0
    pub back: f64,
    /// Gruppe, Ort der Front oder Mitte
    pub of: i64,
}

impl Key {
    pub fn new(duty: Duty) -> Self {
        Self {
            duty,
            ..Self::default()
        }
    }

    /// Zweck, der an einem Ort hängt.
    pub fn at(duty: Duty, x: f64) -> Self {
        let of = i64::from_ne_bytes(x.to_bits().to_ne_bytes());
        Self { of, ..Self::new(duty) }
    }
}

/// Der Platz einer Figur; ohne JSON.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Spot {
    pub key: Key,
    /// Bezugsort, mit dem der Platz wandert
    base: f64,
    /// Der Platz
    pub x: f64,
    /// Von hier aus wirkt, wer auf seinem Platz steht
    pub front: f64,
    /// Der Bezugsort ist gerade gewandert: noch prüfen, ob der neue Platz frei ist
    moved: bool,
    /// In diesem Takt gebraucht
    pub(super) live: bool,
}

/// Eine Reihe: Sie beginnt `start` Units vom Bezugsort `base` und wächst in Richtung `key.back`.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Row {
    pub key: Key,
    pub base: f64,
    pub start: f64,
    pub front: f64,
}

/// Der Ort, von dem aus die Truppe wirkt: auf ihrem Platz die Front der Reihe bzw. ihre Arbeit, sonst sie selbst.
pub(crate) fn effect_x(t: &Troop) -> f64 {
    if t.spot.key.duty != Duty::None && (t.x - t.spot.x).abs() < ARRIVE {
        t.spot.front
    } else {
        t.x
    }
}

/// Belegt beim Laden den Platz, an dem die Truppe `ti` gespeichert wurde: Danach steht jeder dort, wo er stand.
pub(crate) fn restore(w: &mut World, ti: usize) {
    if !crate::world::vals(w).native_rules {
        return;
    }
    let t = &mut w.troops[ti];
    t.spot = Spot {
        key: Key::new(Duty::Loaded),
        x: t.x,
        front: t.x,
        ..Spot::default()
    };
}

/// Belegt genau den Ort `x`; ob er frei ist, prüft der Aufrufer.
pub(super) fn stand(t: &mut Troop, key: Key, x: f64) {
    t.spot = Spot::default();
    (t.spot.key, t.spot.base, t.spot.x, t.spot.front, t.spot.live) = (key, x, x, x, true);
}

/// Gibt den Platz frei, den die Truppe in diesem Takt nicht gebraucht hat.
pub(super) fn release(t: &mut Troop) {
    if !t.spot.live {
        t.spot = Spot::default();
    }
}

/// Der Platz der Truppe `ti` in der Reihe `row`.
pub(crate) fn in_row(w: &mut World, ti: usize, row: Row) -> f64 {
    let row = Row {
        base: dry(&w.flood_zones, row.base),
        front: dry(&w.flood_zones, row.front),
        ..row
    };
    let old = w.troops[ti].spot;
    let mut new = Spot {
        key: row.key,
        base: row.base,
        x: old.x,
        front: row.front,
        moved: false,
        live: true,
    };
    let keeps = if old.key == row.key {
        new.x += row.base - old.base;
        new.moved = row.base != old.base;
        let beyond = (new.x - w.hub_x) * (row.base - w.hub_x) < 0.0; // hinter der Burg endet der Hof an der anderen Mauer
        if new.moved {
            row.key.duty != Duty::Follow || row.adopts(w, ti, new.x, true)
        } else {
            (!old.moved || free(w, ti, new.x)) && (!(old.moved || beyond) || within(row.bounds(w), new.x))
        }
    } else {
        let stood = || row.adopts(w, ti, old.x, false) || row.joined(w, ti, old.x);
        old.key.duty == Duty::Loaded && free(w, ti, old.x) && stood()
    };
    if !keeps {
        new.x = row.search(w, ti, new.moved);
    }
    w.troops[ti].spot = new;
    new.x
}

/// Der freie Platz, der `want` am nächsten liegt, höchstens `reach` Units weg; der Erste steht genau dort. Wer an der
/// äußersten Mauer oder dahinter steht, bleibt innen.
pub(crate) fn beside(w: &mut World, ti: usize, key: Key, want: f64, reach: f64) -> f64 {
    let old = w.troops[ti].spot;
    if old.key == key && old.base == want && !in_zone(&w.flood_zones, old.x) {
        w.troops[ti].spot.live = true;
        return old.x;
    }
    let x = near(w, ti, want, reach);
    w.troops[ti].spot = Spot {
        key,
        base: want,
        x,
        front: want,
        moved: false,
        live: true,
    };
    x
}

/// Der Arbeitsplatz der Truppe `ti` am Gebäude oder Knoten bei `x`; ohne native Regeln der Ort selbst.
pub(crate) fn work_x(w: &mut World, native: bool, ti: usize, x: f64) -> f64 {
    const ARM: f64 = 3.0;
    if native {
        beside(w, ti, Key::new(Duty::Work), x, ARM)
    } else {
        x
    }
}

impl Row {
    /// Grenzen der Reihe: am Posten der Hof zwischen den äußersten Mauern, beim Gegenfeuer bis zum Ersten davor, sonst die
    /// Stufe.
    fn bounds(&self, w: &World) -> (f64, f64) {
        let ((lo, hi), first) = (self.home(w), self.first());
        if self.key.duty == Duty::Sally {
            (lo.min(first), hi.max(first))
        } else {
            (lo, hi)
        }
    }

    /// Hier findet jeder Platz, für den in der Reihe keiner mehr ist: nie vor der Mauer.
    fn home(&self, w: &World) -> (f64, f64) {
        if matches!(self.key.duty, Duty::Gate | Duty::Sally) {
            yard(w)
        } else {
            stage(w)
        }
    }

    /// Der Anfang der Reihe.
    fn first(&self) -> f64 {
        self.base + self.key.back * self.start
    }

    /// Der erste freie Platz ab dem Anfang der Reihe; mit `own` zählt nur, wer zur selben Reihe gehört. Das Gefolge weicht
    /// Gebäuden nicht aus, es zieht ja weiter; ist hinter dem Monarchen alles voll, sammelt es sich um ihn herum.
    fn search(&self, w: &World, ti: usize, own: bool) -> f64 {
        let (bounds, taken) = (self.bounds(w), Taken::of(w, ti, own.then_some(self.key)));
        let first = self.first();
        let home = self.home(w);
        let follows = self.key.duty == Duty::Follow;
        let passes = PASSES.iter().filter(|p| !(p.1 && follows));
        let found = passes.map(|p| taken.first_free(first, self.key.back, *p));
        let crowded = |x: f64| follows && !own && self.behind(x) > self.behind(self.search(w, ti, true)) + BEHIND;
        let mut fits = found.filter(|x| within(bounds, *x));
        fits.next()
            .filter(|x| !crowded(*x))
            .unwrap_or_else(|| near(w, ti, first.clamp(home.0, home.1.max(home.0)), f64::INFINITY))
    }

    /// So weit steht `x` hinter dem Bezugsort.
    fn behind(&self, x: f64) -> f64 {
        (x - self.base) * self.key.back
    }

    /// Passt der Platz `x` in diese Reihe, oder liegt er zu weit hinter dem ersten freien? So geht weiter, wer beim Speichern
    /// noch unterwegs war, und das Gefolge schließt auf, wenn der Monarch das Gedränge am Tor verlässt.
    fn adopts(&self, w: &World, ti: usize, x: f64, own: bool) -> bool {
        self.behind(x) >= self.start - EPS
            && within(self.bounds(w), x)
            && self.behind(x) <= self.behind(self.search(w, ti, own)) + BEHIND
    }

    /// Hängt `x` an der Reihe: vom Anfang bis dorthin steht immer wieder ein Kämpfer derselben Seite? Dann stand dort beim
    /// Speichern jemand, auch wenn vorn inzwischen einer fehlt.
    fn joined(&self, w: &World, ti: usize, x: f64) -> bool {
        let side = |t: &Troop| t.anchor_x < w.hub_x;
        let mates = w.troops.iter().enumerate().filter(|(oi, o)| {
            let stands = *oi != ti && o.spot.key.duty != Duty::None;
            stands && !o.serving() && !o.is_wild() && side(o) == side(&w.troops[ti])
        });
        let range = (self.start - EPS)..=self.behind(x);
        let mut at: Vec<f64> = mates.map(|(_, o)| self.behind(o.spot.x)).collect();
        at.push(self.behind(x));
        at.retain(|d| range.contains(d));
        at.sort_unstable_by(f64::total_cmp);
        let ahead = std::iter::once(self.start).chain(at.iter().copied());
        !at.is_empty() && within(self.bounds(w), x) && at.iter().zip(ahead).all(|(d, last)| d - last <= BEHIND)
    }
}

/// Der freie Platz am nächsten an `want`, höchstens `reach` weg; ist alles voll, stehen sie enger.
fn near(w: &World, ti: usize, want: f64, reach: f64) -> f64 {
    let hof = yard(w);
    let (lo, hi) = if within(hof, want) { hof } else { stage(w) };
    let bounds = (lo.max(want - reach), hi.min(want + reach));
    let taken = Taken::of(w, ti, None);
    for (share, _) in PASSES {
        let ways = [-1.0, 1.0].map(|dir| taken.first_free(want, dir, (share, false)));
        let fits = ways.into_iter().filter(|x| within(bounds, *x));
        if let Some(x) = fits.min_by(|a, b| (a - want).abs().total_cmp(&(b - want).abs())) {
            return x;
        }
    }
    want
}

/// Wo jemand nicht stehen darf, einmal gesammelt für die Suche nach seinem Platz.
struct Taken {
    /// Plätze der anderen und (`true`) Gebäude und Bauplätze, von links nach rechts
    points: Vec<(f64, bool)>,
    /// Lava und Flut (von, bis)
    strips: Vec<(f64, f64)>,
    /// Streuung der Figur
    loose: f64,
}

impl Taken {
    /// Mit `row` zählen von den anderen nur die dieser Reihe.
    fn of(w: &World, ti: usize, row: Option<Key>) -> Self {
        let mut points: Vec<(f64, bool)> = Vec::with_capacity(w.troops.len() + w.sites.len());
        let same = others(w, ti).filter(|o| row.is_none_or(|key| o.key == key));
        points.extend(same.map(|o| (o.x, false)));
        points.extend(w.sites.iter().map(|s| (s.x, true)));
        points.sort_unstable_by(|a, b| a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
        let mut strips: Vec<(f64, f64)> = lava_strips(w).collect();
        strips.extend(w.flood_zones.iter().map(|z| (z.from, z.to)));
        Self {
            points,
            strips,
            loose: LOOSE * scatter(w, ti),
        }
    }

    /// Der erste freie Platz ab `from` in Richtung `dir`, mit dem Anteil `share` des Abstands; mit `sites` bleibt auch vor
    /// Gebäuden frei. Nur auf `from` selbst steht jemand ohne Streuung.
    fn first_free(&self, from: f64, dir: f64, (share, sites): (f64, bool)) -> f64 {
        let gap = GAP * share;
        let n = self.points.len();
        let point = |k: usize| {
            let (x, site) = self.points[if dir > 0.0 { k } else { n - 1 - k }];
            ((x - from) * dir, site && !sites)
        };
        let ends = |s: &(f64, f64)| {
            let (a, b) = ((s.0 - from) * dir, (s.1 - from) * dir);
            (a.min(b), a.max(b))
        };
        let (mut d, mut k, mut room) = (0.0, 0, f64::INFINITY);
        loop {
            if let Some(s) = self.strips.iter().map(ends).find(|s| s.0 < d && d < s.1) {
                d = s.1;
            }
            while k < n && (point(k).1 || point(k).0 + gap <= d) {
                k += 1;
            }
            if k == n {
                break;
            }
            let p = point(k).0;
            if p - gap >= d {
                room = p - gap - d;
                break;
            }
            d = p + gap;
        }
        if d > 0.0 {
            let strip = self.strips.iter().map(|s| ends(s).0 - d).filter(|r| *r >= 0.0);
            d += (self.loose * share).min(strip.fold(room, f64::min));
        }
        from + dir * d
    }
}

/// Die Plätze aller anderen.
fn others(w: &World, ti: usize) -> impl Iterator<Item = &Spot> + '_ {
    let taken = move |(oi, o): &(usize, &Troop)| *oi != ti && o.spot.key.duty != Duty::None;
    w.troops.iter().enumerate().filter(taken).map(|(_, o)| &o.spot)
}

/// Ist der Platz `x` für die Truppe `ti` frei?
fn free(w: &World, ti: usize, x: f64) -> bool {
    others(w, ti).all(|o| (o.x - x).abs() >= GAP - EPS) && off_lava(w, x) && !in_zone(&w.flood_zones, x)
}

fn within((lo, hi): (f64, f64), x: f64) -> bool {
    (lo..=hi).contains(&x)
}

/// Der Hof zwischen den äußersten Mauern; auf einer Seite ohne Mauer reicht er bis zum Rand der Stufe.
pub(super) fn yard(w: &World) -> (f64, f64) {
    let (lo, hi) = stage(w);
    let wall = |side: f64| outer_wall(w, side).map(|s| s.x);
    (wall(-1.0).unwrap_or(lo), wall(1.0).unwrap_or(hi))
}

pub(super) fn stage(w: &World) -> (f64, f64) {
    (EDGE, (w.width_units - EDGE).max(EDGE))
}

/// Die Streuung der Truppe `ti`, 0 bis 1: fest je Seed und Figur.
fn scatter(w: &World, ti: usize) -> f64 {
    Rng::new(&format!("{}:platz:{}", w.level.seed, w.troops[ti].id)).next()
}
