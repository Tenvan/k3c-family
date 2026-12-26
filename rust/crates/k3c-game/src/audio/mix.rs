//! Port von `native/k3c-game/audio/mix.go`: der Mix-Planer. Er leitet aus dem Frame ab, was in diesem Takt klingt, wie
//! laut und für welche Spielerhälfte; reine Logik ohne Gerät, mit Zustand über Takte (Musik, Ducking, Hub).
//!
//! Abweichungen von Go: `plan` gibt `&Mix` auf den wiederverwendeten Puffer zurück; Slots der Effekte sind
//! `Cow<'static, str>` (Tabellen-Slots ohne Kopie, Skill-Slots als `String`); `Settings::normalized` wird für die zwei
//! Lautstärken nachgebildet, damit kein Takt die Eingabe-Profile kopiert.

use std::borrow::Cow;
use std::sync::Arc;

use k3c_sim::state::World;

use super::ambient::{Ambience, Mood};
use super::clash::Clash;
use super::danger::Watch;
use super::deck::{Deck, MusicVoice, VOICES};
use super::delay::Delay;
use super::depths::{LEVELS, ahead, level_index, level_of};
use super::duck::{DuckWindow, duck_gain, extend_duck};
use super::ears::ears_in;
use super::events::{
    ARRIVED_EVENT, Ear, SKILL_CAST_EVENT, SLOT_HUB, attenuation, cue_slot, event_cue, event_x, is_ui, night_gain,
};
use super::music::{MusicState, MusicView, Score, TPS, change, festival_slot};
use super::omen::{Omen, WINDUP_EVENT};
use super::register::Register;
use crate::view::frame::{Event, Frame, Scenery};

/// Ein Effekt-Auftrag des Takts: Slot und Pegel 0 … 1 vor der Bus-Lautstärke.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Request {
    pub slot: Cow<'static, str>,
    pub gain: f64,
    /// Ebene, in deren Raum der Klang nachhallt (`depths::LEVELS`); `None` = trocken
    pub room: Option<usize>,
}

/// Eine laufende Schleife der Umgebung (`ambient`: Landschaft, Wetter, Hufschlag je Monarch) mit Pegel vor dem Bus.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Loop {
    pub key: i64,
    /// Slot im Register, aus dem die Schleife klingt
    pub slot: &'static str,
    pub gain: f64,
    /// wie `Request::room`
    pub room: Option<usize>,
}

/// Das Ergebnis eines Takts: was klingt, wie laut, welche Musik. Die Wiedergabe setzt es nur um.
#[derive(Clone, Debug, Default)]
pub struct Mix {
    /// je Slot höchstens einmal je Takt (Drosselung), der lauteste Auftrag gilt
    pub effects: Vec<Request>,
    /// Die Glocke einer Welle, die das Horn ankündigt: Die Wiedergabe spielt sie nur, wenn das Horn nicht zu hören ist
    /// (Datei fehlt oder lädt noch, Musik zu leise)
    pub bell: Option<Request>,
    /// Schleifen der Umgebung mit nachgeführtem Pegel; fehlende enden
    pub loops: Vec<Loop>,
    /// Slots, die gleich gebraucht werden (`depths::ahead`): Die Wiedergabe lädt sie schon
    pub soon: Vec<&'static str>,
    /// Das Spiel steht: Laufende Effekte halten an und klingen danach weiter; neue (Menü) klingen
    pub paused: bool,
    /// kein Spiel mehr: Angehaltenes endet
    pub over: bool,
    /// [0] aktuelles Stück, danach die ausklingenden (mit Ducking)
    pub music: [MusicVoice; VOICES],
    /// Lautstärke der Effekte: Einstellung 0 … 1 mal Mischpegel (`Register::mix`)
    pub effect_bus: f64,
    /// Lautstärke der Musik: Einstellung 0 … 1 mal Mischpegel (`Register::mix`)
    pub music_bus: f64,
    /// Lautstärke der Umgebung: Einstellung der Effekte 0 … 1 mal Mischpegel (`Register::mix`)
    pub ambient_bus: f64,
}

impl Mix {
    /// Lautstärke eines Effekts mit Pegel `gain` am Bus.
    pub fn effect_volume(&self, gain: f64) -> f64 {
        gain * self.effect_bus
    }

