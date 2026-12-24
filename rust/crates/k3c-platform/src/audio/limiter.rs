//! Begrenzer am Ausgang: Fallen viele Klänge zusammen, bleibt die Summe unter der Decke, statt zu übersteuern. Er sieht 4 ms
//! voraus und senkt schon vor der Spitze weich ab, danach kehrt er in gut 0,1 s zurück; was unter der Decke liegt, bleibt
//! unverändert. Reine Rechnung ohne Gerät: Die Soundkarte (`backend::sound`) und das Tonband der Tests hören dasselbe.

use std::collections::VecDeque;

/// Höchster Ausschlag am Ausgang (-2 dB); zwischen den Werten bleibt das Signal so unter -1 dB.
pub const CEILING: f32 = 0.8;
/// Vorschau und zugleich die Verzögerung des Tons.
const LOOK_SECONDS: f32 = 0.004;
/// In dieser Zeit geht der Pegel rund zwei Drittel des Wegs zurück.
const RELEASE_SECONDS: f32 = 0.12;

pub struct Limiter {
    /// die noch nicht ausgegebenen Zeitpunkte, Kanäle verschränkt
    wait: Vec<f32>,
    /// die letzten Pegel; ihr Mittel ist der weiche Übergang
    gains: Vec<f32>,
    sum: f64,
    /// Zeitpunkte der Vorschau, die gesenkt werden müssen, mit aufsteigendem Pegel
    lows: VecDeque<(u64, f32)>,
    now: u64,
    held: f32,
    release: f32,
    /// so viele Zeitpunkte ist nichts zu senken
    calm: usize,
}

impl Limiter {
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_precision_loss,
        clippy::cast_sign_loss
    )]
    pub fn new(channels: u16, rate: u32) -> Limiter {
        let look = ((LOOK_SECONDS * rate as f32) as usize).max(1);
        Limiter {
            wait: vec![0.0; look * usize::from(channels.max(1))],
            gains: vec![1.0; look],
            sum: look as f64,
            lows: VecDeque::with_capacity(look + 2),
            now: 0,
            held: 1.0,
            release: 1.0 - (-1.0 / (RELEASE_SECONDS * rate.max(1) as f32)).exp(),
            calm: look,
        }
    }

    /// Nimmt einen Zeitpunkt (ein Wert je Kanal) auf und legt den verzögerten, begrenzten an seine Stelle. Liefert den Pegel,
    /// mit dem er gesenkt ist (1 = unverändert). Belegt keinen Speicher.
    #[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
    pub fn frame(&mut self, f: &mut [f32]) -> f32 {
        let look = self.gains.len();
        let at = (self.now % look as u64) as usize;
        let peak = f.iter().fold(0.0f32, |m, v| m.max(v.abs()));
        self.hold(if peak > CEILING { CEILING / peak } else { 1.0 });
        let gain = if self.calm > look {
            1.0
        } else {
            self.sum += f64::from(self.held) - f64::from(self.gains[at]);
            self.gains[at] = self.held;
            if self.calm == look {
                self.sum = look as f64; // Rundungsreste sammeln sich nicht an
            }
            ((self.sum / look as f64) as f32).min(1.0)
        };
        let n = f.len();
        for (v, w) in f.iter_mut().zip(self.wait.iter_mut().skip(at * n)) {
            let out = std::mem::replace(w, *v) * gain;
            *v = out;
        }
        self.now += 1;
        gain
    }

    /// Hält den kleinsten nötigen Pegel der Vorschau und lässt ihn danach langsam wieder steigen.
    fn hold(&mut self, need: f32) {
        if need < 1.0 {
            while self.lows.back().is_some_and(|l| l.1 >= need) {
                self.lows.pop_back();
            }
            self.lows.push_back((self.now, need));
        }
        let look = self.gains.len() as u64;
        while self.lows.front().is_some_and(|l| l.0 + look < self.now) {
            self.lows.pop_front();
        }
        let back = self.held + (1.0 - self.held) * self.release;
        // Knapp unter 1 gingen die Schritte in der Rundung verloren
        let back = if back > 0.999 { 1.0 } else { back };
        self.held = self.lows.front().map_or(back, |l| back.min(l.1));
        self.calm = if self.held < 1.0 {
            0
        } else {
            self.calm.saturating_add(1)
        };
    }
}

#[cfg(test)]
#[path = "limiter_tests.rs"]
mod limiter_tests;
