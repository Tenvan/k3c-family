//! Eine Stimme am Mischer: Regler (`Knob`), den Spiel und Tonfaden teilen, und Quelle (`Play`) über die geteilten Samples.

use std::num::NonZero;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::time::Duration;

use rodio::Source;

use crate::audio::Pcm;

/// Lautstärke auf 0 … 1 (NaN = stumm), wie Go `Player.SetVolume`.
pub fn vol(v: f32) -> f32 {
    if v.is_nan() { 0.0 } else { v.clamp(0.0, 1.0) }
}

/// Zeit, in der eine Stimme rund zwei Drittel des Wegs zur neuen Lautstärke gleitet: kurz genug für Schläge, lang genug
/// gegen das Kratzen der 30 Stufen je Sekunde, mit denen das Spiel blendet.
const GLIDE_SECONDS: f32 = 0.015;
/// Darunter gilt eine beendete Stimme als verklungen (-80 dB).
const SILENT: f32 = 1e-4;

/// Regler einer Stimme, geteilt zwischen Spiel und Tonfaden.
#[derive(Debug, Default)]
pub struct Knob {
    /// Lautstärke 0 … 1 als Bitmuster eines `f32`
    volume: AtomicU32,
    pub stop: AtomicBool,
    /// angehalten (Pause)
    pub hold: AtomicBool,
    /// verklungen oder vom Mischer verworfen
    pub done: AtomicBool,
}

impl Knob {
    pub fn new(volume: f32) -> Arc<Knob> {
        let k = Knob::default();
        k.set(volume);
        Arc::new(k)
    }

    pub fn set(&self, volume: f32) {
        self.volume.store(vol(volume).to_bits(), Ordering::Relaxed);
    }

    /// Ziel der Lautstärke: beendet oder angehalten = 0.
    fn want(&self) -> f32 {
        if self.stop.load(Ordering::Relaxed) || self.hold.load(Ordering::Relaxed) {
            0.0
        } else {
            f32::from_bits(self.volume.load(Ordering::Relaxed))
        }
    }
}

/// Quelle über die geteilten Samples eines Klangs (ohne Kopie je Stimme, auch in der Schleife).
pub struct Play {
    pcm: Pcm,
    pos: usize,
    looped: bool,
    knob: Arc<Knob>,
    level: f32,
    glide: f32,
    /// Anteil am Mischer: 1 für die Stimme selbst, weniger auf dem Weg in einen Raum
    pub share: f32,
    /// so viele Werte Stille fehlen noch zum vollen Zeitpunkt
    rest: usize,
}

impl Play {
    pub fn new(pcm: Pcm, looped: bool, knob: Arc<Knob>) -> Play {
        let steps = GLIDE_SECONDS * pcm.rate.max(1) as f32;
        Play {
            level: knob.want(),
            glide: 1.0 - (-1.0 / steps).exp(),
            pcm,
            pos: 0,
            looped,
            knob,
            share: 1.0,
            rest: 0,
        }
    }

    /// Rückt die Lautstärke einmal je Zeitpunkt (alle Kanäle gleich) weiter; falsch, wenn die Stimme verklungen ist.
    fn slide(&mut self) -> bool {
        self.level += (self.knob.want() - self.level) * self.glide;
        self.level > SILENT || !self.knob.stop.load(Ordering::Relaxed)
    }

    /// Angehalten und verklungen: Es kommt Stille, ohne dass der Klang weiterläuft.
    fn stands(&self) -> bool {
        self.level <= SILENT && self.knob.hold.load(Ordering::Relaxed) && !self.knob.stop.load(Ordering::Relaxed)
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
        if self.rest > 0 {
            self.rest -= 1;
            return Some(0.0);
        }
        if self.looped && self.pos >= self.pcm.samples.len() {
            self.pos = 0;
        }
        let v = self.pcm.samples.get(self.pos).copied();
        let channels = usize::from(self.pcm.channels.max(1));
        let first = self.pos.is_multiple_of(channels);
        if first && self.stands() {
            self.rest = channels - 1;
            return Some(0.0);
        }
        let Some(v) = v.filter(|_| !first || self.slide()) else {
            self.knob.done.store(true, Ordering::Relaxed);
            return None;
        };
        self.pos += 1;
        Some(f32::from(v) / f32::from(i16::MAX) * self.level * self.share)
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
