//! Tonband der Tests: rechnet die Stimmen des Geräts statt auf die Soundkarte in 48-kHz-Stereo, mit derselben gleitenden
//! Lautstärke und demselben Begrenzer wie `k3c_platform` (`backend/sound.rs`). Damit entsteht die Tonspur des Startfilms (`game::film`).

use std::cell::RefCell;
use std::collections::BTreeMap;
use std::path::Path;
use std::rc::Rc;

use k3c_platform::{AUDIO_VOICES, AudioOut, Limiter, Pcm, SoundId, VoiceId, decode_audio};

pub const RATE: u32 = 48_000;
/// Wie im Gerät: In dieser Zeit gleitet eine Stimme rund zwei Drittel des Wegs zur neuen Lautstärke.
const GLIDE_SECONDS: f32 = 0.015;
const SILENT: f32 = 1e-4;

struct Voice {
    id: VoiceId,
    sound: SoundId,
    pcm: Pcm,
    /// Ort im Klang in dessen Zeitpunkten
    at: f64,
    looped: bool,
    want: f32,
    level: f32,
    stopped: bool,
    done: bool,
}

/// Ein Zeitpunkt des Klangs, auf Stereo gebracht.
fn frame(pcm: &Pcm, i: usize) -> [f32; 2] {
    let ch = usize::from(pcm.channels.max(1));
    let get = |c: usize| pcm.samples.get(i * ch + c.min(ch - 1)).copied().unwrap_or(0);
    [0, 1].map(|c| f32::from(get(c)) / f32::from(i16::MAX))
}

impl Voice {
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_precision_loss,
        clippy::cast_sign_loss
    )]
    fn next(&mut self, glide: f32) -> Option<[f32; 2]> {
        let len = self.pcm.samples.len() / usize::from(self.pcm.channels.max(1));
        if self.at >= len as f64 {
            if !self.looped {
                return None;
            }
            self.at -= len as f64;
        }
        let want = if self.stopped { 0.0 } else { self.want };
        self.level += (want - self.level) * glide;
        if self.stopped && self.level <= SILENT {
            return None;
        }
        let (i, part) = (self.at as usize, self.at.fract() as f32);
        let after = if i + 1 < len {
            i + 1
        } else {
            [i, 0][usize::from(self.looped)]
        };
        let (a, b) = (frame(&self.pcm, i), frame(&self.pcm, after));
        self.at += f64::from(self.pcm.rate) / f64::from(RATE);
        Some([0, 1].map(|c| (a[c] + (b[c] - a[c]) * part) * self.level))
    }
}

/// Das Band: geladene Klänge, laufende Stimmen und je Spur das fertige Signal (verschränkt links, rechts).
#[derive(Default)]
pub struct Reel {
    sounds: Vec<Option<Pcm>>,
    voices: Vec<Voice>,
    next: u32,
    /// Klang → Spur; Unbekanntes liegt in Spur 0
    pub track_of: BTreeMap<SoundId, usize>,
    pub tracks: [Vec<f32>; 3],
}

impl Reel {
    /// Nimmt `n` Zeitpunkte auf.
    pub fn roll(&mut self, n: usize) {
        #[allow(clippy::cast_precision_loss)]
        let glide = 1.0 - (-1.0 / (GLIDE_SECONDS * RATE as f32)).exp();
        let from = self.tracks[0].len();
        for t in &mut self.tracks {
            t.resize(from + 2 * n, 0.0);
        }
        for v in &mut self.voices {
            let track = self.track_of.get(&v.sound).copied().unwrap_or(0);
            for out in self.tracks[track][from..].as_chunks_mut::<2>().0 {
                let Some([l, r]) = v.next(glide) else {
                    v.done = true;
                    break;
                };
                out[0] += l;
                out[1] += r;
            }
        }
        self.voices.retain(|v| !v.done);
    }

    /// Alle Spuren zusammen.
    pub fn mixed(&self) -> Vec<f32> {
        let [a, b, c] = &self.tracks;
        a.iter().zip(b).zip(c).map(|((a, b), c)| a + b + c).collect()
    }

    fn start(&mut self, sound: SoundId, volume: f32, looped: bool) -> Option<VoiceId> {
        let pcm = self.sounds.get(sound.0 as usize)?.clone()?;
        if self.voices.iter().filter(|v| !v.stopped).count() >= AUDIO_VOICES {
            return None;
        }
        let id = VoiceId(self.next);
        self.next += 1;
        let want = volume.clamp(0.0, 1.0);
        self.voices.push(Voice {
            id,
            sound,
            pcm,
            at: 0.0,
            looped,
            want,
            level: want,
            stopped: false,
            done: false,
        });
        Some(id)
    }
}

/// Das Gerät, das auf ein geteiltes Band spielt.
pub struct Tape(pub Rc<RefCell<Reel>>);

impl AudioOut for Tape {
    fn load(&mut self, bytes: &[u8]) -> Result<SoundId, String> {
        Ok(self.add(decode_audio(bytes)?))
    }

