//! Wer mitspielt: Beitreten und Gehen der Monarchen und ihre Geräte (Teil von `Session`).

use k3c_room::fehler::Fehler as RoomFehler;
use k3c_room::room::Log as _;

use super::error::{UserError, describe, err_no_game, user_err};
use super::session::{CONN, DEVICE_ID, Session};
use crate::view::MAX_PLAYERS;
use crate::view::frame::CueKind;
use crate::view::input::DeviceID;

impl Session {
    /// Nimmt das Gerät `d` als weiteren Spieler auf; spielt es schon, liefert es seinen Spieler.
    pub(super) fn join_device(&mut self, d: DeviceID) -> Result<i64, UserError> {
        if self.m.is_none() {
            return Err(err_no_game());
        }
        if let Some((slot, _)) = self.devs.iter().find(|(_, dv)| **dv == d) {
            return Ok(*slot);
        }
        let Some(slot) = (0..MAX_PLAYERS as i64).find(|s| !self.devs.contains_key(s)) else {
            return Err(user_err(format!("Höchstens {MAX_PLAYERS} Spieler"), None));
        };
        let name = self.name.clone();
        let code = self.code.clone();
        let res = self
            .m
            .as_mut()
            .and_then(|m| m.rooms.get_mut(&code))
            .map(|r| r.add_slot(DEVICE_ID, CONN, slot));
        res.unwrap_or(Err(RoomFehler::RoomNotFound))
            .map_err(|e| describe(&e, &name))?;
        self.devs.insert(slot, d);
        self.sync_stages();
        self.last = self.devices();
        self.cue(CueKind::Joined, slot, "");
        let dev = d.to_string();
        self.log
            .info("👑 Spieler kommt", &[("player", &slot), ("device", &dev)]);
        Ok(slot)
    }

    /// Lässt den Spieler gehen; sein Monarch ist frei. Der letzte Spieler bleibt (Spiel über `close` beenden).
    pub(super) fn leave_player(&mut self, player: i64) -> Result<(), UserError> {
        if self.m.is_none() {
            return Err(err_no_game());
        }
        if !self.devs.contains_key(&player) {
            return Err(user_err(format!("Spieler {} spielt nicht", player + 1), None));
        }
        if self.devs.len() == 1 {
            return Err(user_err(
                "Der letzte Spieler kann nicht gehen, das Spiel über das Menü beenden",
                None,
            ));
        }
        let name = self.name.clone();
        match self.with_room(|r, env| r.remove_slot(env, DEVICE_ID, CONN, player)) {
            Some(Ok(_)) => {}
            Some(Err(e)) => return Err(describe(&e, &name)),
            None => return Err(describe(&RoomFehler::RoomNotFound, &name)),
        }
        self.devs.remove(&player);
        self.sync_stages();
        self.last = self.devices();
        self.cue(CueKind::Left, player, "");
        self.log.info("👋 Spieler geht", &[("player", &player)]);
        Ok(())
    }

    /// Die Geräte der Spieler nach Slot.
    pub(super) fn devices(&self) -> Vec<DeviceID> {
        (0..MAX_PLAYERS as i64)
            .filter_map(|s| self.devs.get(&s).copied())
            .collect()
    }
}