    /// Lautstärke eines Musikstücks mit Pegel `gain` am Bus.
    pub fn music_volume(&self, gain: f64) -> f64 {
        gain * self.music_bus
    }

    /// Lautstärke einer Schleife der Umgebung mit Pegel `gain` am Bus.
    pub fn ambient_volume(&self, gain: f64) -> f64 {
        gain * self.ambient_bus
    }
}

/// Merkt die Hub-Stufe einer Stufe für den Ausbau-Klang (events.ts › hubRaised).
#[derive(Clone, Copy, Debug)]
struct HubMark {
    stage: i64,
    level: i64,
    /// Sekunden der Simulation; ein Sprung heißt: andere Welt (Schnitt im Startfilm, geladenes Spiel)
    time: f64,
}

/// Der Planer; hält Puffer über Takte (`clear()` statt neu anlegen).
#[derive(Debug)]
pub struct Planner {
    pub reg: Arc<Register>,
    pub mix: Mix,
    /// Zahl der Listen-Aufrufe: Zeit für Übergänge, läuft auch in Menü und Pause
    pub tick: u64,
    pub score: Score,
    pace: super::pace::Pace,
    pub deck: Deck,
    pub duck: DuckWindow,
    watch: Watch,
    delay: Delay,
    clash: Clash,
    omen: Omen,
    ambience: Ambience,
    /// Tiefe, die im letzten Takt für die Musik galt; `None` im Menü
    depth: Option<i64>,
    hubs: Vec<HubMark>,
    next: Vec<HubMark>,
    ears: Vec<Ear>,
}

/// Ein trockener Klang.
fn sound(slot: &'static str, gain: f64) -> Request {
    Request {
        slot: Cow::Borrowed(slot),
        gain,
        room: None,
    }
}

/// Lautstärke-Einstellung 0 … 1 (NaN = Standard 1), wie `Settings::normalized` für Musik und Effekte.
fn volume(v: f64) -> f64 {
    if v.is_nan() { 1.0 } else { v.clamp(0.0, 1.0) }
}

impl Planner {
    pub fn new(reg: Arc<Register>) -> Planner {
        Planner {
            reg,
            mix: Mix::default(),
            tick: 0,
            score: Score::default(),
            pace: super::pace::Pace::default(),
            deck: Deck::default(),
            duck: DuckWindow::default(),
            watch: Watch::default(),
            delay: Delay::default(),
            clash: Clash::default(),
            omen: Omen::default(),
            ambience: Ambience::default(),
            depth: None,
            hubs: Vec::new(),
            next: Vec::new(),
            ears: Vec::new(),
        }
    }

    /// Rechnet den Mix eines Frames; der Mix gilt bis zum nächsten Aufruf (Puffer werden wiederverwendet).
    /// Hinter dem Hauptmenü (`Scenery::Menu`) klingen nur Menümusik und Landschaft; der Startfilm klingt wie ein Spiel.
    #[allow(clippy::cast_precision_loss)]
    pub fn plan(&mut self, f: &Frame) -> &Mix {
        self.tick += 1;
        let t = self.tick as f64 / TPS as f64;
        self.mix.effects.clear();
        self.mix.bell = None;
        self.mix.loops.clear();
        self.mix.soon.clear();
        self.mix.paused = f.paused;
        self.mix.over = f.scenery == Scenery::Menu || f.stages.is_empty();
        let mx = self.reg.mixing();
        self.mix.effect_bus = volume(f.settings.effects) * mx.effects;
        self.mix.music_bus = volume(f.settings.music) * mx.music;
        self.mix.ambient_bus = volume(f.settings.effects) * mx.ambient;
        for c in &f.cues {
            let slot = cue_slot(c.kind);
            if !slot.is_empty() {
                self.add(sound(slot, 1.0));
            }
        }
        if self.mix.over {
            self.delay.clear();
        } else {
            self.delay.prepare(f);
            self.delay.deaths(f);
        }
        let alarm = self.score(f);
        if f.scenery != Scenery::Menu {
            for e in &f.events {
                self.event(f, e, t, alarm);
            }
            while let Some(r) = self.delay.due() {
                self.add(r);
            }
            self.hub_levels(f);
            if let Some(k) = &self.reg.fight {
                self.clash.settle(&mut self.mix.effects, k, self.tick);
            }
        }
        self.music(t);
        let mood = Mood {
            danger: self.score.state.tense(),
            scenery: f.scenery,
        };
        self.ambience.plan(f, &self.reg, mood, &mut self.mix.loops);
        if f.scenery == Scenery::None {
            ahead(f, &mut self.mix.soon);
        }
        &self.mix
    }

