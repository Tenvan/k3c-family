//! Tongerät über rodio (cpal): Klänge als 16-Bit-Samples halten, je Stimme eine eigene Quelle am Mischer mit gleitender
//! Lautstärke; eine Schleife springt in denselben Samples zurück auf den Anfang. Räume hallen neben den Stimmen nach, hinter allem
//! liegt der Begrenzer.
//! Einziger Ort mit `rodio` (samt der Stimme in `sound_voice.rs`).
//!
//! Gerätefehler (Fehler-Rückruf von cpal) setzen `failed` mit Warnung genau einmal; danach spielt nichts mehr
//! (stumm bis zum Neustart wie Go `audio/output.go`, B-805).

use std::io::Cursor;
use std::num::NonZero;
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use rodio::mixer::{Mixer, MixerSource, mixer};
use rodio::{CpalErrorKind, Decoder, DeviceSinkBuilder, MixerDeviceSink, Source};

use crate::audio::{AudioOut, Echo, Hall, Limiter, Pcm, Room, SoundId, VoiceId};
use crate::log;

#[path = "sound_voice.rs"]
mod voice;

use voice::{Knob, Play, vol};

/// Höchstens so viele gleichzeitige Stimmen; darüber weist das Gerät den neuen Klang ab (Last im Mixer begrenzt).
pub const MAX_VOICES: usize = 32;

/// Fatale Gerätefehler (Gerät weg, Rechte, Backend); Aussetzer wie Xrun oder Gerätewechsel sind es nicht.
fn fatal(kind: CpalErrorKind) -> bool {
    matches!(
        kind,
        CpalErrorKind::DeviceNotAvailable
            | CpalErrorKind::HostUnavailable
            | CpalErrorKind::PermissionDenied
            | CpalErrorKind::BackendError
    )
}

/// Dekodiert OGG (Vorbis), MP3 oder WAV vollständig in den Speicher.
pub fn decode(bytes: &[u8]) -> Result<Pcm, String> {
    let d = Decoder::new(Cursor::new(bytes.to_vec())).map_err(|e| e.to_string())?;
    let (channels, rate) = (d.channels().get(), d.sample_rate().get());
    let samples: Arc<[i16]> = d.map(pcm16).collect();
    if samples.is_empty() {
        return Err("Klang ohne Samples".into());
    }
    Ok(Pcm {
        samples,
        channels,
        rate,
    })
}

/// Rundet auf 16 Bit; Werte außerhalb von -1 … 1 stoßen an.
#[allow(clippy::cast_possible_truncation)]
fn pcm16(v: f32) -> i16 {
    (v.clamp(-1.0, 1.0) * f32::from(i16::MAX)).round() as i16
}

/// Ausgang des Mischers hinter dem Begrenzer; endet nie, ohne Stimmen gibt er Stille.
struct Master {
    voices: MixerSource,
    limiter: Limiter,
    /// der laufende Zeitpunkt, ein Wert je Kanal
    frame: Vec<f32>,
    at: usize,
}

impl Master {
    fn new(voices: MixerSource) -> Master {
        let channels = voices.channels().get();
        Master {
            limiter: Limiter::new(channels, voices.sample_rate().get()),
            frame: vec![0.0; usize::from(channels)],
            at: usize::from(channels),
            voices,
        }
    }
}

impl Iterator for Master {
    type Item = f32;
    fn next(&mut self) -> Option<f32> {
        if self.at >= self.frame.len() {
            for v in &mut self.frame {
                *v = self.voices.next().unwrap_or(0.0);
            }
            self.limiter.frame(&mut self.frame);
            self.at = 0;
        }
        self.at += 1;
        self.frame.get(self.at - 1).copied()
    }
}

impl Source for Master {
    fn current_span_len(&self) -> Option<usize> {
        None
    }
    fn channels(&self) -> NonZero<u16> {
        self.voices.channels()
    }
    fn sample_rate(&self) -> NonZero<u32> {
        self.voices.sample_rate()
    }
    fn total_duration(&self) -> Option<Duration> {
        None
    }
}

/// Ein Raum als Quelle am Mischer: hört auf die Anteile der Stimmen und gibt nur den Nachklang. Endet nie.
struct Chamber {
    voices: MixerSource,
    hall: Hall,
    /// der laufende Zeitpunkt, links und rechts
    frame: [f32; 2],
    at: usize,
}

impl Chamber {
    fn new(voices: MixerSource, room: &Room) -> Chamber {
        Chamber {
            hall: Hall::new(room, voices.sample_rate().get()),
            voices,
            frame: [0.0; 2],
            at: 0,
        }
    }
}

impl Iterator for Chamber {
    type Item = f32;
    fn next(&mut self) -> Option<f32> {
        let channels = usize::from(self.voices.channels().get());
        if self.at == 0 {
            let sum: f32 = (0..channels).map(|_| self.voices.next().unwrap_or(0.0)).sum();
            // rodio legt Mono und Stereo nur auf die ersten beiden Kanäle; auch an 5.1 und 7.1 teilt darum höchstens zwei
            self.frame = self.hall.frame(sum / channels.min(2) as f32);
        }
        let v = match (channels, self.at) {
            (1, _) => (self.frame[0] + self.frame[1]) / 2.0,
            (_, side) => self.frame.get(side).copied().unwrap_or(0.0),
        };
        self.at = (self.at + 1) % channels;
        Some(v)
    }
}

