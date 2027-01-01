//! Zustand der Begleiter: Eingabe, Figur und die Liste je Stufe. Reine Daten; ein Begleiter steht nie in `World::players`.

use std::sync::Arc;

use k3c_data::companion::CompanionData;
use serde::{Deserialize, Serialize};

use crate::state::omit::{is_false, is_zero_f64};

/// Eingabe eines Begleiters für einen Takt.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct CompanionCommand {
    /// -1 (links) bis 1 (rechts).
    pub move_x: f64,
    pub sprint: bool,
    /// Bezahl-Taste gehalten: Münze geben oder fallen lassen.
    pub pay: bool,
    /// Kampf-Taste gehalten: schlagen oder schießen.
    pub attack: bool,
    /// Heil-Taste gehalten: heilt, sobald es wieder geht.
    pub heal: bool,
    /// Wechsel-Taste: Nur der Druck zählt, nicht das Halten.
    pub swap: bool,
}

/// Warum ein Begleiter zum anderen Monarchen springt.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Jump {
    Key,
    Edge,
}

/// Die Figur von Spieler 3 oder 4.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Companion {
    /// ID in der Stufe; nach jedem Sprung und Stufenwechsel eine neue.
    pub id: i64,
    /// Spieler-Index: 2 für Spieler 3, 3 für Spieler 4.
    pub index: i64,
    /// Spieler-Index seines Monarchen.
    pub lord: i64,
    pub x: f64,
    pub vx: f64,
    pub facing: i64,
    pub gold: i64,
    /// Niemand steuert ihn: unsichtbar, kein Ziel, ohne Wirkung.
    #[serde(skip_serializing_if = "is_false")]
    pub free: bool,
    #[serde(skip_serializing_if = "is_false")]
    pub paying: bool,
    /// Angefangene Zahlung wie beim Monarchen (`Player::pay_key`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pay_key: Option<String>,
    #[serde(skip)]
    pub pay_amount: i64,
    #[serde(skip)]
    pub pay_cooldown: f64,
    /// Dorthin fliegt die zuletzt gezahlte Münze.
    #[serde(skip)]
    pub toss_x: Option<f64>,
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub attack_cooldown: f64,
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub heal_cooldown: f64,
    /// Sekunden bis zum nächsten möglichen Wechsel.
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub swap_wait: f64,
    /// So lange ist er nach einem Treffer benommen.
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub dazed_for: f64,
    /// So lange ist er kein Ziel.
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub safe_for: f64,
    /// Platz, an dem er gerade mitbaut.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub building: Option<i64>,
    /// Sekunden ohne Eingabe.
    #[serde(skip)]
    pub idle_for: f64,
    #[serde(skip)]
    pub swap_held: bool,
    /// Ein zweiter Monarch wird gesteuert, zu dem er wechseln kann (`travel.rs`, nach jedem Takt neu).
    #[serde(skip)]
    pub can_swap: bool,
    /// Gewünschter Sprung; die Insel führt ihn nach dem Schritt der Stufen aus.
    #[serde(skip)]
    pub jump: Option<Jump>,
    /// Eingabe des nächsten Takts (`set_command`).
    #[serde(skip)]
    pub cmd: CompanionCommand,
}

impl Companion {
    /// Kann er handeln?
    pub fn awake(&self) -> bool {
        !self.free && self.dazed_for <= 0.0
    }
}

/// Die Begleiter einer Stufe, nach Index geordnet, und ihre Werte.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Companions {
    pub list: Vec<Companion>,
    /// `None` ohne native Regeln.
    #[serde(skip)]
    pub cfg: Option<Arc<CompanionData>>,
}

impl Companions {
    pub fn is_empty(&self) -> bool {
        self.list.is_empty()
    }

    pub fn by_index(&self, index: i64) -> Option<&Companion> {
        self.list.iter().find(|c| c.index == index)
    }

    pub fn by_id(&self, id: i64) -> Option<&Companion> {
        self.list.iter().find(|c| c.id == id)
    }
}