    /// Legt einen Effekt-Auftrag an; derselbe Slot im selben Takt klingt einmal, mit dem lautesten Pegel.
    pub fn add(&mut self, new: Request) {
        if new.gain <= 0.0 {
            return;
        }
        match self.mix.effects.iter_mut().find(|r| r.slot == new.slot) {
            Some(r) if r.gain < new.gain => *r = new,
            Some(_) => {}
            None => self.mix.effects.push(new),
        }
    }

    /// Bildet ein Ereignis auf einen Klang ab, gedämpft nach Abstand zu den Spielern seiner Stufe und Tageszeit. Setzt im
    /// selben Takt das Warnstück ein (`alarm`), ist die Glocke der Welle nur der Ersatz (`Mix::bell`). Was ein Zauber trifft,
    /// klingt erst mit seinem Einschlag (`Delay`).
    fn event(&mut self, f: &Frame, e: &Event, t: f64, alarm: bool) {
        let typ = e.type_();
        let spare = alarm && typ == "wave";
        let w = f.stage(e.stage).and_then(|s| s.world.as_deref());
        let level = w.and_then(level_of);
        let cue = if typ == SKILL_CAST_EVENT {
            let skill = e.data.get("skill").and_then(|v| v.as_str()).unwrap_or("");
            self.reg.skill_slot(skill).map(|s| (Cow::Owned(s), false))
        } else if let Some(i) = level.filter(|_| typ == ARRIVED_EVENT) {
            Some((Cow::Borrowed(LEVELS[i].arrival), false))
        } else {
            event_cue(typ).map(|c| (Cow::Borrowed(c.slot), c.global))
        };
        let Some((slot, global)) = cue else { return };
        if slot.is_empty() {
            return;
        }
        if global && !spare {
            // Warnung senkt die Musik, auch wenn der Klang fehlt
            self.duck = extend_duck(&self.duck, t, self.reg.mixing().duck);
        }
        let (x, has_x) = event_x(e, w);
        let night = match (night_gain(phase_of(w)), &self.reg.fight) {
            _ if is_ui(&slot) => 1.0,
            (g, Some(k)) if g < 1.0 && typ == SKILL_CAST_EVENT => k.spell_night,
            (g, _) => g,
        };
        let r = Request {
            slot,
            gain: attenuation(x, has_x, self.ears_of(f, e.stage), global) * night,
            room: level,
        };
        if typ == WINDUP_EVENT && !self.omen.admit(e, r.gain, self.reg.omen, self.tick) {
            return;
        }
        let Some(wait) = self.delay.wait(e) else {
            return;
        };
        if spare {
            self.mix.bell = Some(r);
        } else if wait > 0 {
            self.delay.push(wait, r);
        } else {
            self.add(r);
        }
    }

    /// Die Ausschnitte der lokalen Spieler in Stufe `stage` (`ears::ears_in`) im wiederverwendeten Puffer.
    pub fn ears_of(&mut self, f: &Frame, stage: i64) -> &[Ear] {
        ears_in(f, stage, &mut self.ears);
        &self.ears
    }

    /// Spielt den Hub-Ausbau-Klang, wenn die Hub-Stufe einer Stufe gegenüber dem vorigen Frame steigt
    /// (audioCore.ts › onHubLevel); eine neue oder wiederkehrende Stufe klingt beim ersten Sehen nicht.
    fn hub_levels(&mut self, f: &Frame) {
        self.next.clear();
        for st in &f.stages {
            let Some(w) = st.world.as_deref() else { continue };
            let lv = w.hub_level;
            let grown = |h: &HubMark| h.stage == st.index && lv > h.level && (w.time - h.time).abs() < 1.0;
            if self.hubs.iter().any(grown) {
                self.add(Request {
                    room: level_of(w),
                    ..sound(SLOT_HUB, 1.0)
                });
            }
            self.next.push(HubMark {
                stage: st.index,
                level: lv,
                time: w.time,
            });
        }
        std::mem::swap(&mut self.hubs, &mut self.next);
    }

