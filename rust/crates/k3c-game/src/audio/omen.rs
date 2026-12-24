//! Vorbote vor einem Flächenschlag (B-1370): ein tiefer, leiser Klang, wenn ein Gegner ausholt (Ereignis `windup`). Damit
//! daraus kein Trommelfeuer wird, klingt er frühestens nach `abstand` Sekunden wieder, für eine Flammenspur (jede Sekunde
//! eine neue Fläche) erst nach `spur` Sekunden. Werte: data/sounds.json › mischung.vorbote.

use super::music::TPS;
use super::tuning::Omen as Gaps;
use crate::view::frame::Event;

/// Ereignis des Ausholens.
pub const WINDUP_EVENT: &str = "windup";
/// Ohne den Abschnitt in den Daten.
const DEFAULT: Gaps = Gaps { gap: 1.5, trail: 8.0 };

/// Merkt, wann der Vorbote zuletzt klang (Takte); für beide Spieler gemeinsam, sie sitzen vor demselben Lautsprecher.
#[derive(Clone, Copy, Debug, Default)]
pub struct Omen {
    last: Option<u64>,
    trail: Option<u64>,
}

impl Omen {
    /// Ob der Vorbote zum Ereignis `e` im Takt `tick` klingen darf. Wer ihn nicht hört (`gain` 0), verbraucht nichts.
    #[allow(clippy::cast_precision_loss)]
    pub fn admit(&mut self, e: &Event, gain: f64, gaps: Option<Gaps>, tick: u64) -> bool {
        if gain <= 0.0 {
            return false;
        }
        let gaps = gaps.unwrap_or(DEFAULT);
        let fire = e.data.get("ability").and_then(|v| v.as_str()) == Some("flameTrail");
        let rested = |at: Option<u64>, gap: f64| at.is_none_or(|a| (tick - a) as f64 / TPS as f64 >= gap);
        if !rested(self.last, gaps.gap) || fire && !rested(self.trail, gaps.trail) {
            return false;
        }
        self.last = Some(tick);
        if fire {
            self.trail = Some(tick);
        }
        true
    }
}

#[cfg(test)]
#[path = "omen_tests.rs"]
mod omen_tests;
