//! Begleiter der Spieler 3 und 4 aus Sicht der Anzeige (B-1333, docs/rules/koop.md § 3). Sie haben keinen `Seat` und keine
//! Zelle: Jeder steht im Bild des Monarchen, bei dem er gerade ist.

use k3c_sim::companion::{Companion, CompanionCommand, FIRST_INDEX, ViewSpan, view_span};

use super::MAX_PLAYERS;
use super::cell::Cell;
use super::frame::Frame;
use super::input::{Command, DeviceID};

/// Höchstzahl der Begleiter am Gerät.
pub const MAX_COMPANIONS: usize = 2;
/// Plätze am Gerät: zwei Monarchen, dahinter die Begleiter.
pub const MAX_SLOTS: usize = MAX_PLAYERS + MAX_COMPANIONS;

/// Skill-Platz der Eingabe (LB bzw. Q), mit dem der Begleiter heilt.
const HEAL_SKILL: i64 = 1;

/// Der Platz eines Begleiters am Gerät. `index` ist sein Spieler-Index (2 = Spieler 3), nie ein Index für Zweier-Listen.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct CompanionSeat {
    pub index: i64,
    pub device: DeviceID,
    /// Sein Controller fehlt: Der Begleiter wartet unsichtbar mit seinem Beutel.
    pub lost: bool,
}

impl Command {
    /// Der Befehl eines Begleiters: wie der Monarch laufen, zahlen und schlagen; heilen und wechseln liegen auf den ersten zwei
    /// Skill-Tasten.
    pub fn companion(&self) -> CompanionCommand {
        let c = self.sim();
        CompanionCommand {
            move_x: c.move_x,
            sprint: c.sprint,
            pay: c.pay,
            attack: c.attack,
            heal: c.skill == HEAL_SKILL,
            swap: self.swap,
        }
    }
}

/// Nummer eines Begleiters unter den Begleitern (0 oder 1).
pub fn number(index: i64) -> Option<usize> {
    usize::try_from(index - FIRST_INDEX)
        .ok()
        .filter(|n| *n < MAX_COMPANIONS)
}

impl Frame {
    /// Die sichtbaren Begleiter in der Stufe der Zelle `c`.
    pub fn companions(&self, c: &Cell) -> impl Iterator<Item = &Companion> + '_ {
        let list = self.world(c).map_or(&[][..], |w| w.companions.list.as_slice());
        list.iter().filter(|b| !b.free)
    }

    /// Die Begleiter, die gerade beim Monarchen der Zelle `c` sind.
    pub fn own_companions(&self, c: &Cell) -> impl Iterator<Item = &Companion> + '_ {
        let lord = self.seat(c.player).map(|s| s.monarch);
        self.companions(c).filter(move |b| Some(b.lord) == lord)
    }

    /// Der Welt-Bereich, den die Zelle `c` wegen der Begleiter ihres Monarchen zeigen muss.
    pub fn companion_span(&self, c: &Cell) -> Option<ViewSpan> {
        view_span(self.world(c)?, self.seat(c.player)?.monarch)
    }

    /// Ob das Gerät `d` einen Begleiter steuert.
    pub fn leads_companion(&self, d: DeviceID) -> bool {
        self.companions.iter().any(|s| !s.lost && s.device == d)
    }
}

#[cfg(test)]
#[path = "companion_tests.rs"]
mod companion_tests;
