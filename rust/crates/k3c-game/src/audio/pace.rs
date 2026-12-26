//! B-1477: Die ruhige Musik (Tageszeit, Tiefe) läuft nicht durchgehend, sondern nach einem Wechsel eine Weile und dann
//! erst nach einer zufällig langen Pause wieder. Gefahr, Kampf und Menü bleiben unberührt.

use super::music::{MusicState, TPS};

/// Die Häufigkeit aus dem Menü.
pub use crate::view::settings::{ALWAYS, RARELY, SOMETIMES};

/// Spieldauer eines Auftritts in Sekunden.
const PLAY: u64 = 50;
/// Kürzeste Pause und zufälliger Zuschlag in Sekunden, je für „manchmal“ und „selten“.
const GAPS: [(u64, u64); 2] = [(150, 120), (420, 240)];

#[derive(Clone, Copy, Debug, Default)]
pub struct Pace {
    state: MusicState,
    ticks: u64,
    rounds: u64,
}

impl Pace {
    /// Ein Takt im Zustand `state`: Ist die Musik jetzt zu hören? Ein Wechsel beginnt immer mit einem Auftritt.
    pub fn audible(&mut self, state: MusicState, pace: u8) -> bool {
        if state != self.state {
            (self.state, self.ticks) = (state, 0);
        } else {
            self.ticks += 1;
        }
        if pace == ALWAYS || !state.calm() {
            return true;
        }
        let tps = u64::try_from(TPS).unwrap_or(30);
        let (least, extra) = GAPS[usize::from(pace == RARELY)];
        let gap = least + self.rounds.wrapping_mul(2_654_435_761) % extra;
        if self.ticks >= (PLAY + gap) * tps {
            self.ticks = 0;
            self.rounds += 1;
        }
        self.ticks < PLAY * tps
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn heard(pace: u8, seconds: u64) -> u64 {
        let mut p = Pace::default();
        let tps = u64::try_from(TPS).unwrap_or(30);
        let on = (0..seconds * tps).filter(|_| p.audible(MusicState::Day, pace)).count();
        u64::try_from(on).unwrap_or(0) / tps
    }

    #[test]
    fn die_ruhige_musik_kommt_nur_ab_und_zu() {
        assert_eq!(heard(ALWAYS, 1800), 1800);
        let (sometimes, rarely) = (heard(SOMETIMES, 1800), heard(RARELY, 1800));
        assert!(sometimes < 600 && rarely < sometimes, "{sometimes} {rarely}");
    }

    #[test]
    fn ein_wechsel_bringt_sofort_musik_und_kampf_bleibt() {
        let mut p = Pace::default();
        for _ in 0..10_000 {
            p.audible(MusicState::Day, RARELY);
        }
        assert!(!p.audible(MusicState::Day, RARELY));
        assert!(p.audible(MusicState::Night, RARELY));
        assert!((0..10_000).all(|_| p.audible(MusicState::Battle, RARELY)));
    }
}
