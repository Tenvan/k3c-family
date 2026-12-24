//! Tongerät über rodio (cpal): Klänge als 16-Bit-Samples halten, je Stimme eine eigene Quelle am Mischer mit gleitender
//! Lautstärke; eine Schleife springt in denselben Samples zurück auf den Anfang. Hinter dem Mischer liegt der Begrenzer.
//! Einziger Ort mit `rodio`.
//!
//! Gerätefehler (Fehler-Rückruf von cpal) setzen `failed` mit Warnung genau einmal; danach spielt nichts mehr
//! (stumm bis zum Neustart wie Go `audio/output.go`, B-805).

use std::io::Cursor;
use std::num::NonZero;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use rodio::mixer::{Mixer, MixerSource, mixer};
use rodio::{CpalErrorKind, Decoder, DeviceSinkBuilder, MixerDeviceSink, Source};

use crate::audio::{AudioOut, Limiter, Pcm, SoundId, VoiceId};
use crate::log;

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

/// Lautstärke auf 0 … 1 (NaN = stumm), wie Go `Player.SetVolume`.
fn vol(v: f32) -> f32 {
    if v.is_nan() { 0.0 } else { v.clamp(0.0, 1.0) }
}

/// Zeit, in der eine Stimme rund zwei Drittel des Wegs zur neuen Lautstärke gleitet: kurz genug für Schläge, lang genug
/// gegen das Kratzen der 30 Stufen je Sekunde, mit denen das Spiel blendet.
const GLIDE_SECONDS: f32 = 0.015;
/// Darunter gilt eine beendete Stimme als verklungen (-80 dB).
const SILENT: f32 = 1e-4;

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

/// Regler einer Stimme, geteilt zwischen Spiel und Tonfaden.
#[derive(Debug, Default)]
struct Knob {
    /// Lautstärke 0 … 1 als Bitmuster eines `f32`
    volume: AtomicU32,
    stop: AtomicBool,
    /// verklungen oder vom Mischer verworfen
    done: AtomicBool,
}

impl Knob {
    fn new(volume: f32) -> Arc<Knob> {
        let k = Knob::default();
        k.set(volume);
        Arc::new(k)
    }

    fn set(&self, volume: f32) {
        self.volume.store(vol(volume).to_bits(), Ordering::Relaxed);
    }

    /// Ziel der Lautstärke: beendet = 0.
    fn want(&self) -> f32 {
        if self.stop.load(Ordering::Relaxed) {
            0.0
        } else {
            f32::from_bits(self.volume.load(Ordering::Relaxed))
        }
    }
}

/// Quelle über die geteilten Samples eines Klangs (ohne Kopie je Stimme, auch in der Schleife).
struct Play {
    pcm: Pcm,
    pos: usize,
    looped: bool,
    knob: Arc<Knob>,
    level: f32,
    glide: f32,
}

impl Play {
    fn new(pcm: Pcm, looped: bool, knob: Arc<Knob>) -> Play {
        let steps = GLIDE_SECONDS * pcm.rate.max(1) as f32;
        Play {
            level: knob.want(),
            glide: 1.0 - (-1.0 / steps).exp(),
            pcm,
            pos: 0,
            looped,
            knob,
        }
    }

    /// Rückt die Lautstärke einmal je Zeitpunkt (alle Kanäle gleich) weiter; falsch, wenn die Stimme verklungen ist.
    fn slide(&mut self) -> bool {
        self.level += (self.knob.want() - self.level) * self.glide;
        self.level > SILENT || !self.knob.stop.load(Ordering::Relaxed)
    }
}

impl Drop for Play {
    fn drop(&mut self) {
        self.knob.done.store(true, Ordering::Relaxed);
    }
}

impl Iterator for Play {
    type Item = f32;
    fn next(&mut self) -> Option<f32> {
        if self.looped && self.pos >= self.pcm.samples.len() {
            self.pos = 0;
        }
        let v = self.pcm.samples.get(self.pos).copied();
        let first = self.pos.is_multiple_of(usize::from(self.pcm.channels.max(1)));
        let Some(v) = v.filter(|_| !first || self.slide()) else {
            self.knob.done.store(true, Ordering::Relaxed);
            return None;
        };
        self.pos += 1;
        Some(f32::from(v) / f32::from(i16::MAX) * self.level)
    }
}

impl Source for Play {
    fn current_span_len(&self) -> Option<usize> {
        (!self.looped).then(|| self.pcm.samples.len().saturating_sub(self.pos))
    }
    fn channels(&self) -> NonZero<u16> {
        NonZero::new(self.pcm.channels).unwrap_or(NonZero::<u16>::MIN)
    }
    fn sample_rate(&self) -> NonZero<u32> {
        NonZero::new(self.pcm.rate).unwrap_or(NonZero::<u32>::MIN)
    }
    fn total_duration(&self) -> Option<Duration> {
        let frames = self.pcm.samples.len() as f64 / f64::from(self.pcm.channels.max(1));
        (!self.looped).then(|| Duration::from_secs_f64(frames / f64::from(self.pcm.rate.max(1))))
    }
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

/// Tonausgabe am Gerät.
pub struct Sound {
    voices: Vec<(VoiceId, Arc<Knob>)>,
    /// Eingang des Mischers vor dem Begrenzer
    mixer: Mixer,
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
    let (input, output) = mixer(sink.config().channel_count(), sink.config().sample_rate());
    sink.mixer().add(Master::new(output));
    Ok(Box::new(Sound {
        voices: Vec::new(),
        mixer: input,
        _sink: sink,
        sounds: Vec::new(),
        next: 0,
        failed,
    }))
}

impl Sound {
    fn start(&mut self, sound: SoundId, volume: f32, looped: bool) -> Option<VoiceId> {
        self.voices.retain(|(_, k)| !k.done.load(Ordering::Relaxed));
        let pcm = self.sounds.get(sound.0 as usize)?.clone()?;
        if self.failed().is_some() || self.voices.len() >= MAX_VOICES {
            return None;
        }
        let id = VoiceId(self.next);
        self.next += 1;
        let knob = Knob::new(volume);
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
        self.start(sound, volume, false)
    }

    fn play_loop(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        self.start(sound, volume, true)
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
