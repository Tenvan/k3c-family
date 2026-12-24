//! Hilfen der Tests des Pakets audio (Leitfaden § 6).
//!
//! Ein Ton-Gerät gibt es im Test nicht: Tests ohne Prüfung der Stimmen nehmen `k3c_platform::NullAudio`, Tests der
//! Wiedergabe `FakeAudio` (Go: `fakeSink`/`fakePlayer`, alles im Test-Thread).

use std::cell::{Cell, RefCell};
use std::path::{Path, PathBuf};
use std::rc::Rc;
use std::sync::Arc;

use k3c_platform::{AudioOut, Echo, Pcm, Room, SoundId, VoiceId};
use k3c_sim::state::{CycleInfo, Player, World};
use serde_json::Value;

use super::deck::{MusicVoice, VOICES};
use super::mix::{Mix, Planner};
use super::output::{Device, new_device};
use super::register::{Register, load_register};
use crate::view::frame::{Event, Frame, Seat, Stage};
use crate::view::settings::default_settings;

/// Eine Stimme am Fake-Gerät.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct FakePlayer {
    pub sound: u32,
    pub vol: f32,
    pub looped: bool,
    pub stopped: bool,
    /// angehalten (Pause)
    pub held: bool,
    /// Anteil in einem Raum
    pub echo: Option<Echo>,
    /// Lesefehler: klingt nicht mehr
    pub err: bool,
}

impl FakePlayer {
    pub fn is_playing(&self) -> bool {
        !self.stopped && !self.err
    }
}

/// Zustand des Fake-Geräts, geteilt mit dem Test.
#[derive(Debug, Default)]
pub struct FakeState {
    pub players: Vec<FakePlayer>,
    pub loads: u32,
    /// eingerichtete Räume
    pub rooms: usize,
    /// freigegebene Klänge
    pub freed: Vec<u32>,
    /// so viele Stimmen dürfen klingen, darüber weist das Gerät ab (`None` = keine Grenze)
    pub limit: Option<usize>,
    /// Treiberfehler (`failed`)
    pub err: Option<String>,
}

/// AudioOut für Tests: lädt alles außer Inhalten, die mit `kaputt` beginnen; Stimmen klingen bis `stop` oder `err`.
pub struct FakeAudio(pub Rc<RefCell<FakeState>>);

impl AudioOut for FakeAudio {
    fn load(&mut self, bytes: &[u8]) -> Result<SoundId, String> {
        fake_decode(bytes).map(|p| self.add(p))
    }

    fn add(&mut self, _pcm: Pcm) -> SoundId {
        let mut s = self.0.borrow_mut();
        s.loads += 1;
        SoundId(s.loads - 1)
    }

    fn free(&mut self, sound: SoundId) {
        self.0.borrow_mut().freed.push(sound.0);
    }

    fn play(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        let mut s = self.0.borrow_mut();
        let on = s.players.iter().filter(|p| p.is_playing()).count();
        if s.limit.is_some_and(|most| on >= most) {
            return None;
        }
        s.players.push(FakePlayer {
            sound: sound.0,
            vol: volume,
            ..FakePlayer::default()
        });
        Some(VoiceId(u32::try_from(s.players.len() - 1).expect("Stimmen")))
    }

    fn play_loop(&mut self, sound: SoundId, volume: f32) -> Option<VoiceId> {
        let v = self.play(sound, volume)?;
        self.0.borrow_mut().players[v.0 as usize].looped = true;
        Some(v)
    }

    fn play_in(&mut self, sound: SoundId, volume: f32, looped: bool, echo: Option<Echo>) -> Option<VoiceId> {
        let v = self.play(sound, volume)?;
        let p = &mut self.0.borrow_mut().players[v.0 as usize];
        (p.looped, p.echo) = (looped, echo);
        Some(v)
    }

    fn set_rooms(&mut self, rooms: &[Room]) {
        self.0.borrow_mut().rooms = rooms.len();
    }

    fn hold(&mut self, voice: VoiceId, on: bool) {
        self.0.borrow_mut().players[voice.0 as usize].held = on;
    }

    fn set_volume(&mut self, voice: VoiceId, volume: f32) {
        self.0.borrow_mut().players[voice.0 as usize].vol = volume;
    }

    fn stop(&mut self, voice: VoiceId) {
        self.0.borrow_mut().players[voice.0 as usize].stopped = true;
    }

    fn playing(&self, voice: VoiceId) -> bool {
        self.0.borrow().players[voice.0 as usize].is_playing()
    }

