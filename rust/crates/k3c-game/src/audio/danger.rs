//! Gefahr aus Sicht der Musik (B-1338): ein laufender Angriff oder Gegner im Bild. Reine Logik mit einem Takt Gedächtnis.
//!
//! Ein Angriff beginnt mit der Welle, also schon, wenn die ersten Gegner noch in der Warteschlange der Portale stehen; er
//! endet mit dem letzten Gegner. Ein Boss zählt eigens, sobald ihn jemand sieht. Fliehende zählen nur, solange man sie sieht,
//! Wachen eines Lagers und der freiwillige Endboss samt Beschwörungen (B-1419) nur in der Nähe.

use k3c_sim::enemies::is_wave_enemy;
use k3c_sim::state::{Enemy, World};

use super::ears::ears_in;
use super::events::Ear;
use crate::view::frame::Frame;

/// Art der Gefahr, aufsteigend.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub enum Danger {
    #[default]
    None,
    /// Wache oder Fliehender im Bild
    Near,
    /// eine Welle ist unterwegs
    Attack,
}

/// Abstand zur Bildmitte in Bildbreiten: bis hier ist ein Gegner zu sehen.
const IN_VIEW: f64 = 0.5;
/// Eine Wache, die schon Gefahr war, und ein Boss, der schon zu sehen war, bleiben es bis hierhin, damit die Musik am Bildrand nicht flattert.
const LOSE_VIEW: f64 = 1.0;
/// Steht in diesem Umkreis noch eine Wache, ist niemand besiegt: Die Spieler sind nur weggeritten.
const STILL_THERE: f64 = 3.0;

/// Beobachtet die Stufen mit lokalen Spielern.
#[derive(Clone, Debug, Default)]
pub struct Watch {
    pub danger: Danger,
    /// ein Gegner des Angriffs ist im Bild
    pub sighted: bool,
    /// ein lebender Boss ist im Bild oder gerade erst daraus verschwunden
    pub boss: bool,
    /// im letzten Takt endete die Gefahr, und kein Gegner ist übrig
    pub cleared: bool,
    /// Stufe der Gefahr
    stage: i64,
    ears: Vec<Ear>,
}

/// Abstand eines Gegners zum nächsten Ausschnitt in Bildbreiten.
fn distance(e: &Enemy, ears: &[Ear]) -> f64 {
    ears.iter()
        .map(|o| (e.x - o.center).abs() / o.span.max(1.0))
        .fold(f64::INFINITY, f64::min)
}

impl Watch {
    /// `falling`: Die Simulation hat schon jemanden getötet, dessen Zauber erst noch einschlägt. Bis dahin endet weder die
    /// Gefahr noch der Auftritt des Bosses.
    pub fn look(&mut self, f: &Frame, falling: bool) {
        let before = self.danger;
        let boss_view = if self.boss { LOSE_VIEW } else { IN_VIEW };
        let (mut danger, mut stage) = (Danger::None, self.stage);
        let (mut sighted, mut left, mut boss) = (false, false, false);
        for st in &f.stages {
            let Some(w) = st.world.as_deref() else { continue };
            ears_in(f, st.index, &mut self.ears);
            let d = self.danger_in(w, before);
            if d > danger {
                (danger, stage) = (d, st.index);
            }
            sighted |= attackers(w).any(|e| distance(e, &self.ears) <= IN_VIEW);
            boss |= w
                .enemies
                .iter()
                .any(|e| e.boss && e.hp > 0.0 && distance(e, &self.ears) <= boss_view);
            left |= w
                .enemies
                .iter()
                .any(|e| !is_wave_enemy(e) && distance(e, &self.ears) <= STILL_THERE);
        }
        if falling {
            danger = danger.max(before);
            boss |= self.boss;
        }
        self.cleared = danger == Danger::None
            && match before {
                Danger::None => false,
                Danger::Near => !left && f.stage(self.stage).is_some(),
                Danger::Attack => f.stage(self.stage).is_some(),
            };
        (self.danger, self.stage, self.sighted, self.boss) = (danger, stage, sighted, boss);
    }

    fn danger_in(&self, w: &World, before: Danger) -> Danger {
        if !w.spawn_queue.is_empty() || attackers(w).next().is_some() {
            return Danger::Attack;
        }
        let guard = if before == Danger::None { IN_VIEW } else { LOSE_VIEW };
        let near = w.enemies.iter().filter(|e| e.hp > 0.0).any(|e| {
            let limit = if is_wave_enemy(e) { IN_VIEW } else { guard };
            distance(e, &self.ears) <= limit
        });
        if near { Danger::Near } else { Danger::None }
    }
}

/// Lebende Gegner der Welle, die nicht fliehen.
fn attackers(w: &World) -> impl Iterator<Item = &Enemy> {
    w.enemies
        .iter()
        .filter(|e| e.hp > 0.0 && !e.fleeing && is_wave_enemy(e))
}

#[cfg(test)]
#[path = "danger_tests.rs"]
mod danger_tests;
