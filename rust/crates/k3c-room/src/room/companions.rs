//! Begleiter im Raum (B-1333, docs/rules/koop.md § 3): Spieler 3 und 4 kommen und gehen mitten im Spiel. Sie belegen keinen
//! Monarchen und keinen `Seat`; es bleibt bei höchstens zwei Bildhälften. Die Regeln rechnet `k3c_sim::companion`.
use std::collections::BTreeMap;

use k3c_sim::companion::{self, CompanionCommand, FIRST_INDEX};

use super::env::Env;
use super::log::{Level, short};
use super::types::{CompanionSeat, MAX_MONARCHS, MAX_SLOTS, MonarchState, Room};
use crate::fehler::Fehler;

impl Room {
    /// Ein Spieler des Geräts kommt als Begleiter dazu; liefert seinen Spieler-Index (2 oder 3). Wartet nach dem Laden oder einem
    /// Abbruch noch ein Begleiter mit diesem Index, übernimmt er dessen Beutel.
    pub fn join_companion(&mut self, env: &mut Env, id: &str, conn: u64, slot: i64) -> Result<i64, Fehler> {
        if slot >= MAX_SLOTS {
            return Err(Fehler::TooManySlots);
        }
        let taken = |d: &super::types::Device| d.observer || d.slots.contains_key(&slot);
        if !self.own(id, conn) || slot < 0 || self.devices.get(id).is_some_and(taken) {
            return Err(Fehler::BadRequest);
        }
        if self.companion_of(id, slot).is_some() {
            return Err(Fehler::BadRequest);
        }
        let max = self
            .isl
            .stages
            .first()
            .and_then(|w| w.companions.cfg.as_ref())
            .map_or(0, |c| c.max);
        let open = |i: &i64| !self.companions.contains_key(i) && self.isl.stage_of(*i).is_none();
        let free = (FIRST_INDEX..FIRST_INDEX + max).filter(open);
        // wer wartet, kommt zuerst wieder: Sonst bliebe sein Beutel liegen
        let index = match free.min_by_key(|i| (companion::find(&self.isl, *i).is_none(), *i)) {
            Some(i) => i,
            None if max > 0 => return Err(Fehler::RoomFull),
            None => FIRST_INDEX, // ohne Begleiter-Regeln nennt die Sim den Grund
        };
        self.sync_free();
        let lord = companion::join(&mut self.isl, index).map_err(|reason| Fehler::BadRequestReason { reason })?;
        let seat = CompanionSeat {
            device: id.to_string(),
            slot,
            input: CompanionCommand::default(),
        };
        self.companions.insert(index, seat);
        let device = short(id);
        self.log(
            env,
            Level::Info,
            "👑 Begleiter im Raum",
            &[
                ("device", &device),
                ("slot", &slot),
                ("begleiter", &index),
                ("monarch", &lord),
            ],
        );
        Ok(index)
    }

    /// Der Begleiter geht; seine Münzen bleiben am Boden liegen.
    pub fn leave_companion(&mut self, env: &mut Env, id: &str, conn: u64, slot: i64) -> Result<(), Fehler> {
        let index = self.companion_of(id, slot).filter(|_| self.own(id, conn));
        let Some(index) = index else {
            return Err(Fehler::BadRequest);
        };
        self.companions.remove(&index);
        companion::leave(&mut self.isl, index);
        let device = short(id);
        self.log(
            env,
            Level::Info,
            "👋 Begleiter hat den Raum verlassen",
            &[("device", &device), ("begleiter", &index)],
        );
        Ok(())
    }

    /// Einer der Controller des Geräts fehlt: Sein Begleiter wartet unsichtbar mit seinem Beutel bei seinem Monarchen, bis
    /// `join_companion` ihn wieder einsetzt. Das Gerät selbst bleibt verbunden.
    pub fn rest_companion(&mut self, env: &mut Env, id: &str, conn: u64, slot: i64) -> Result<(), Fehler> {
        let index = self.companion_of(id, slot).filter(|_| self.own(id, conn));
        let Some(index) = index else {
            return Err(Fehler::BadRequest);
        };
        self.companions.remove(&index);
        companion::rest(&mut self.isl, index);
        let device = short(id);
        self.log(
            env,
            Level::Info,
            "⏳ Begleiter wartet auf seinen Controller",
            &[("device", &device), ("begleiter", &index)],
        );
        Ok(())
    }

