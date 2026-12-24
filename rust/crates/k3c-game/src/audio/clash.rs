//! Schlag und Treffer im Nahkampf: Beide Klänge sind kurz und hart und kommen oft im selben Takt, viele Male hintereinander.
//! Der erste Schlag ist deutlich, die folgenden treten zurück, damit Zauber und Musik darüber zu hören bleiben. Reine Logik
//! mit einem Takt Gedächtnis, Werte aus `tuning::Fight`.

use super::mix::Request;
use super::music::TPS;
use super::tuning::Fight;

/// Die Klänge eines Nahkampfs.
pub const BLOWS: [&str; 2] = ["sfx:strike", "sfx:hit"];

/// Wie dicht die Schläge gerade fallen.
#[derive(Clone, Copy, Debug, Default)]
pub struct Clash {
    /// 1 direkt nach einem vollen Schlag, 0 nach der Erholung
    heat: f64,
    /// Takt des letzten Schlags
    last: u64,
}

impl Clash {
    /// Stellt die Pegel der Schläge unter den fertigen Aufträgen des Takts `tick` ein. Für beide Spieler gemeinsam: Sie
    /// sitzen vor demselben Lautsprecher.
    #[allow(clippy::cast_precision_loss)]
    pub fn settle(&mut self, effects: &mut [Request], b: &Fight, tick: u64) {
        let loudest = effects
            .iter()
            .filter(|r| is_blow(r))
            .map(|r| r.gain)
            .fold(0.0, f64::max);
        if loudest <= 0.0 {
            return;
        }
        let quiet = (tick - self.last) as f64 / TPS as f64;
        let heat = (self.heat - quiet / b.rest).max(0.0);
        let level = b.level * (1.0 - (1.0 - b.again) * heat);
        let mut first = true;
        for r in effects.iter_mut().filter(|r| is_blow(r)) {
            // Der lautere führt; sind beide gleich laut, der erste
            if r.gain < loudest || !first {
                r.gain = r.gain.min(loudest * b.together);
            } else {
                first = false;
            }
            r.gain *= level;
        }
        (self.heat, self.last) = (heat.max(loudest), tick);
    }
}

fn is_blow(r: &Request) -> bool {
    BLOWS.contains(&r.slot.as_ref())
}

#[cfg(test)]
#[path = "clash_tests.rs"]
mod clash_tests;
