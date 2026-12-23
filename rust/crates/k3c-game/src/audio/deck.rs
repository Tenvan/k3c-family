//! Das Mischpult der Musik (B-1338): blendet Stücke mit eigenen Zeiten für Aus, Pause und Ein und lässt einmalige Stücke
//! (Warnung, Entwarnung) zu Ende klingen. Reine Logik im Takt von Listen.
//!
//! Ersetzt den festen 2-s-Wechsel des Ports (`Fader`): Die Tageszeit braucht einen langen Abschied und einen kurzen Einsatz,
//! die Warnung sofort den vollen Pegel, der Kampf schleicht sich unter die ausklingende Warnung.

use serde::Deserialize;

use super::music::TPS;

/// So viele Stücke klingen höchstens zugleich (Abschied, neues Stück, Warnung, Kampf).
pub const VOICES: usize = 4;

/// Zeiten eines Wechsels in Sekunden (data/sounds.json › mischung › uebergaenge).
#[derive(Clone, Copy, Debug, Default, PartialEq, Deserialize)]
pub struct Change {
    /// Ausblenden des laufenden Stücks; unendlich (fehlt in der Datei) = es klingt von selbst zu Ende
    #[serde(rename = "aus", default = "to_the_end")]
    pub out: f64,
    /// Zeit bis zum Einsatz des neuen Stücks
    #[serde(rename = "pause")]
    pub wait: f64,
    /// Einblenden des neuen Stücks; 0 = sofort
    #[serde(rename = "ein")]
    pub rise: f64,
}

fn to_the_end() -> f64 {
    f64::INFINITY
}

/// Ein Musikstück mit seinem Pegel 0 … 1 (vor Bus-Lautstärke); Slot "" = keins.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct MusicVoice {
    pub slot: &'static str,
    /// 0 während der Pause vor dem Einsatz: Die Wiedergabe kann das Stück schon laden
    pub gain: f64,
    /// Nummer des Einsatzes; derselbe Slot mit neuer Nummer beginnt von vorn
    pub id: i64,
    /// spielt einmal statt in Schleife
    pub once: bool,
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
struct Part {
    voice: MusicVoice,
    /// Takte seit dem Einsatz, negativ davor
    age: i64,
    rise: i64,
    /// Takte bis zum Ende eines einmaligen Stücks
    length: Option<i64>,
    /// Ausblenden: vergangene und gesamte Takte
    fall: Option<(i64, i64)>,
}

/// Sekunden in Takten, gerundet.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub fn ticks(seconds: f64) -> i64 {
    (seconds * TPS as f64).round() as i64
}

#[allow(clippy::cast_precision_loss)]
fn share(step: i64, total: i64) -> f64 {
    if total <= 0 {
        return 1.0;
    }
    step.clamp(0, total) as f64 / total as f64
}

impl Part {
    /// Pegel mit gleicher Leistung im Übergang: sin hinein, cos hinaus.
    fn gain(&self) -> f64 {
        use std::f64::consts::FRAC_PI_2;
        if self.age < 0 {
            return 0.0;
        }
        let up = (FRAC_PI_2 * share(self.age, self.rise)).sin();
        let down = self
            .fall
            .map_or(1.0, |(step, total)| (FRAC_PI_2 * share(step, total)).cos());
        up * down
    }

    fn over(&self) -> bool {
        self.fall.is_some_and(|(step, total)| step >= total) || self.length.is_some_and(|l| self.age >= l)
    }
}

/// Die klingenden Stücke; das letzte ist das aktuelle.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Deck {
    parts: Vec<Part>,
    /// Slot des aktuellen Stücks ("" = Stille)
    slot: &'static str,
    starts: i64,
}

impl Deck {
    /// Wechselt zum Stück `slot` ("" = Stille) mit den Zeiten `how`; `length` (Sekunden) = einmaliges Stück. Dasselbe Stück
    /// läuft einfach weiter; kehrt ein ausblendendes zurück, steigt es ohne Sprung vom aktuellen Pegel.
    pub fn play(&mut self, slot: &'static str, how: Change, length: Option<f64>) {
        if slot == self.slot {
            return;
        }
        self.slot = slot;
        self.parts.retain(|p| p.age >= 0 || p.voice.slot == slot);
        let back = self
            .parts
            .iter()
            .position(|p| length.is_none() && !p.voice.once && p.voice.slot == slot);
        for (i, p) in self.parts.iter_mut().enumerate() {
            if Some(i) != back && p.fall.is_none() && how.out.is_finite() {
                p.fall = Some((0, ticks(how.out)));
            }
        }
        if let Some(i) = back {
            let p = self.parts.remove(i);
            self.parts.push(resume(p, ticks(how.rise)));
        } else if !slot.is_empty() {
            self.start(slot, how, length);
        }
    }

    fn start(&mut self, slot: &'static str, how: Change, length: Option<f64>) {
        if self.parts.len() >= VOICES {
            self.parts.remove(0); // das älteste blendet am längsten aus
        }
        self.starts += 1;
        self.parts.push(Part {
            voice: MusicVoice {
                slot,
                gain: 0.0,
                id: self.starts,
                once: length.is_some(),
            },
            age: -ticks(how.wait),
            rise: ticks(how.rise),
            length: length.map(ticks),
            fall: None,
        });
    }

    /// Rückt alle Übergänge um einen Takt vor; verklungene Stücke fallen weg.
    pub fn step(&mut self) {
        for p in &mut self.parts {
            p.age += 1;
            if let Some((step, _)) = p.fall.as_mut() {
                *step += 1;
            }
        }
        self.parts.retain(|p| !p.over());
    }

    /// Das aktuelle Stück zuerst, danach die ausklingenden.
    pub fn voices(&self) -> [MusicVoice; VOICES] {
        let mut out = [MusicVoice::default(); VOICES];
        for (o, p) in out.iter_mut().zip(self.parts.iter().rev()) {
            *o = MusicVoice {
                gain: p.gain(),
                ..p.voice
            };
        }
        out
    }
}

/// Nimmt ein ausblendendes Stück zurück: Es steigt vom aktuellen Pegel weiter (asin, gleiche Kurve).
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
fn resume(p: Part, rise: i64) -> Part {
    let at = p.gain().clamp(0.0, 1.0).asin() * std::f64::consts::FRAC_2_PI;
    Part {
        age: if p.age < 0 {
            p.age
        } else {
            (at * rise as f64).round() as i64
        },
        rise,
        fall: None,
        ..p
    }
}

#[cfg(test)]
#[path = "deck_tests.rs"]
mod deck_tests;
