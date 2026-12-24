//! Münzen am Beutel des knappen Modus: Aufgesammeltes fliegt in kleinem Bogen heran, hüpft einmal auf und sinkt hinein,
//! Bezahltes springt heraus. Die Zahl zählt mit jeder Münze; am Ende steht immer der Stand der Simulation da. Reine
//! Rechnung aus Goldstand und Zeit, die Streuung kommt aus der laufenden Nummer der Münze.

use std::fmt::Write;

/// Höchstens so viele Münzen sind zugleich unterwegs; was darüber hinausgeht, zählt sofort.
pub const MOST: usize = 12;
/// Abstand zweier Münzen, Flug bis zum Beutel, Hüpfer und Versinken, Sprung heraus (Sekunden).
const GAP: f64 = 0.07;
pub const FLIGHT: f64 = 0.52;
const HOP: f64 = 0.24;
const SINK: f64 = 0.13;
const LEAP: f64 = 0.72;
/// So lange leuchtet die Zahl nach der letzten Münze nach.
const GLOW: f64 = 0.6;
/// Höhe von Bogen und Hüpfer in Pixeln bei 1080 Zeilen.
const ARC: f64 = 46.0;
const HOP_UP: f64 = 19.0;

/// Eine Münze unterwegs.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Piece {
    live: bool,
    /// springt heraus, statt hineinzufliegen
    pub out: bool,
    /// Alter in Sekunden, negativ: wartet noch
    pub age: f64,
    pub nr: u32,
    worth: i64,
    booked: bool,
}

/// Lage einer Münze: Pixel bei 1080 Zeilen ab der Öffnung des Beutels, Größe, Deckkraft, Phase der Drehung.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Pose {
    pub x: f64,
    pub y: f64,
    pub size: f64,
    pub alpha: f64,
    pub turn: f64,
}

/// Feste Streuung 0..1 aus der Nummer.
fn spread(nr: u32, salt: f64) -> f64 {
    (f64::from(nr % 4096) * 0.618_034 + salt).fract()
}

/// Zahl der Münzen für einen Betrag: kleine Beträge einzeln, große mit mehr Gold je Münze.
pub fn pieces(amount: i64) -> usize {
    match amount {
        ..=5 => amount.max(0) as usize,
        6..=12 => 6,
        13..=30 => 7,
        31..=80 => 8,
        _ => 9,
    }
}

impl Piece {
    fn length(&self) -> f64 {
        if self.out { LEAP } else { FLIGHT + HOP + SINK }
    }

    /// Lage zum Alter `age`; `from` ist der Weg von der Öffnung zum Anfang des Flugs. `None`: nicht zu sehen.
    pub fn pose(&self, age: f64, from: (f64, f64)) -> Option<Pose> {
        if !self.live || age < 0.0 || age >= self.length() {
            return None;
        }
        let (a, b) = (spread(self.nr, 0.13), spread(self.nr, 0.57));
        let turn = age * 2.2 + a;
        if self.out {
            let t = age / LEAP;
            return Some(Pose {
                x: (54.0 + 74.0 * a) * t,
                y: -(170.0 + 60.0 * b) * t + 330.0 * t * t,
                size: 0.8 + 0.2 * (t * 6.0).min(1.0),
                alpha: (t * 9.0).min(1.0) * ((1.0 - t) * 3.2).min(1.0),
                turn,
            });
        }
        // Ziel auf dem Haufen, nicht jede Münze an derselben Stelle
        let to = 16.0 * (b - 0.5);
        if age < FLIGHT {
            let t = age / FLIGHT;
            let e = t * (0.45 + 0.55 * t);
            return Some(Pose {
                x: from.0 * (1.0 - e) + to * e + 40.0 * (a - 0.5) * (1.0 - e),
                y: from.1 * (1.0 - e) + 30.0 * (b - 0.5) * (1.0 - e) - ARC * 4.0 * t * (1.0 - t),
                size: 1.0,
                alpha: (t * 5.0).min(1.0),
                turn,
            });
        }
        let s = (age - FLIGHT) / HOP;
        if s < 1.0 {
            return Some(Pose {
                x: to * (1.0 - 0.5 * s),
                y: -HOP_UP * 4.0 * s * (1.0 - s),
                size: 1.0,
                alpha: 1.0,
                turn,
            });
        }
        let s = (age - FLIGHT - HOP) / SINK;
        Some(Pose {
            x: to * 0.5,
            y: 11.0 * s,
            size: 1.0 - 0.15 * s,
            alpha: 1.0 - s,
            turn,
        })
    }
}