impl Source for Chamber {
    fn current_span_len(&self) -> Option<usize> {
        None
    }
    fn channels(&self) -> NonZero<u16> {
        self.voices.channels()
    }
    fn sample_rate(&self) -> NonZero<u32> {
        self.voices.sample_rate()
    }
    fn total_duration(&self) -> Option<Duration> {
        None
    }
}

/// Tonausgabe am Gerät.
pub struct Sound {
    voices: Vec<(VoiceId, Arc<Knob>)>,
    /// Eingang des Mischers vor dem Begrenzer
    mixer: Mixer,
    /// Kanäle und Rate des Mischers
    format: (NonZero<u16>, NonZero<u32>),
    /// Eingänge der Räume
    rooms: Vec<Mixer>,
    /// hält den Strom zum Gerät offen
    _sink: MixerDeviceSink,
    /// geladene Klänge, Index = `SoundId`; `None` = freigegeben
    sounds: Vec<Option<Pcm>>,
    next: u32,
    failed: Arc<Mutex<Option<String>>>,
}

/// Öffnet das Standard-Tongerät.
pub fn open() -> Result<Box<dyn AudioOut>, String> {
    let failed = Arc::new(Mutex::new(None::<String>));
    let flag = failed.clone();
    let mut sink = DeviceSinkBuilder::from_default_device()
        .map_err(|e| e.to_string())?
        .with_error_callback(move |e| {
            if !fatal(e.kind()) {
                return;
            }
            let mut f = flag.lock().unwrap_or_else(|p| p.into_inner());
            if f.is_none() {
                log::warn("🤒 Tongerät ausgefallen, Spiel läuft stumm weiter", &[("grund", &e)]);
                *f = Some(e.to_string());
            }
        })
        .open_stream()
        .map_err(|e| e.to_string())?;
    sink.log_on_drop(false);
    let format = (sink.config().channel_count(), sink.config().sample_rate());
    let (input, output) = mixer(format.0, format.1);
    sink.mixer().add(Master::new(output));
    Ok(Box::new(Sound {
        voices: Vec::new(),
        mixer: input,
        format,
        rooms: Vec::new(),
        _sink: sink,
        sounds: Vec::new(),
        next: 0,
        failed,
    }))
}

impl Sound {
    fn start(&mut self, sound: SoundId, volume: f32, looped: bool, echo: Option<Echo>) -> Option<VoiceId> {
        self.voices.retain(|(_, k)| !k.done.load(Ordering::Relaxed));
        let pcm = self.sounds.get(sound.0 as usize)?.clone()?;
        if self.failed().is_some() || self.voices.len() >= MAX_VOICES {
            return None;
        }
        let id = VoiceId(self.next);
        self.next += 1;
        let knob = Knob::new(volume);
        if let Some((e, room)) = echo.and_then(|e| Some((e, self.rooms.get(e.room)?))) {
            let mut sent = Play::new(pcm.clone(), looped, Arc::clone(&knob));
            sent.share = vol(e.share);
            room.add(sent);
        }
        self.mixer.add(Play::new(pcm, looped, Arc::clone(&knob)));
        self.voices.push((id, knob));
        Some(id)
    }

    fn voice(&self, v: VoiceId) -> Option<&Knob> {
        self.voices.iter().find(|(id, _)| *id == v).map(|(_, k)| k.as_ref())
    }
}

impl AudioOut for Sound {
    fn load(&mut self, bytes: &[u8]) -> Result<SoundId, String> {
        Ok(self.add(decode(bytes)?))
    }

    fn add(&mut self, pcm: Pcm) -> SoundId {
        self.sounds.push(Some(pcm));
        SoundId(self.sounds.len() as u32 - 1)
    }

    fn free(&mut self, sound: SoundId) {
        if let Some(s) = self.sounds.get_mut(sound.0 as usize) {
            *s = None;
        }
    }

    fn play(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        self.start(sound, volume, false, None)
    }

    fn play_loop(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        self.start(sound, volume, true, None)
    }

    fn play_in(&mut self, sound: SoundId, volume: f32, looped: bool, echo: Option<Echo>) -> Option<VoiceId> {
        self.start(sound, volume, looped, echo)
    }

    fn set_rooms(&mut self, rooms: &[Room]) {
        for room in rooms.iter().skip(self.rooms.len()) {
            let (input, output) = mixer(self.format.0, self.format.1);
            self.mixer.add(Chamber::new(output, room));
            self.rooms.push(input);
        }
    }

    fn hold(&mut self, voice: VoiceId, on: bool) {
        if let Some(k) = self.voice(voice) {
            k.hold.store(on, Ordering::Relaxed);
        }
    }

    fn set_volume(&mut self, voice: VoiceId, volume: f32) {
        if let Some(k) = self.voice(voice) {
            k.set(volume);
        }
    }

    fn stop(&mut self, voice: VoiceId) {
        if let Some(i) = self.voices.iter().position(|(id, _)| *id == voice) {
            self.voices.swap_remove(i).1.stop.store(true, Ordering::Relaxed);
        }
    }

    fn playing(&self, voice: VoiceId) -> bool {
        self.failed().is_none() && self.voice(voice).is_some_and(|k| !k.done.load(Ordering::Relaxed))
    }

    fn failed(&self) -> Option<String> {
        self.failed.lock().unwrap_or_else(|p| p.into_inner()).clone()
    }
}

#[cfg(test)]
#[path = "sound_tests.rs"]
mod sound_tests;
