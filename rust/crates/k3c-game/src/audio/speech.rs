//! Der Erzähler (B-1520, B-1572): eine einzige Stimme. Endet sein Film vorzeitig, blendet er mitten im Satz kurz aus, und erst
//! danach beginnt der nächste. Seine Sätze lädt der Vorrat (`store`) erst mit dem Film, nur für dessen Welt und Sprache, und gibt
//! sie eine Weile danach wieder frei.

use k3c_platform::{AudioOut, VoiceId};

use super::output::f32v;
use super::store::Store;
use super::voice::file_of;

/// Takte, in denen ein abgebrochener Satz ausblendet (rund 0,15 s).
const FADE_TICKS: u32 = 5;

/// Der Satz, der gerade klingt.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Line {
    /// Nummer des Einsatzes; derselbe Satz mit neuer Nummer beginnt von vorn
    pub id: u64,
    pub file: &'static str,
    /// Pegel 0 … 1 vor der Bus-Lautstärke
    pub gain: f64,
}

/// Planer: wer wann spricht.
#[derive(Debug, Default)]
pub struct Speaker {
    now: Option<(&'static str, Line)>,
    /// Takte seit dem Abbruch, 0 = der Satz läuft
    fading: u32,
    starts: u64,
}

impl Speaker {
    /// Ein Takt, in dem der Film den Satz `said` spricht (`None` = keinen).
    pub fn say(&mut self, said: Option<&'static str>) -> Option<Line> {
        if let Some((text, line)) = &mut self.now {
            if self.fading == 0 && said == Some(*text) {
                return Some(*line);
            }
            self.fading += 1;
            if self.fading < FADE_TICKS {
                line.gain = 1.0 - f64::from(self.fading) / f64::from(FADE_TICKS);
                return Some(*line);
            }
            (self.now, self.fading) = (None, 0);
        }
        let (text, file) = said.and_then(|s| Some((s, file_of(s)?)))?;
        self.starts += 1;
        let line = Line {
            id: self.starts,
            file,
            gain: 1.0,
        };
        self.now = Some((text, line));
        Some(line)
    }
}

/// Gerät: die Stimme zum Satz.
#[derive(Debug, Default)]
pub struct Speech {
    id: u64,
    p: Option<VoiceId>,
}

impl Speech {
    /// Bringt die Stimme auf Stand. Lädt der Satz noch, setzt er später ein, aber nie erst im Ausblenden.
    pub fn follow(&mut self, line: Option<Line>, bus: f64, store: &mut Store, ctx: &mut dyn AudioOut) {
        let Some(line) = line else {
            return self.hush(ctx);
        };
        if line.id != self.id {
            self.hush(ctx);
            self.id = line.id;
        }
        let volume = f32v(line.gain * bus);
        if let Some(p) = self.p {
            if ctx.playing(p) {
                ctx.set_volume(p, volume); // zu Ende gesprochen bleibt er still
            }
        } else if let Some(sound) = store.get(line.file).filter(|_| volume > 0.0 && line.gain >= 1.0) {
            self.p = ctx.play(sound, volume);
        }
    }

    pub fn hush(&mut self, ctx: &mut dyn AudioOut) {
        if let Some(p) = self.p.take() {
            ctx.stop(p);
        }
    }
}

#[cfg(test)]
#[path = "speech_tests.rs"]
mod speech_tests;