/// Gedämpfte Feder um 0, stetig auch bei mehreren Stößen; `at` liegt zwischen den letzten beiden Takten.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Spring {
    was: f64,
    now: f64,
    speed: f64,
}

impl Spring {
    pub fn kick(&mut self, v: f64) {
        self.speed = (self.speed + v).clamp(-4.0, 4.0);
    }

    pub fn step(&mut self, dt: f64) {
        self.was = self.now;
        let h = dt / 4.0;
        for _ in 0..4 {
            self.speed += (-520.0 * self.now - 13.0 * self.speed) * h;
            self.now += self.speed * h;
        }
    }

    /// Wert beim Anteil `share` zwischen vorigem (0) und letztem Takt (1).
    pub fn at(&self, share: f64) -> f64 {
        self.was + (self.now - self.was) * share
    }
}

/// Coins sind Beutel und Münzen eines Spielers.
#[derive(Debug, Default)]
pub struct Coins {
    list: [Piece; MOST],
    nr: u32,
    gold: Option<i64>,
    shown: i64,
    /// die gezeigte Zahl als Text
    pub text: String,
    /// Der Beutel federt: negativ gestaucht, positiv gestreckt
    pub spring: Spring,
    glow: f64,
}

impl Coins {
    /// Ein Takt mit dem Goldstand der Simulation.
    pub fn step(&mut self, gold: i64, dt: f64) {
        let before = self.gold.replace(gold);
        let change = gold - before.unwrap_or(gold);
        if change != 0 {
            self.throw(change);
        }
        self.glow = (self.glow - dt).max(0.0);
        let mut open = 0;
        for c in self.list.iter_mut().filter(|c| c.live) {
            c.age += dt;
            let due = if c.out { 0.0 } else { FLIGHT };
            if !c.booked && c.age >= due {
                c.booked = true;
                self.glow = GLOW;
                self.spring.kick(if c.out { 1.5 } else { -2.1 });
            }
            c.live = c.age < c.length();
            if !c.booked {
                open += if c.out { -c.worth } else { c.worth };
            }
        }
        self.spring.step(dt);
        // Was noch fliegt, zählt noch nicht; was noch herausspringt, ist noch da
        let shown = (gold - open).max(0);
        if before.is_none() || shown != self.shown {
            self.shown = shown;
            self.text.clear();
            let _ = write!(self.text, "{shown}");
        }
    }

    /// Schickt Münzen für die Änderung los, hinter denen her, die noch warten.
    fn throw(&mut self, change: i64) {
        let (out, amount) = (change < 0, change.abs());
        let n = pieces(amount).min(self.list.iter().filter(|c| !c.live).count());
        let last = self.list.iter().filter(|c| c.live && c.out == out).map(|c| c.age);
        let mut age = last.fold(GAP, f64::min).min(GAP) - GAP;
        let (each, mut rest) = (amount / (n as i64).max(1), amount % (n as i64).max(1));
        for c in self.list.iter_mut().filter(|c| !c.live).take(n) {
            *c = Piece {
                live: true,
                out,
                age,
                nr: self.nr,
                worth: each + i64::from(rest > 0),
                booked: false,
            };
            self.nr = self.nr.wrapping_add(1);
            rest -= 1;
            age -= GAP;
        }
    }

    /// Die Münzen, die gerade unterwegs sind.
    pub fn flying(&self) -> impl Iterator<Item = &Piece> {
        self.list.iter().filter(|c| c.live)
    }

    /// Leuchten der Zahl 0..1, klingt weich ab.
    pub fn glow(&self) -> f64 {
        let t = self.glow / GLOW;
        t * t * (3.0 - 2.0 * t)
    }

    pub fn shown(&self) -> i64 {
        self.shown
    }
}

#[cfg(test)]
#[path = "coins_tests.rs"]
mod coins_tests;
