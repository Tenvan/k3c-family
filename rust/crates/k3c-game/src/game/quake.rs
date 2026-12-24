//! Beben beim Einschlag des Meteors: Die Kamera der nahen Zellen zittert kurz und kommt zur Ruhe. Nur Darstellung; der
//! Versatz ist eine Funktion der Uhr und wird nach jedem Bild zurückgenommen, damit die Kamera nicht wegläuft.

use crate::art::spelltime::spell_time;
use crate::view::cell::Cell;
use crate::view::frame::Frame;

/// Der Zauber, der die Erde beben lässt.
const HEAVY: &str = "meteor";
/// Ausschlag am Anfang in Units (11 Punkte des Vorbilds).
const REACH: f64 = 11.0 / 45.3;
/// Schwingungen je Sekunde.
const RATE: f64 = 9.0;
/// Ende des Stoßes und des Nachbebens in Sekunden.
const SHOCK: f64 = 0.7;
const REST: f64 = 1.4;
/// Bis zu dieser Entfernung (Units) bebt es voll, bei der doppelten gar nicht mehr.
const NEAR: f64 = 22.0;

struct Hit {
    stage: i64,
    x: f64,
    /// Uhr des Einschlags
    at: f64,
}

#[derive(Default)]
pub struct Quake {
    hits: Vec<Hit>,
    saved: Vec<f64>,
}

/// Ausschlag in Units, `t` Sekunden nach dem Einschlag.
fn swing(t: f64) -> f64 {
    if !(0.0..REST).contains(&t) {
        return 0.0;
    }
    let shock = (1.0 - t / SHOCK).max(0.0).powi(2);
    let after = 0.16 * (1.0 - t / REST);
    REACH * shock.max(after) * (std::f64::consts::TAU * RATE * t).sin()
}

impl Quake {
    /// Merkt sich neue Einschläge und vergisst alte.
    pub fn listen(&mut self, f: &Frame) {
        let now = f.clock;
        // Eine zurückgestellte Uhr heißt: anderes Spiel
        self.hits.retain(|h| now < h.at + REST && h.at < now + REST * 2.0);
        for e in f.events.iter().filter(|e| e.type_() == "skillCast") {
            let text = |k: &str| e.data.get(k).and_then(|v| v.as_str());
            let x = e.data.get("x").and_then(serde_json::Value::as_f64);
            if let (Some(HEAVY), Some(x)) = (text("skill"), x) {
                let at = now + spell_time(HEAVY).hit;
                self.hits.push(Hit { stage: e.stage, x, at });
            }
        }
    }

    /// Verschiebt die Kameras für dieses Bild. Wer Blitze abschaltet, bekommt auch kein Beben.
    pub fn apply(&mut self, f: &mut Frame) {
        self.saved.clear();
        self.saved.extend(f.cells.iter().map(|c| c.camera.x));
        if self.hits.is_empty() || f.settings.flashes_off {
            return;
        }
        for i in 0..f.cells.len() {
            let add = self.offset(f, &f.cells[i]);
            f.cells[i].camera.x += add;
        }
    }

    fn offset(&self, f: &Frame, c: &Cell) -> f64 {
        let stage = f.seats.iter().find(|s| s.player == c.player).map_or(0, |s| s.stage);
        let own = self.hits.iter().filter(|h| h.stage == stage);
        own.map(|h| {
            let far = (h.x - c.camera.x).abs() / NEAR;
            swing(f.clock - h.at) * (2.0 - far).clamp(0.0, 1.0)
        })
        .sum::<f64>()
        .clamp(-REACH, REACH)
    }

    /// Nimmt die Verschiebung zurück.
    pub fn settle(&mut self, cells: &mut [Cell]) {
        for (c, x) in cells.iter_mut().zip(&self.saved) {
            c.camera.x = *x;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{REACH, REST, swing};

    /// Das Beben beginnt mit dem Einschlag, bleibt im Rahmen, klingt ab und endet.
    #[test]
    fn beben_klingt_ab() {
        let peak = |a: f64, b: f64| {
            let steps = (0..200).map(|i| swing(a + (b - a) * f64::from(i) / 200.0).abs());
            steps.fold(0.0, f64::max)
        };
        assert!(swing(-0.01).abs() < 1e-9 && swing(REST).abs() < 1e-9);
        let (first, later, last) = (peak(0.0, 0.2), peak(0.4, 0.6), peak(1.2, 1.4));
        assert!(first <= REACH && first > REACH * 0.6, "{first}");
        assert!(first > later * 3.0 && later > last, "{first} {later} {last}");
    }
}
