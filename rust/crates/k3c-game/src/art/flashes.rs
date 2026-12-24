//! Ein Blitz-Kontingent je Stufe für alles, was aufblitzt: Zauber, Treffer, Schilde (`fx`) und Todesblitze (`actors`). Beide
//! halten dasselbe Stück (`game::packages`), damit eine Bildhälfte nie mehr als drei Blitze je Sekunde zeigt.

use std::cell::RefCell;
use std::rc::Rc;

/// Mindestabstand zweier Blitze in gemalten Stufen (Sekunden). Etwas mehr als eine Drittelsekunde: Manche Blätter blitzen erst
/// bis zu 0,2 s nach ihrem Beginn, trotzdem fallen nie vier Blitze in eine Sekunde.
pub const GAP: f64 = 0.4;
/// Was so dicht beieinander beginnt (gut ein Takt), sieht man als einen Blitz.
pub const TOGETHER: f64 = 0.05;

/// Je Stufe der Beginn des letzten Blitzes in Darstellungszeit (`spelltime::ShowClock`). Kopien zählen gemeinsam.
#[derive(Clone, Debug, Default)]
pub struct Flashes(Rc<RefCell<Vec<(i64, f64)>>>);

impl Flashes {
    /// Beginnt einen Blitz, wenn der letzte der Stufe mindestens `gap` Sekunden her ist.
    pub fn claim(&self, stage: i64, now: f64, gap: f64) -> bool {
        let mut list = self.0.borrow_mut();
        let Some((_, last)) = list.iter_mut().find(|l| l.0 == stage) else {
            list.push((stage, now));
            return true;
        };
        // Liegt der letzte in der Zukunft, sprang die Zeit zurück
        let free = now < *last || now - *last >= gap - 1e-9;
        if free {
            *last = now;
        }
        free
    }

    /// Wie `claim` mit `GAP`; was im selben Augenblick wie der letzte Blitz beginnt, gehört zu ihm.
    pub fn join(&self, stage: i64, now: f64) -> bool {
        let with = |l: &(i64, f64)| l.0 == stage && (0.0..TOGETHER).contains(&(now - l.1));
        let near = self.0.borrow().iter().any(with);
        near || self.claim(stage, now, GAP)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kopien_zaehlen_gemeinsam_stufen_getrennt() {
        let a = Flashes::default();
        let b = a.clone();
        assert!(a.join(0, 1.0) && b.join(0, 1.03), "ein gemeinsamer Blitz");
        assert!(!b.join(0, 1.06), "er zieht das Fenster nicht mit");
        assert!(b.join(1, 1.06), "andere Stufe");
        assert!(!a.claim(0, 1.03, GAP) && !a.join(0, 1.39));
        assert!(a.join(0, 1.4));
        assert!(b.join(0, 0.5), "Zeit sprang zurück");
    }

    #[test]
    fn nie_mehr_als_drei_je_sekunde() {
        let f = Flashes::default();
        let at: Vec<f64> = (0..600)
            .map(|i| f64::from(i) / 60.0)
            .filter(|t| f.claim(0, *t, GAP))
            .collect();
        assert!(at.windows(4).all(|w| w[3] - w[0] >= 1.0 + 0.19), "{at:?}");
    }
}
