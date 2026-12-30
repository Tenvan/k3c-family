//! Port von `native/k3c-game/audio/output.go`: die Wiedergabe eines Mix über `k3c_platform::AudioOut`.
//!
//! Abweichungen von Go: `device` hält `Box<dyn AudioOut>` statt der oto-Senke. Kurze Effekte lädt die Bank beim ersten
//! hörbaren Mix (Ladezeit im Log `📂 Ton geladen … ms`); Zauberklänge, Musik und Umgebung kommen aus dem Vorrat (`store`), der sie in
//! einem eigenen Faden dekodiert (B-1338): Ist ein Klang noch nicht fertig, läuft der Takt weiter, und die Stimme blendet
//! später weich ein. Die Plattform hat 32 Stimmen: Effekte bekommen höchstens `MAX_EFFECTS` davon, der Rest gehört Musik
//! und Umgebung; weist sie einen Start ab, versucht ihn der nächste Takt wieder (Review RU17.5, B-1338). Warnungen landen zusätzlich in `notes`.

use std::borrow::Cow;
use std::path::PathBuf;
use std::sync::Arc;

use k3c_platform::{AUDIO_VOICES, AudioOut, Echo, Room, VoiceId, log, open_audio};

use super::bank::{Bank, clip, in_background, load_bank, warn};
use super::events::is_ui;
use super::mix::{Mix, Request};
use super::music::MusicState;
use super::register::Register;
use super::speech::Speech;
use super::store::Store;
use super::takes::Takes;
use super::tracks::{Track, Want, follow};
use super::tuning::Echoes;

/// sampleRate des Ton-Kontexts: die Rate des Atlas (public/audio/README.md: 44,1 kHz).
pub const SAMPLE_RATE: i64 = 44100;

/// maxVoices begrenzt gleichzeitige Instanzen je Effekt-Slot, alle Fassungen zusammen (audioCore.ts › MAX_SAMPLE_VOICES).
pub const MAX_VOICES: usize = 4;

/// Höchstens so viele Effekte klingen zusammen; zwölf Stimmen bleiben für Musik (vier) und Umgebung (Landschaft, Hufschlag).
pub const MAX_EFFECTS: usize = AUDIO_VOICES - 12;

/// output setzt einen Mix um.
pub trait Output {
    fn apply(&mut self, m: &Mix);
    /// Wahr für die Wiedergabe ohne Ton (Go: Typprüfung auf `silent` im Test).
    fn is_silent(&self) -> bool {
        false
    }
}

/// silent ist die Wiedergabe ohne Ton (Tests, Aufnahme-Modus, kein Gerät).
#[derive(Clone, Copy, Debug, Default)]
pub struct Silent;

impl Output for Silent {
    fn apply(&mut self, _m: &Mix) {}

    fn is_silent(&self) -> bool {
        true
    }
}

struct Voice {
    /// Grund-Klang, gleich welche Fassung klingt
    slot: Cow<'static, str>,
    gain: f64,
    p: VoiceId,
    /// angehalten, solange das Spiel steht
    held: bool,
}

/// Öffnet das Ton-Gerät (Go: `openOto`, in Tests ein Fake).
pub type Opener = Box<dyn FnMut() -> Result<Box<dyn AudioOut>, String>>;

/// device ist die dünne Schicht über `AudioOut`: ein Gerät, erst beim ersten hörbaren Mix angelegt; der Ton lädt
/// danach sofort. Die Plattform mischt die Stimmen, jede mit der Lautstärke aus dem Mix (Pegel mal Bus). Fehler machen
/// stumm, nie einen Absturz (B-805). Alle Felder gehören dem Spiel-Thread (Listen).
pub struct Device {
    pub dir: PathBuf,
    pub reg: Arc<Register>,
    pub open: Opener,
    pub ctx: Option<Box<dyn AudioOut>>,
    pub off: bool,
    pub bank: Option<Bank>,
    takes: Takes,
    voices: Vec<Voice>,
    pub tracks: Vec<Track>,
    pub loops: Vec<Track>,
    speech: Speech,
    /// Musik, Umgebung und lange Effekte, geladen im eigenen Faden
    pub store: Store,
    /// zuletzt angewandte Effekt-Lautstärke
    bus: f64,
    /// Das Spiel stand im letzten Takt
    paused: bool,
    /// Warnungen des Geräts (Log-Zeilen)
    pub notes: Vec<String>,
}

pub fn new_device(dir: impl Into<PathBuf>, reg: Arc<Register>) -> Device {
    let dir = dir.into();
    Device {
        store: Store::new(dir.clone()),
        dir,
        reg,
        open: Box::new(|| Ok(open_audio())),
        ctx: None,
        off: false,
        bank: None,
        takes: Takes::default(),
        voices: Vec::new(),
        tracks: Vec::new(),
        loops: Vec::new(),
        speech: Speech::default(),
        bus: -1.0,
        paused: false,
        notes: Vec::new(),
    }
}

