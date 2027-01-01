//! Begleiter der Spieler 3 und 4 in der Schleife (B-1333): wer dazukommt, wer steuert und was geschieht, wenn ein Controller
//! fehlt. Ein freies Gerät wird mit A der zweite Monarch, solange der fehlt, danach Begleiter; mit X wird es gleich Begleiter.

use k3c_platform::log;

use super::Game;
use crate::view::MAX_PLAYERS;
use crate::view::companion::MAX_COMPANIONS;
use crate::view::frame::{Cue, CueKind};
use crate::view::input::{Action, DeviceID, DeviceInput, Input};

/// Freie Geräte, die gerade die Kampf-Taste halten: Nur der Druck zählt.
#[derive(Debug, Default)]
pub(super) struct Pressed(Vec<DeviceID>);

impl Pressed {
    /// Ob das Gerät die Kampf-Taste in diesem Takt neu drückt.
    fn hit(&mut self, di: &DeviceInput) -> bool {
        let was = self.0.contains(&di.device);
        if di.command.attack && !was {
            self.0.push(di.device);
        } else if !di.command.attack && was {
            self.0.retain(|d| *d != di.device);
        }
        di.command.attack && !was
    }
}

impl Game {
    /// Begleiter ohne ihren Controller warten unsichtbar.
    pub(super) fn rest_companions(&mut self, input: &Input) {
        for i in 0..self.frame.companions.len() {
            let s = self.frame.companions[i];
            if !s.lost && !input.devices.iter().any(|di| di.device == s.device) {
                self.sim.rest_companion(s.index);
                self.frame.companions[i].lost = true;
            }
        }
    }

    /// Die Eingaben der Controller an ihre Begleiter.
    pub(super) fn lead_companions(&mut self, input: &Input) {
        for s in self.frame.companions.iter().filter(|s| !s.lost) {
            let Some(di) = input.devices.iter().find(|di| di.device == s.device) else {
                continue;
            };
            if let Err(e) = self.sim.command_companion(s.index, di.command) {
                log::warn("🚫 Befehl abgelehnt", &[("player", &s.index), ("err", &e)]);
            }
        }
    }

    /// Ob das freie Gerät `di` jetzt Begleiter wird: mit X, oder mit A, wenn beide Monarchen gespielt werden. Ein wartender
    /// Begleiter kommt dabei zuerst zurück, nie von selbst: Jede Verbindung hat eine neue Pad-ID, auch dasselbe Pad.
    pub(super) fn wants_companion(&mut self, di: &DeviceInput) -> bool {
        let hit = self.pressed.hit(di);
        let seats = &self.frame.companions;
        let full = self.frame.seats.len() >= MAX_PLAYERS;
        let room = seats.iter().filter(|s| !s.lost).count() < MAX_COMPANIONS;
        (hit && room) || (full && di.actions.contains(&Action::Confirm))
    }

    pub(super) fn join_companion(&mut self, d: DeviceID) {
        match self.sim.join_companion(d) {
            Ok(p) => log::info("👑 Gerät steuert einen Begleiter", &[("device", &d), ("player", &p)]),
            Err(e) => self.cues.push(Cue {
                kind: CueKind::Denied,
                player: -1,
                text: e.to_string(),
                ..Cue::default()
            }),
        }
    }
}

#[cfg(test)]
#[path = "companions_tests.rs"]
mod companions_tests;