    /// Setzt die Eingaben der Begleiter des Geräts nach Slot, alles oder nichts; der Raum rechnet mit der zuletzt empfangenen.
    pub fn companion_input(
        &mut self,
        id: &str,
        conn: u64,
        input: &BTreeMap<i64, CompanionCommand>,
    ) -> Result<(), Fehler> {
        let known = |(slot, cmd): (&i64, &CompanionCommand)| {
            let index = self.companion_of(id, *slot).filter(|_| !cmd.move_x.is_nan());
            index.map(|i| (i, cmd.clone()))
        };
        let targets: Option<Vec<(i64, CompanionCommand)>> = input.iter().map(known).collect();
        let Some(targets) = targets.filter(|t| !t.is_empty() && self.own(id, conn)) else {
            return Err(Fehler::BadRequest);
        };
        for (index, cmd) in targets {
            if let Some(s) = self.companions.get_mut(&index) {
                s.input = cmd;
            }
        }
        Ok(())
    }

    /// Spieler-Index des Begleiters auf dem Platz `slot` des Geräts.
    pub fn companion_of(&self, id: &str, slot: i64) -> Option<i64> {
        let mut seats = self.companions.iter();
        seats.find(|(_, s)| s.device == id && s.slot == slot).map(|(i, _)| *i)
    }

    /// So viele Monarchen kann noch jemand übernehmen: die freien und, solange die Insel keine Begleiter kennt (auch keine wartenden),
    /// neue bis zur Grenze. Begleiter tragen die Spieler-Indizes nach den zwei Monarchen.
    pub(super) fn spare_monarchs(&self) -> usize {
        let helped = self.isl.stages.iter().any(|w| !w.companions.is_empty());
        let max = if helped { FIRST_INDEX as usize } else { MAX_MONARCHS };
        self.count(MonarchState::Free) + max.saturating_sub(self.monarchs.len())
    }

    /// Darf das Gerät `id` mit `slots` spielen, wenn es dafür `new` weitere Monarchen braucht und `released` abgibt?
    pub(super) fn monarchs_open(&self, id: &str, slots: &[i64], new: usize, released: usize) -> Result<(), Fehler> {
        if slots.iter().any(|&s| self.companion_of(id, s).is_some()) {
            return Err(Fehler::BadRequest); // der Slot spielt als Begleiter
        }
        if new > self.spare_monarchs() + released {
            return Err(Fehler::RoomFull);
        }
        Ok(())
    }

    /// Vor den Schritten: gibt der Insel die Eingaben; die Begleiter eines pausierten Geräts stehen still.
    pub(super) fn sync_companions(&mut self) {
        let still = CompanionCommand::default();
        for (index, s) in &self.companions {
            let cmd = if self.device_paused(&s.device) {
                &still
            } else {
                &s.input
            };
            companion::set_command(&mut self.isl, *index, cmd);
        }
    }

    /// Das Gerät ist weg: `gone` = verlassen (Münzen fallen), sonst getrennt (die Begleiter warten mit ihrem Beutel).
    pub(super) fn drop_companions(&mut self, id: &str, gone: bool) {
        let own = self.companions.iter().filter(|(_, s)| s.device == id);
        let indexes: Vec<i64> = own.map(|(i, _)| *i).collect();
        for index in indexes {
            self.companions.remove(&index);
            if gone {
                companion::leave(&mut self.isl, index);
            } else {
                companion::rest(&mut self.isl, index);
            }
        }
    }
}

#[cfg(test)]
#[path = "companions_tests.rs"]
mod companions_tests;
