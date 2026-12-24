//! Ton-Schnittstelle: Klänge laden (OGG, MP3, WAV) und als Stimmen mit Lautstärke und Schleife spielen.
//!
//! `open_audio()` liefert das Gerät oder bei Fehler [`NullAudio`] mit Warnung; headless gibt es nur `NullAudio`.
//! Fällt das Gerät im Lauf aus, meldet `failed()` den Grund und alles läuft stumm weiter (wie Go `audio/output.go`,
//! B-805). Der Ton hängt nicht an `run_window`. Das Gerät selbst steht in `backend/sound.rs`,
//! der Begrenzer am Ausgang in `audio/limiter.rs`, der Hall der Räume in `audio/hall.rs`.

use std::sync::Arc;

use crate::log;

mod hall;
mod limiter;

pub use hall::{Hall, Room};
pub use limiter::Limiter;

/// Handle eines geladenen Klangs.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct SoundId(pub u32);

/// Handle einer spielenden Stimme (je `play` neu, nie wiederverwendet).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct VoiceId(pub u32);

/// Ein dekodierter Klang: verschränkte Samples, Kanäle, Rate. 16 Bit brauchen halb so viel Speicher wie `f32`. Die
/// Samples sind geteilt, eine Stimme kopiert sie nicht.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Pcm {
    pub samples: Arc<[i16]>,
    pub channels: u16,
    pub rate: u32,
}

/// Der Anteil einer Stimme, den sie zusätzlich in einen Raum schickt (0 … 1); `room` zählt wie bei [`AudioOut::set_rooms`].
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Echo {
    pub room: usize,
    pub share: f32,
}

/// Tonausgabe: Klänge laden, Stimmen spielen, Lautstärke je Stimme (0 … 1, wie Go `Player.SetVolume`).
pub trait AudioOut {
    /// Dekodiert OGG, MP3 oder WAV (Rate wie die Datei, Spiel-Dateien haben 44,1 kHz).
    fn load(&mut self, bytes: &[u8]) -> Result<SoundId, String>;
    /// Übernimmt einen schon dekodierten Klang ([`crate::decode_audio`], auch aus einem anderen Faden); kostet im Takt nichts.
    fn add(&mut self, pcm: Pcm) -> SoundId;
    /// Gibt den Speicher des Klangs frei; laufende Stimmen klingen weiter, neue bleiben stumm.
    fn free(&mut self, sound: SoundId);
    /// Spielt den Klang einmal. `None` = abgewiesen: alle Stimmen ([`crate::AUDIO_VOICES`]) belegt, Klang freigegeben oder Gerät
    /// ausgefallen; der Aufrufer entscheidet, ob er es wieder versucht.
    fn play(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId>;
    /// Spielt den Klang in Schleife bis `stop`; `None` wie bei `play`.
    fn play_loop(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId>;
    /// Wie `play` bzw. `play_loop`, dazu klingt der Anteil `echo` in seinem Raum nach. Der direkte Klang ist derselbe; ohne den
    /// Raum klingt die Stimme trocken.
    fn play_in(&mut self, sound: SoundId, volume: f32, looped: bool, _echo: Option<Echo>) -> Option<VoiceId> {
        if looped {
            self.play_loop(sound, volume)
        } else {
            self.play(sound, volume)
        }
    }
    /// Richtet die Räume einmal nach dem Öffnen ein.
    fn set_rooms(&mut self, _rooms: &[Room]) {}
    /// Hält die Stimme an (sie blendet kurz aus und bleibt an ihrer Stelle stehen) oder lässt sie dort weiterklingen. Eine
    /// angehaltene Stimme gilt weiter als klingend und zählt zu den belegten.
    fn hold(&mut self, _voice: VoiceId, _on: bool) {}
    /// Neue Lautstärke; das Gerät gleitet dorthin, ohne Stufen.
    fn set_volume(&mut self, voice: VoiceId, volume: f32);
    /// Beendet die Stimme mit kurzem Ausklingen (kein Knacken).
    fn stop(&mut self, voice: VoiceId);
    /// Wahr, solange die Stimme noch klingt.
    fn playing(&self, voice: VoiceId) -> bool;
    /// Grund, wenn das Gerät ausgefallen ist (dann bleibt alles stumm).
    fn failed(&self) -> Option<String>;
}

/// Stumme Tonausgabe: zählt nur, `playing` ist immer falsch, nie ein Fehler.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct NullAudio {
    pub loads: u32,
    pub plays: u64,
    voices: u32,
}

impl AudioOut for NullAudio {
    fn load(&mut self, _bytes: &[u8]) -> Result<SoundId, String> {
        self.loads += 1;
        Ok(SoundId(self.loads - 1))
    }

    fn add(&mut self, _pcm: Pcm) -> SoundId {
        self.loads += 1;
        SoundId(self.loads - 1)
    }

    fn free(&mut self, _sound: SoundId) {}

    fn play(&mut self, _sound: SoundId, _volume: f32) -> Option<VoiceId> {
        self.plays += 1;
        self.voices += 1;
        Some(VoiceId(self.voices - 1))
    }

    fn play_loop(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        self.play(sound, volume)
    }

    fn set_volume(&mut self, _voice: VoiceId, _volume: f32) {}

    fn stop(&mut self, _voice: VoiceId) {}

    fn playing(&self, _voice: VoiceId) -> bool {
        false
    }

    fn failed(&self) -> Option<String> {
        None
    }
}

/// Öffnet das Standard-Tongerät; fehlt es, stumm mit Warnung.
pub fn open_audio() -> Box<dyn AudioOut> {
    open_audio_with(crate::backend::open_sound)
}

/// Wie [`open_audio`] mit eigenem Öffner (Test des Fehlerpfads).
pub fn open_audio_with(open: impl FnOnce() -> Result<Box<dyn AudioOut>, String>) -> Box<dyn AudioOut> {
    match open() {
        Ok(a) => a,
        Err(e) => {
            log::warn("🤒 Tongerät nicht verfügbar, Spiel läuft stumm", &[("grund", &e)]);
            Box::new(NullAudio::default())
        }
    }
}

#[cfg(test)]
#[path = "audio_tests.rs"]
mod tests;