    fn failed(&self) -> Option<String> {
        self.0.borrow().err.clone()
    }
}

/// Dekodiert nichts: Inhalte, die mit `kaputt` beginnen, sind ein Fehler, alles andere ein stiller Klang.
pub fn fake_decode(bytes: &[u8]) -> Result<Pcm, String> {
    if bytes.starts_with(b"kaputt") {
        return Err("unbekanntes Ton-Format".to_string());
    }
    Ok(Pcm {
        samples: Arc::from([0i16; 2]),
        channels: 2,
        rate: 48_000,
    })
}

/// Neuer, leerer Ordner je Test (Go: `t.TempDir()`).
pub fn temp_dir(name: &str) -> PathBuf {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../../.work/tmp")
        .join(format!("k3c-audio-{}-{name}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).expect("Test-Ordner");
    dir
}

/// fake_device liefert ein Device über `FakeAudio` mit `st`; `opens` zählt die Öffnungen.
pub fn fake_device(name: &str, reg: Register, st: &Rc<RefCell<FakeState>>, opens: &Rc<Cell<u32>>) -> Device {
    let mut d = new_device(temp_dir(name), Arc::new(reg));
    d.store.set_decode(Arc::new(fake_decode));
    let (st, opens) = (Rc::clone(st), Rc::clone(opens));
    d.open = Box::new(move || {
        opens.set(opens.get() + 1);
        Ok(Box::new(FakeAudio(Rc::clone(&st))) as Box<dyn AudioOut>)
    });
    d
}

/// Ordner `data/` des Repos (Go: `data.Files`).
pub fn data_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data")
}

/// `public/` des Repos (Go: `repoPublic`).
pub fn public_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public")
}

/// Das Register aus den echten Dateien data/sounds.json und data/monarch.json.
pub fn real_register() -> Register {
    let dir = data_dir();
    let read = |name: &str| std::fs::read(dir.join(name)).map_err(|e| e.to_string());
    load_register(&read).expect("Register aus data/")
}

/// Planer mit dem echten Register.
pub fn planner() -> Planner {
    Planner::new(Arc::new(real_register()))
}

/// Baut eine Welt mit Monarchen an den Orten `xs` (Index = Position) zur Tageszeit `phase`.
pub fn stage_world(phase: &str, xs: &[f64]) -> World {
    let mut w = World {
        cycle: CycleInfo {
            phase: phase.to_string(),
            ..CycleInfo::default()
        },
        ..World::default()
    };
    for (i, x) in xs.iter().enumerate() {
        w.players.push(Player {
            index: i as i64,
            x: *x,
            ..Player::default()
        });
    }
    w
}

pub fn ev(v: &Value) -> Event {
    Event {
        data: v.as_object().unwrap().clone(),
        ..Event::default()
    }
}

/// Ein Frame mit einer Stufe und n lokalen Spielern darin.
pub fn game_frame(w: &World, n: i64, events: &[Value]) -> Frame {
    Frame {
        settings: default_settings(),
        stages: vec![Stage {
            index: 0,
            world: Some(Rc::new(w.clone())),
            ..Stage::default()
        }],
        seats: (0..n)
            .map(|i| Seat {
                player: i,
                monarch: i,
                ..Seat::default()
            })
            .collect(),
        events: events.iter().map(ev).collect(),
        ..Frame::default()
    }
}

pub fn menu_frame() -> Frame {
    Frame {
        settings: default_settings(),
        ..Frame::default()
    }
}

/// Musik eines Mix mit genau einem Stück in Schleife.
pub fn one_piece(slot: &'static str, gain: f64) -> [MusicVoice; VOICES] {
    let mut out = [MusicVoice::default(); VOICES];
    out[0] = MusicVoice {
        slot,
        gain,
        id: 1,
        once: false,
    };
    out
}

/// Wartet, bis der Ladefaden alle Aufträge erledigt hat (das Spiel wartet nie).
pub fn settle(d: &mut Device) {
    let Device { ctx, store, notes, .. } = d;
    store.finish(ctx.as_deref_mut().expect("Gerät offen"), notes);
}

/// Pegel und Anzahl der Aufträge eines Slots.
pub fn effect(m: &Mix, slot: &str) -> (f64, usize) {
    let mut r = (0.0, 0);
    for q in m.effects.iter().filter(|q| q.slot == slot) {
        r = (q.gain, r.1 + 1);
    }
    r
}