impl Output for Device {
    /// apply setzt den Mix um: Effekte starten, Musik und Schleifen auf Stand bringen, fertige Stimmen freigeben.
    fn apply(&mut self, m: &Mix) {
        if self.off || (self.ctx.is_none() && !audible(m)) {
            return;
        }
        let first = self.ctx.is_none();
        if first && !self.start() {
            return;
        }
        if !self.poll() {
            return;
        }
        self.reap(m);
        self.pause(m);
        for r in &m.effects {
            self.play(r, m);
        }
        self.sync(m);
        if let Some(bell) = m.bell.as_ref().filter(|_| !self.horn_sounds(m)) {
            self.play(bell, m);
        }
        if first {
            self.preload(); // hinter dem, was jetzt schon klingen soll
        }
    }
}

/// audible meldet, ob der Mix etwas Hörbares verlangt (erst dann entsteht das Gerät).
pub fn audible(m: &Mix) -> bool {
    let music = m.music_bus > 0.0 && m.music.iter().any(|v| v.gain > 0.0);
    music
        || (m.ambient_bus > 0.0 && !m.loops.is_empty())
        || (m.effect_bus > 0.0 && (!m.effects.is_empty() || m.bell.is_some() || m.voice.is_some()))
}

/// Lautstärke für die Plattform (0 … 1 als `f32`).
#[allow(clippy::cast_possible_truncation)]
pub fn f32v(v: f64) -> f32 {
    v as f32
}

/// Der Raum einer Ebene für die Plattform.
fn room(e: &Echoes) -> Room {
    Room {
        seconds: f32v(e.seconds),
        before: f32v(e.before),
        tone: f32v(e.tone),
    }
}

/// Der Anteil, den ein Klang der Ebene `room` in seinen Raum schickt.
fn echo(reg: &Register, room: Option<usize>, share: fn(&Echoes) -> f64) -> Option<Echo> {
    let room = room?;
    let share = f32v(share(reg.rooms.get(room)?));
    Some(Echo { room, share })
}

impl Device {
    /// start legt das Gerät an und lädt den Ton; ohne Gerät bleibt der Ton aus.
    fn start(&mut self) -> bool {
        let mut ctx = match (self.open)() {
            Ok(c) => c,
            Err(e) => {
                warn(
                    &mut self.notes,
                    "❌ Ton-Gerät nicht startbar, Spiel läuft stumm",
                    &[("err", &e)],
                );
                self.off = true;
                return false;
            }
        };
        log::info("🚀 Ton-Gerät angelegt (k3c-platform)", &[("rate", &SAMPLE_RATE)]);
        self.bank = Some(load_bank(&self.dir, &self.reg, ctx.as_mut()));
        self.takes = Takes::new(&self.reg.effects);
        ctx.set_rooms(&self.reg.rooms.iter().map(room).collect::<Vec<_>>());
        self.ctx = Some(ctx);
        true
    }

    /// fail schaltet den Ton nach einem Treiberfehler ab (B-805): eine Log-Zeile, alle Stimmen enden, danach bleibt
    /// der Ton aus bis zum Neustart (kein Wiederverbinden). Der Fehler geht nicht nach außen.
    fn fail(&mut self, err: &str) {
        warn(
            &mut self.notes,
            "💥 Ton-Gerät ausgefallen, Spiel läuft stumm bis zum Neustart",
            &[("err", &err)],
        );
        if let Some(ctx) = self.ctx.as_deref_mut() {
            for v in &self.voices {
                ctx.stop(v.p);
            }
            for p in self.loops.iter().chain(&self.tracks).filter_map(|t| t.p) {
                ctx.stop(p);
            }
            self.speech.hush(ctx);
        }
        self.voices.clear();
        self.loops.clear();
        self.tracks.clear();
        self.off = true;
    }

    /// poll prüft das Gerät (Go: `ctx.Err` und Übernahme der Bank); falsch nach einem Ausfall.
    fn poll(&mut self) -> bool {
        let failed = self.ctx.as_deref().and_then(AudioOut::failed);
        match failed {
            Some(err) => {
                self.fail(&err);
                false
            }
            None => self.ctx.is_some(),
        }
    }

    /// reap gibt fertige Effekt-Stimmen frei und stellt laufende auf eine geänderte Effekt-Lautstärke.
    #[allow(clippy::float_cmp)]
    fn reap(&mut self, m: &Mix) {
        let Some(ctx) = self.ctx.as_deref_mut() else {
            return;
        };
        let changed = m.effect_bus != self.bus;
        self.voices.retain(|v| {
            if !ctx.playing(v.p) {
                ctx.stop(v.p);
                return false;
            }
            if changed {
                ctx.set_volume(v.p, f32v(m.effect_volume(v.gain)));
            }
            true
        });
        self.bus = m.effect_bus;
    }