    fn add(&mut self, pcm: Pcm) -> SoundId {
        let mut r = self.0.borrow_mut();
        r.sounds.push(Some(pcm));
        SoundId(u32::try_from(r.sounds.len() - 1).expect("Klänge"))
    }

    fn free(&mut self, sound: SoundId) {
        if let Some(s) = self.0.borrow_mut().sounds.get_mut(sound.0 as usize) {
            *s = None;
        }
    }

    fn play(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        self.0.borrow_mut().start(sound, volume, false)
    }

    fn play_loop(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        self.0.borrow_mut().start(sound, volume, true)
    }

    fn set_volume(&mut self, voice: VoiceId, volume: f32) {
        if let Some(v) = self.0.borrow_mut().voices.iter_mut().find(|v| v.id == voice) {
            v.want = volume.clamp(0.0, 1.0);
        }
    }

    fn stop(&mut self, voice: VoiceId) {
        if let Some(v) = self.0.borrow_mut().voices.iter_mut().find(|v| v.id == voice) {
            v.stopped = true;
        }
    }

    fn playing(&self, voice: VoiceId) -> bool {
        self.0.borrow().voices.iter().any(|v| v.id == voice && !v.stopped)
    }

    fn failed(&self) -> Option<String> {
        None
    }
}

/// Schickt verschränktes Stereo durch den Begrenzer des Geräts; liefert den kleinsten Pegel (1 = nichts zu tun).
pub fn limit(samples: &mut [f32]) -> f32 {
    let mut l = Limiter::new(2, RATE);
    let frames = samples.as_chunks_mut::<2>().0.iter_mut();
    frames.map(|f| l.frame(f)).fold(1.0, f32::min)
}

/// Blendet die letzten `seconds` Sekunden gerade aus.
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_precision_loss,
    clippy::cast_sign_loss
)]
pub fn fade_out(samples: &mut [f32], seconds: f32) {
    let n = (seconds * RATE as f32) as usize;
    for (i, f) in samples.as_chunks_mut::<2>().0.iter_mut().rev().take(n).enumerate() {
        f[0] *= i as f32 / n as f32;
        f[1] *= i as f32 / n as f32;
    }
}

/// Schreibt 16 Bit Stereo als WAV.
#[allow(clippy::cast_possible_truncation)]
pub fn write_wav(path: &Path, samples: &[f32]) -> std::io::Result<()> {
    let bytes = u32::try_from(samples.len() * 2).expect("Tonspur unter 4 GB");
    let mut out = Vec::with_capacity(44 + samples.len() * 2);
    out.extend(b"RIFF");
    out.extend((36 + bytes).to_le_bytes());
    out.extend(b"WAVEfmt ");
    out.extend(16u32.to_le_bytes());
    out.extend([1, 0, 2, 0]); // PCM, zwei Kanäle
    out.extend(RATE.to_le_bytes());
    out.extend((RATE * 4).to_le_bytes());
    out.extend([4, 0, 16, 0]); // Bytes je Zeitpunkt, Bit je Wert
    out.extend(b"data");
    out.extend(bytes.to_le_bytes());
    for v in samples {
        out.extend(((v.clamp(-1.0, 1.0) * f32::from(i16::MAX)).round() as i16).to_le_bytes());
    }
    std::fs::write(path, out)
}

/// Eine Stimme beginnt in dem Zeitpunkt, in dem sie startet, spielt in der Rate ihrer Datei, gleitet und endet.
#[test]
fn band_spielt_wie_das_geraet() {
    let reel = Rc::new(RefCell::new(Reel::default()));
    let mut tape = Tape(Rc::clone(&reel));
    let tone = |n: usize, rate: u32| Pcm {
        samples: vec![i16::MAX; n].into(),
        channels: 1,
        rate,
    };
    let (short, long) = (tape.add(tone(50, RATE / 2)), tape.add(tone(10, RATE)));
    reel.borrow_mut().track_of.insert(long, 1);
    reel.borrow_mut().roll(100);
    let one = tape.play(short, 0.5).expect("Stimme");
    let many = tape.play_loop(long, 0.25).expect("Schleife");
    reel.borrow_mut().roll(200);
    assert!(!tape.playing(one) && tape.playing(many));
    tape.stop(many);
    reel.borrow_mut().roll(RATE as usize);
    let r = reel.borrow();
    let left = |t: usize, i: usize| r.tracks[t][2 * i];
    assert_eq!(
        [left(0, 99), left(0, 100), left(0, 199), left(0, 200)],
        [0.0, 0.5, 0.5, 0.0]
    );
    assert_eq!([left(1, 99), left(1, 100), left(1, 299)], [0.0, 0.25, 0.25]);
    assert!(
        left(1, 400) < 0.25 && left(1, 400) > 0.1,
        "klingt aus, statt abzureißen"
    );
    assert!(r.voices.is_empty(), "nichts klingt mehr");
    assert!((r.mixed()[2 * 150 + 1] - 0.75).abs() < 1e-6, "Summe rechts");
}
