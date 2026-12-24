//! Weiche Blenden des knappen Modus (`lean.rs`): Deckkraft, stehender Text, Zeile mit Warteschlange und der Rest eines
//! Balkens, der dem Verlust nachläuft. Reine Rechnung, die Zeit kommt vom Aufrufer.

use super::state::put;

/// Dauer einer Blende in Sekunden.
pub const FADE_SECONDS: f64 = 0.4;

/// Fade ist eine Blende: läuft in `FADE_SECONDS` von 0 nach 1 und zurück, aus jeder Lage ohne Sprung.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Fade(f64);

impl Fade {
    pub fn step(&mut self, on: bool, dt: f64) {
        let d = dt / FADE_SECONDS;
        self.0 = (self.0 + if on { d } else { -d }).clamp(0.0, 1.0);
    }

    /// Deckkraft mit weichem Anfang und Ende.
    pub fn alpha(&self) -> f64 {
        self.0 * self.0 * (3.0 - 2.0 * self.0)
    }

    pub fn gone(&self) -> bool {
        self.0 <= 0.0
    }
}

/// Held ist ein Text, der steht, solange es ihn gibt; beim Ausblenden bleibt der letzte stehen.
#[derive(Debug, Default)]
pub struct Held {
    pub text: String,
    pub fade: Fade,
}

impl Held {
    pub fn step(&mut self, want: &str, dt: f64) {
        if !want.is_empty() {
            put(&mut self.text, want);
        }
        self.fade.step(!want.is_empty(), dt);
    }
}

/// Zeichen über der Zeile des Tages, es bestimmt auch ihr Metall.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Sign {
    #[default]
    None,
    Day,
    Dusk,
    Night,
    Wave,
    /// eine Ebene beim Betreten (`depth.rs`)
    Forest,
    Cave,
    Mine,
    Iron,
    Crystal,
    /// Angriff unter Tage
    Eyes,
}

/// Bleibt einer verdrängten Zeile höchstens so viel Zeit in Sekunden, ist sie gelesen und kommt nicht wieder.
const SEEN_ENOUGH: f64 = 1.0;

/// Line zeigt Texte nacheinander, jeden eine feste Zeit.
#[derive(Debug, Default)]
pub struct Line {
    pub text: String,
    pub sign: Sign,
    pub fade: Fade,
    hold: f64,
    next: Vec<(String, Sign, f64)>,
}

impl Line {
    /// Reiht einen Text für `seconds` ein; steht er schon da, bleibt er länger, wartet er schon, passiert nichts.
    pub fn say(&mut self, text: String, seconds: f64) {
        self.say_as(text, Sign::None, seconds);
    }

    /// Wie `say`, mit einem Zeichen über der Zeile.
    pub fn say_as(&mut self, text: String, sign: Sign, seconds: f64) {
        if text.is_empty() || self.next.iter().any(|(t, _, _)| *t == text) {
            return;
        }
        if self.text == text {
            self.hold = self.hold.max(seconds);
            return;
        }
        self.next.push((text, sign, seconds));
    }

    /// Verdrängt, was steht und wartet: Der Text kommt, sobald die alte Zeile ausgeblendet ist.
    pub fn instead(&mut self, text: String, sign: Sign, seconds: f64) {
        self.next.clear();
        if self.text != text {
            self.hold = 0.0;
        }
        self.say_as(text, sign, seconds);
    }

    /// Blendet die Zeile sofort aus; stand sie erst kurz, kommt sie gleich wieder.
    pub fn yield_place(&mut self) {
        if self.hold > SEEN_ENOUGH {
            self.next.insert(0, (self.text.clone(), self.sign, self.hold));
        }
        self.hold = 0.0;
    }

    pub fn step(&mut self, dt: f64) {
        self.hold = (self.hold - dt).max(0.0);
        self.fade.step(self.hold > 0.0, dt);
        if self.hold > 0.0 || !self.fade.gone() {
            return;
        }
        self.text.clear();
        if !self.next.is_empty() {
            (self.text, self.sign, self.hold) = self.next.remove(0);
            if self.next.len() > 1 {
                self.hold /= 2.0;
            }
        }
    }

    /// Wie weit die Zeile aufgegangen ist: wächst nur beim Einblenden, beim Ausblenden bleibt sie groß.
    pub fn grown(&self) -> f64 {
        if self.hold > 0.0 { self.fade.alpha() } else { 1.0 }
    }
}

/// Zeit, die ein Verlust stehen bleibt, bevor er nachläuft, und das Tempo danach je Sekunde.
const TRAIL_HOLD: f64 = 0.35;
const TRAIL_SPEED: f64 = 0.5;

/// Trail ist das Ende eines Balkens, das dem Verlust hell nachläuft.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Trail {
    share: f64,
    last: f64,
    hold: f64,
}

impl Trail {
    /// Beginnt ohne Verlust bei `share`.
    pub fn reset(&mut self, share: f64) {
        *self = Trail {
            share,
            last: share,
            hold: 0.0,
        };
    }

    pub fn step(&mut self, share: f64, dt: f64) {
        if share < self.last {
            self.hold = TRAIL_HOLD;
        }
        self.last = share;
        self.hold = (self.hold - dt).max(0.0);
        if self.hold <= 0.0 {
            self.share -= TRAIL_SPEED * dt;
        }
        self.share = self.share.max(share);
    }

    /// Anteil 0..1, nie kleiner als der wirkliche.
    pub fn share(&self) -> f64 {
        self.share
    }
}

#[cfg(test)]
#[path = "fade_tests.rs"]
mod fade_tests;
