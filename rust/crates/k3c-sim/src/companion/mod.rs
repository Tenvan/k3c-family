//! Begleiter der Spieler 3 und 4 (B-1333, docs/rules/koop.md § 3), nur native Regeln. Sie stehen in `World::companions`, nie in
//! `World::players`: Alle Regeln für zwei Monarchen bleiben, wie sie sind.
//!
//! `step.rs` rechnet einen Takt der Stufe (Laufen, Grenze, Reihenfolge), `fight.rs` Kampf, Heilen und Treffer, `work.rs` Münzen
//! und Bauen, `travel.rs` Beitreten, Gehen, Springen und Mitkommen, `save.rs` den Spielstand. Kein Zufall.

mod fight;
pub mod save;
mod state;
mod step;
mod travel;
mod work;

use std::sync::Arc;

use k3c_data::Data;
use serde_json::{Value, json};

use crate::island::Island;
use crate::state::World;
use crate::state::common::event;
use crate::state::links::{emit, unit_x};

pub(crate) use fight::{hit, targets};
pub use state::{Companion, CompanionCommand, Companions, Jump};
pub(crate) use step::step;
pub(crate) use travel::{bring, follow};
pub use travel::{join, leave, rest};
pub(crate) use work::stands_at;

/// Spieler-Index des ersten Begleiters: Vor ihm stehen die zwei Monarchen.
pub const FIRST_INDEX: i64 = 2;

/// Gibt allen Stufen die Werte der Begleiter (Aufruf beim Bauen der Insel).
pub(crate) fn enable(isl: &mut Island, data: &Data) {
    if !isl.values().native_rules {
        return;
    }
    let cfg = Arc::new(data.companion.clone());
    for w in &mut isl.stages {
        w.companions.cfg = Some(Arc::clone(&cfg));
    }
}

/// Setzt die Eingabe des Begleiters `index` für die nächsten Takte; ohne ihn geschieht nichts.
pub fn set_command(isl: &mut Island, index: i64, cmd: &CompanionCommand) {
    let all = isl.stages.iter_mut().flat_map(|w| w.companions.list.iter_mut());
    for c in all.filter(|c| c.index == index) {
        c.cmd.clone_from(cmd);
        c.cmd.move_x = if cmd.move_x.is_nan() {
            0.0
        } else {
            cmd.move_x.clamp(-1.0, 1.0)
        };
    }
}

/// Der Begleiter `index` und die Stufe, in der er steht.
pub fn find(isl: &Island, index: i64) -> Option<(usize, &Companion)> {
    let mut stages = isl.stages.iter().enumerate();
    stages.find_map(|(si, w)| w.companions.by_index(index).map(|c| (si, c)))
}

/// Welt-Bereich, den die Bildhälfte eines Monarchen zeigen muss.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ViewSpan {
    pub from: f64,
    pub to: f64,
}

/// Der Bereich vom Monarchen `lord` bis zu seinen gesteuerten Begleitern, mit Rand hinter jedem Begleiter; `None` ohne Begleiter.
/// Er reicht auf jeder Seite höchstens `limitUnits` + `viewMarginUnits` weit. Passt er in den normalen Ausschnitt, gilt der.
pub fn view_span(w: &World, lord: i64) -> Option<ViewSpan> {
    let cfg = w.companions.cfg.as_ref()?;
    let x = w.players.iter().find(|p| p.index == lord)?.x;
    let mut span: Option<ViewSpan> = None;
    for c in w.companions.list.iter().filter(|c| !c.free && c.lord == lord) {
        let gap = (c.x - x).clamp(-cfg.limit_units, cfg.limit_units);
        let s = span.get_or_insert(ViewSpan { from: x, to: x });
        s.from = s.from.min(x + gap - cfg.view_margin_units);
        s.to = s.to.max(x + gap + cfg.view_margin_units);
    }
    span
}

/// Meldet ein Ereignis des Begleiters `index` am Ort `x`; jedes trägt `companion`.
fn say(w: &mut World, typ: &str, index: i64, x: f64, fields: Value) {
    let mut ev = event(fields);
    ev.insert("companion".to_string(), json!(index));
    ev.insert("x".to_string(), json!(unit_x(x)));
    emit(w, typ, ev);
}

#[cfg(test)]
mod fight_tests;
#[cfg(test)]
mod testutil;
#[cfg(test)]
mod travel_tests;
#[cfg(test)]
mod work_tests;
