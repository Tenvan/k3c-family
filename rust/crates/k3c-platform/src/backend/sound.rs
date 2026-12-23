//! Tongerät über rodio (cpal): Klänge als 16-Bit-Samples halten, je Stimme eine eigene Quelle am Mischer mit gleitender
//! Lautstärke; eine Schleife springt in denselben Samples zurück auf den Anfang. Einziger Ort mit `rodio`.
//!
//! Gerätefehler (Fehler-Rückruf von cpal) setzen `failed` mit Warnung genau einmal; danach spielt nichts mehr
//! (stumm bis zum Neustart wie Go `audio/output.go`, B-805).

use std::io::Cursor;
use std::num::NonZero;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use rodio::{CpalErrorKind, Decoder, DeviceSinkBuilder, MixerDeviceSink, Source};

use crate::audio::{AudioOut, Pcm, SoundId, VoiceId};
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

/// Tonausgabe am Gerät.
pub struct Sound {
    voices: Vec<(VoiceId, Arc<Knob>)>,
    sink: MixerDeviceSink,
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
    Ok(Box::new(Sound {
        voices: Vec::new(),
        sink,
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
        self.sink.mixer().add(Play::new(pcm, looped, Arc::clone(&knob)));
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
mod tests {
    use super::*;

    #[test]
    fn nur_echte_geraetefehler_schalten_stumm() {
        assert!(fatal(CpalErrorKind::DeviceNotAvailable));
        assert!(!fatal(CpalErrorKind::Xrun) && !fatal(CpalErrorKind::DeviceChanged));
        assert!(!fatal(CpalErrorKind::StreamInvalidated) && !fatal(CpalErrorKind::RealtimeDenied));
    }

    #[test]
    fn lautstaerke_bleibt_in_null_bis_eins() {
        assert_eq!(
            [vol(-1.0), vol(0.5), vol(3.0), vol(f32::NAN), vol(f32::INFINITY)],
            [0.0, 0.5, 1.0, 0.0, 1.0]
        );
    }

    fn pcm(samples: &[i16], channels: u16, rate: u32) -> Pcm {
        Pcm {
            samples: Arc::from(samples),
            channels,
            rate,
        }
    }

    fn near(a: f32, b: f32) -> bool {
        (a - b).abs() < 1e-4
    }

    #[test]
    fn schleife_beginnt_von_vorn_ohne_zweite_kopie() {
        let p = pcm(&[3277, 6553, 9830, 13107], 2, 4);
        let samples = Arc::clone(&p.samples);
        let once = Play::new(p.clone(), false, Knob::new(1.0));
        assert_eq!(once.total_duration(), Some(Duration::from_millis(500)));
        assert_eq!(once.count(), 4, "einmal: endet nach dem Klang");
        let got: Vec<f32> = Play::new(p, true, Knob::new(1.0)).take(4000).collect();
        for (i, v) in got.iter().enumerate() {
            assert!(near(*v, [0.1, 0.2, 0.3, 0.4][i % 4]), "Wert {i}: {v}");
        }
        assert_eq!(
            Arc::strong_count(&samples),
            1,
            "nach dem Spielen hält niemand mehr eine Kopie"
        );
    }

    #[test]
    fn lautstaerke_gleitet_und_stopp_klingt_aus() {
        let knob = Knob::new(0.0);
        let mut p = Play::new(pcm(&[i16::MAX; 8], 2, 48_000), true, Arc::clone(&knob));
        assert_eq!(p.next(), Some(0.0), "beginnt mit der verlangten Lautstärke");
        p.next();
        knob.set(1.0);
        let up: Vec<f32> = p.by_ref().take(9600).collect();
        let step = up.windows(2).map(|w| (w[1] - w[0]).abs()).fold(0.0, f32::max);
        assert!(step < 0.002, "Sprung beim Anheben: {step}");
        assert!(up[9599] > 0.99, "nach 100 ms am Ziel: {}", up[9599]);
        assert!(near(up[2], up[3]), "beide Kanäle gleich laut");
        knob.stop.store(true, Ordering::Relaxed);
        let down: Vec<f32> = p.by_ref().collect();
        assert!(down.len() < 48_000 / 5 * 2, "verklingt in 0,2 s: {}", down.len());
        assert!(down[0] > 0.99 && down[down.len() - 1] < 0.001, "kein Abbruch");
        assert!(knob.done.load(Ordering::Relaxed), "meldet das Ende");
    }

    #[test]
    fn verworfene_quelle_meldet_ihr_ende() {
        let knob = Knob::new(1.0);
        drop(Play::new(pcm(&[0; 4], 1, 8), true, Arc::clone(&knob)));
        assert!(knob.done.load(Ordering::Relaxed));
        assert_eq!([pcm16(1.0), pcm16(-2.0), pcm16(0.0)], [i16::MAX, -i16::MAX, 0]);
    }
}