    /// Bestimmt den Musikzustand und stellt das Mischpult darauf ein; wahr, wenn jetzt das Warnstück einsetzt.
    fn score(&mut self, f: &Frame) -> bool {
        self.watch.look(f, self.delay.falling());
        let fallen = f.events.iter().any(|e| e.type_() == "castleFallen");
        let view = view_of(f, &self.watch);
        let prev = self.score.step(&view, fallen, &self.reg.times);
        let state = self.score.state;
        let mut slot = state.slot();
        if let Some(i) = level_index(view.biome, view.depth).filter(|_| state == MusicState::Depth) {
            slot = LEVELS[i].music;
        }
        if state == MusicState::Festival {
            slot = festival_slot(view.festival);
            if !self.reg.music.contains_key(slot) {
                slot = "music:fest"; // Welt ohne eigenes Stück
            }
        }
        if !self.reg.music.contains_key(slot) {
            slot = ""; // Lücke: Stille, das laufende Stück blendet aus
        }
        // B-1477: ruhige Musik nur ab und zu (Menü und Film bleiben, wie sie sind)
        let pace = if f.scenery == Scenery::None {
            f.settings.music_pace
        } else {
            super::pace::ALWAYS
        };
        if !self.pace.audible(state, pace) {
            slot = "";
        }
        let times = &self.reg.times;
        let depth = (!view.lobby).then_some(view.depth);
        let before = std::mem::replace(&mut self.depth, depth);
        let how = if state.calm() && before.is_some() && before != depth {
            times.level // die Ebene wechselt: überblenden ohne Pause, auch mitten aus einem Kampf
        } else {
            if prev == state && state.calm() {
                times.level // ein Auftritt kommt oder geht
            } else {
                change(prev, state, times)
            }
        };
        self.deck.play(slot, how, state.length(times));
        state == MusicState::Warning && prev != state && !slot.is_empty()
    }

    /// Rückt die Übergänge weiter. Ducking senkt die Musik unter einer Warnglocke; Warnung und Entwarnung sind selbst die
    /// Nachricht und bleiben voll.
    fn music(&mut self, t: f64) {
        self.deck.step();
        self.mix.music = self.deck.voices();
        let g = duck_gain(t, &self.duck);
        for v in self.mix.music.iter_mut().filter(|v| !v.once) {
            v.gain *= g;
        }
    }
}

/// Die Tageszeit der Welt ("" ohne Welt).
pub fn phase_of(w: Option<&World>) -> &str {
    w.map_or("", |w| w.cycle.phase.as_str())
}

/// Der Auszug für die Musik über alle Stufen mit lokalen Spielern: Ohne Stufe und in seiner Kulisse läuft das Menü (Lobby);
/// die Gefahr und der Boss kommen aus `Watch` (im Startfilm entscheidet über den Boss allein `Frame::tone`), Tiefe zählt nur, wenn alle Spieler unter Tage stehen,
/// dann gilt die flachste Ebene; die Tageszeit der ersten Stufe gilt
/// (der Zyklus läuft auf der Insel gemeinsam).
pub fn view_of<'a>(f: &'a Frame, watch: &Watch) -> MusicView<'a> {
    if f.scenery == Scenery::Menu || f.stages.is_empty() {
        return MusicView {
            lobby: true,
            ..MusicView::default()
        };
    }
    let mut v = MusicView {
        depth: -1,
        danger: watch.danger,
        sighted: watch.sighted,
        cleared: watch.cleared,
        boss: watch.boss && f.scenery == Scenery::None,
        film: f.scenery == Scenery::Film,
        tone: f.tone,
        ..MusicView::default()
    };
    for st in &f.stages {
        let Some(w) = st.world.as_deref() else { continue };
        if v.phase.is_empty() {
            v.phase = w.cycle.phase.as_str();
        }
        if v.festival.is_empty()
            && let Some(fs) = w.festival.as_ref()
        {
            v.festival = fs.effect.as_str();
        }
        if v.depth < 0 || st.depth < v.depth {
            (v.depth, v.biome) = (st.depth, w.biome.id.as_str());
        }
    }
    v.depth = v.depth.max(0);
    v
}

#[cfg(test)]
#[path = "mix_tests.rs"]
mod mix_tests;