    /// Das Spiel steht: Laufende Effekte halten an und klingen danach an ihrer Stelle weiter, etwa ein Meteor im Flug; Klänge
    /// der Bedienung klingen aus. Endet das Spiel in der Pause, enden die angehaltenen auch.
    fn pause(&mut self, m: &Mix) {
        let Some(ctx) = self.ctx.as_deref_mut() else {
            return;
        };
        if m.over {
            for v in self.voices.iter().filter(|v| v.held) {
                ctx.stop(v.p);
            }
            self.voices.retain(|v| !v.held);
        }
        let still = m.paused && !m.over;
        if still != self.paused {
            for v in self.voices.iter_mut().filter(|v| v.held != still && !is_ui(&v.slot)) {
                ctx.hold(v.p, still);
                v.held = still;
            }
            self.paused = still;
        }
    }

    /// play startet einen Effekt, wenn er hörbar ist, sein Ton geladen ist und weniger als maxVoices davon laufen; weist die
    /// Plattform ihn ab, entfällt er (ein verspäteter Schlag klingt falsch). Mehrere Fassungen klingen reihum (`Takes`), für
    /// eine fehlende der Grund-Klang.
    fn play(&mut self, r: &Request, m: &Mix) {
        let vol = m.effect_volume(r.gain);
        let mut find = |slot: &str| {
            if in_background(slot) {
                self.reg.effects.get(slot).and_then(|f| self.store.get(f))
            } else {
                clip(self.bank.as_ref(), slot)
            }
        };
        let Some(sound) = find(self.takes.due(&r.slot)).or_else(|| find(&r.slot)) else {
            return;
        };
        if vol <= 0.0 || self.voices.len() >= MAX_EFFECTS || self.count(&r.slot) >= MAX_VOICES {
            return;
        }
        let Some(ctx) = self.ctx.as_deref_mut() else {
            return;
        };
        let Some(p) = ctx.play_in(sound, f32v(vol), false, echo(&self.reg, r.room, |e| e.share)) else {
            return;
        };
        self.voices.push(Voice {
            slot: r.slot.clone(),
            gain: r.gain,
            p,
            held: false,
        });
        self.takes.played(&r.slot);
    }

    fn count(&self, slot: &str) -> usize {
        self.voices.iter().filter(|v| v.slot == slot).count()
    }
}

impl Device {
    fn keep_music(&mut self, state: MusicState) {
        if let Some(file) = self.reg.music.get(state.slot()) {
            self.store.keep(file);
        }
    }

    /// Lädt im Hintergrund vor, was ohne Verzug einsetzen muss: Warnung, Kampf und Entwarnung, Hufschlag, Zauber und Boss.
    fn preload(&mut self) {
        for state in [MusicState::Warning, MusicState::Battle, MusicState::Clear] {
            self.keep_music(state);
        }
        for file in super::ambient::HOOVES.iter().filter_map(|s| self.reg.ambient.get(*s)) {
            self.store.keep(file); // die Hufe unter Tage kommen mit ihrer Ebene (`Mix::soon`)
        }
        for (_, file) in self.reg.effects.iter().filter(|(slot, _)| in_background(slot)) {
            self.store.keep(file);
        }
        self.keep_music(MusicState::Boss); // zuletzt: Er kommt nie als Erstes
    }

    /// Ob das Warnstück jetzt wirklich zu hören ist: geladen, gestartet und laut genug (`Times::horn_audible`).
    fn horn_sounds(&self, m: &Mix) -> bool {
        let Some(ctx) = self.ctx.as_deref() else {
            return false;
        };
        let on = |id: i64| self.tracks.iter().find(|t| t.key == id && !t.late).and_then(|t| t.p);
        m.music
            .iter()
            .filter(|v| v.slot == MusicState::Warning.slot())
            .filter(|v| m.music_volume(v.gain) >= self.reg.times.horn_audible)
            .any(|v| on(v.id).is_some_and(|p| ctx.playing(p)))
    }

    /// Übernimmt fertig geladene Klänge und bringt Musik und Umgebung auf den Stand des Mix.
    fn sync(&mut self, m: &Mix) {
        let Some(ctx) = self.ctx.as_deref_mut() else {
            return;
        };
        self.store.collect(ctx, &mut self.notes);
        self.speech.follow(m.voice, m.effect_bus, &mut self.store, ctx);
        for file in &m.script {
            self.store.get(file); // vor der Musik: Der erste Satz kommt gleich
        }
        let reg = &self.reg;
        let music = m.music.iter().filter_map(|v| {
            Some(Want {
                key: v.id,
                file: reg.music.get(v.slot)?,
                volume: m.music_volume(v.gain),
                once: v.once,
                echo: None,
            })
        });
        follow(&mut self.tracks, music, &mut self.store, ctx);
        let ambient = m.loops.iter().filter_map(|l| {
            Some(Want {
                key: l.key,
                file: reg.ambient.get(l.slot)?,
                volume: m.ambient_volume(l.gain),
                once: false,
                // unter den Schleifen nennt nur der Hufschlag einen Raum
                echo: echo(reg, l.room, |e| e.hooves),
            })
        });
        follow(&mut self.loops, ambient, &mut self.store, ctx);
        for file in m
            .soon
            .iter()
            .filter_map(|s| reg.music.get(*s).or_else(|| reg.ambient.get(*s)))
        {
            self.store.get(file); // der Eingang zur nächsten Ebene ist nah
        }
    }
}
