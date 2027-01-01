//! Begleiter der Spieler 3 und 4 in der Sitzung (B-1333): welches Gerät welchen Begleiter steuert. Kommen, Gehen und Rechnen
//! liegen im Raum (`k3c_room::room::companions`) und in der Simulation (`k3c_sim::companion`).

use std::collections::BTreeMap;

use k3c_room::fehler::Fehler as RoomFehler;
use k3c_room::room::Log as _;
use k3c_sim::companion::CompanionCommand;

use super::actions::reason;
use super::error::{UserError, err_no_game, user_err};
use super::session::{CONN, DEVICE_ID, Session};
use crate::view::MAX_PLAYERS;
use crate::view::companion::{CompanionSeat, MAX_COMPANIONS, MAX_SLOTS};
use crate::view::frame::{Cue, CueKind};
use crate::view::input::{Command, DeviceID};

/// Ein Begleiter am Gerät: sein Platz im Raum und was die Anzeige davon sieht.
#[derive(Clone, Copy, Debug)]
struct Helper {
    slot: i64,
    seat: CompanionSeat,
}

/// Die Begleiter des laufenden Spiels nach Index.
#[derive(Debug, Default)]
pub struct Helpers {
    list: Vec<Helper>,
    /// Puffer von `send_companion`, je Aufruf geleert
    cmd: BTreeMap<i64, CompanionCommand>,
}

impl Helpers {
    pub fn seats(&self) -> impl Iterator<Item = CompanionSeat> + '_ {
        self.list.iter().map(|h| h.seat)
    }

    /// Der Begleiter `index`, den gerade jemand steuert.
    fn led(&self, index: i64) -> Option<Helper> {
        self.list
            .iter()
            .find(|h| h.seat.index == index && !h.seat.lost)
            .copied()
    }

    /// Erster freier Platz des Geräts hinter den Monarchen.
    fn free_slot(&self) -> Option<i64> {
        let used = |s: i64| self.list.iter().any(|h| h.slot == s && !h.seat.lost);
        (MAX_PLAYERS as i64..MAX_SLOTS as i64).find(|s| !used(*s))
    }
}

impl Session {
    /// Lehnt ein Gerät ab, das schon einen Begleiter steuert: Ein Gerät führt nur eine Figur.
    pub(super) fn not_helping(&self, d: DeviceID) -> Result<(), UserError> {
        match self.helpers.seats().find(|s| s.device == d && !s.lost) {
            Some(s) => Err(user_err(format!("{d} steuert schon Spieler {}", s.index + 1), None)),
            None => Ok(()),
        }
    }

    /// Nimmt das Gerät `d` als Begleiter auf; ein wartender Begleiter wird fortgesetzt.
    pub(super) fn companion_join(&mut self, d: DeviceID) -> Result<i64, UserError> {
        if self.m.is_none() {
            return Err(err_no_game());
        }
        if let Some(h) = self.helpers.list.iter().find(|h| h.seat.device == d && !h.seat.lost) {
            return Ok(h.seat.index);
        }
        if self.devs.values().any(|v| *v == d) {
            return Err(user_err(format!("{d} steuert schon einen Monarchen"), None));
        }
        let Some(slot) = self.helpers.free_slot() else {
            return Err(user_err(format!("Höchstens {MAX_COMPANIONS} Begleiter"), None));
        };
        let joined = self
            .with_room(|r, env| r.join_companion(env, DEVICE_ID, CONN, slot))
            .unwrap_or(Err(RoomFehler::RoomNotFound));
        let index = joined.map_err(|e| {
            let msg = format!("Ein Begleiter kann jetzt nicht dazukommen{}", reason(&e));
            user_err(msg, Some(Box::new(e)))
        })?;
        self.helpers.list.retain(|h| h.seat.index != index);
        let seat = CompanionSeat {
            index,
            device: d,
            lost: false,
        };
        self.helpers.list.push(Helper { slot, seat });
        self.helpers.list.sort_by_key(|h| h.seat.index);
        self.companion_cue(CueKind::CompanionJoined, seat);
        self.log
            .info("👑 Begleiter kommt", &[("player", &index), ("device", &d.to_string())]);
        Ok(index)
    }

    /// Der Spieler des Begleiters geht; die Münzen bleiben liegen.
    pub(super) fn companion_leave(&mut self, index: i64) -> Result<(), UserError> {
        let Some(h) = self.helpers.led(index) else {
            return Err(user_err(format!("Begleiter {} spielt nicht", index + 1), None));
        };
        self.with_room(|r, env| r.leave_companion(env, DEVICE_ID, CONN, h.slot))
            .unwrap_or(Err(RoomFehler::RoomNotFound))
            .map_err(|e| user_err("Der Begleiter kann jetzt nicht gehen", Some(Box::new(e))))?;
        self.helpers.list.retain(|o| o.seat.index != index);
        self.companion_cue(CueKind::CompanionLeft, h.seat);
        self.log.info("👋 Begleiter geht", &[("player", &index)]);
        Ok(())
    }

    /// Der Controller fehlt: Der Begleiter wartet unsichtbar mit seinem Beutel bei seinem Monarchen (koop.md § 3).
    pub(super) fn companion_rest(&mut self, index: i64) {
        let Some(h) = self.helpers.led(index) else {
            return;
        };
        let rested = self.with_room(|r, env| r.rest_companion(env, DEVICE_ID, CONN, h.slot));
        if let Some(Err(e)) = rested {
            self.log
                .warn("🚫 Begleiter kann nicht warten", &[("player", &index), ("err", &e)]);
        }
        for o in self.helpers.list.iter_mut().filter(|o| o.seat.index == index) {
            o.seat.lost = true;
        }
        self.companion_cue(CueKind::CompanionLeft, h.seat);
        self.log.info(
            "🔌 Begleiter wartet auf seinen Controller",
            &[("player", &index), ("device", &h.seat.device.to_string())],
        );
    }

    /// Setzt die gehaltene Eingabe des Begleiters für den nächsten Takt; ohne Spiel geschieht nichts.
    pub(super) fn companion_send(&mut self, index: i64, c: &Command) -> Result<(), UserError> {
        if self.m.is_none() {
            return Ok(());
        }
        let Some(h) = self.helpers.led(index) else {
            return Err(user_err(format!("Begleiter {} spielt nicht", index + 1), None));
        };
        self.helpers.cmd.clear();
        self.helpers.cmd.insert(h.slot, c.companion());
        let cmd = &self.helpers.cmd;
        let room = self.m.as_mut().and_then(|m| m.rooms.get_mut(&self.code));
        room.map_or(Err(RoomFehler::RoomNotFound), |r| {
            r.companion_input(DEVICE_ID, CONN, cmd)
        })
        .map_err(|e| user_err("Eingabe des Begleiters abgelehnt", Some(Box::new(e))))
    }

    fn companion_cue(&mut self, kind: CueKind, s: CompanionSeat) {
        self.cues.push(Cue {
            kind,
            player: s.index,
            text: String::new(),
            device: s.device,
        });
    }
}

#[cfg(test)]
#[path = "companions_tests.rs"]
mod companions_tests;
