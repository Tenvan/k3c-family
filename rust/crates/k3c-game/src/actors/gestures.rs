//! Was gemalte Könige und Bosse aus Ereignissen spielen: der Schwerthieb, die Gesten der Zauber und Fertigkeiten und der Blick
//! des stehenden Bosses. Gefallene Gegner stehen in `fallen.rs`.

use k3c_sim::state::{Enemy, Player};

use super::Actors;
use super::anim::Want;
use super::arm::Arm;
use super::figures::Figure;
use super::graze;
use super::painted::{lead, painted_gait};
use crate::art::arms::{TROT_FROM, only_arm};
use crate::art::spelltime::{gesture_peak, spell_time};
use crate::view::frame::Event;

/// Schwerthieb des Königs aus dem Stand (Name in `tools/paint`).
pub const STRIKE: &str = "hieb";
/// Bosse mit eigenem gemalten Blatt, die im Papierschnitt nur ein vergrößerter Gegner sind.
const OWN: [(&str, &str); 4] = [
    ("forestChieftain", "bosse/wald-haeuptling"),
    ("caveColossus", "bosse/hoehlen-koloss"),
    ("pitLord", "bosse/gruben-fuerst"),
    ("smeltTitan", "bosse/schmelz-titan"),
];
/// Gesten der Zauber und Schilde.
pub const CAST: &str = "zauber";
pub const BLOCK: &str = "schild";
/// Die Geste mit dem Namen `anim`; `None`, wenn es eine Gangart ist.
pub(super) fn gesture_name(anim: &str) -> Option<&'static str> {
    [STRIKE, CAST, BLOCK].into_iter().find(|g| *g == anim)
}
/// Der stehende Boss sieht Könige bis zu dieser Entfernung (Units), nicht aber einen, der fast in ihm steht.
const SIGHT: f64 = 18.0;
const BLIND: f64 = 0.6;
/// So lange (Sekunden) muss ein König auf der anderen Seite sein, bis der Boss sich umdreht.
const SLOW_TURN: f64 = 0.45;

/// Die Geste des Königs `id` in diesem Takt: Blatt und Einstieg in Sekunden, damit ihr Höhepunkt auf den Moment fällt, in dem
/// der Zauber die Hand verlässt. Ein Zauber geht dem Schwerthieb vor; im schnellen Ritt zeigt den der Schwungbogen (`fx`).
fn gesture_of(events: &[Event], stage: i64, (id, fast): (i64, bool)) -> Option<(&'static str, f64)> {
    let cast = events
        .iter()
        .find(|e| e.stage == stage && e.type_() == "skillCast" && is_from(e, id));
    if let Some(skill) = cast.and_then(|e| e.data.get("skill")).and_then(|s| s.as_str()) {
        let (anim, peak) = gesture_peak(skill);
        return Some((anim, (peak - spell_time(skill).loose).max(0.0)));
    }
    (!fast && struck(events, stage, id)).then(|| (STRIKE, lead("", STRIKE)))
}

/// Ob das Ereignis vom König `id` stammt.
#[allow(clippy::cast_precision_loss)]
fn is_from(e: &Event, id: i64) -> bool {
    number(e, "from").is_some_and(|f| (f - id as f64).abs() < 0.5)
}

/// Zahl `key` eines Ereignisses.
pub(super) fn number(e: &Event, key: &str) -> Option<f64> {
    e.data.get(key).and_then(serde_json::Value::as_f64)
}

/// Ob der König mit der Kennung `id` in diesem Takt zugeschlagen hat (nur sein Schlag trägt „hit“).
fn struck(events: &[Event], stage: i64, id: i64) -> bool {
    events
        .iter()
        .any(|e| e.stage == stage && e.type_() == "strike" && e.data.contains_key("hit") && is_from(e, id))
}

impl Actors {
    /// Bewegung des gemalten Königs: im Stand und im Schritt Hieb und Gesten, sonst die Gangart. Ihre Blätter haben stehende
    /// Beine: Im Schritt, also beim Anhalten und Anreiten, fällt das nicht auf; ab dem Trab und mit dem Banner hebt sich nur der
    /// Arm über der Gangart (arm.rs), auch für den Rest einer begonnenen Geste.
    pub(super) fn king_want(&self, fg: &mut Figure, p: &Player, stage: i64, events: &[Event]) -> Want {
        let gait = painted_gait(p.vx);
        let begun = gesture_of(events, stage, (p.id, p.vx.abs() >= TROT_FROM));
        if only_arm(p) {
            let begun = begun.map(|(anim, entry)| Arm {
                anim,
                start: self.now,
                entry,
            });
            fg.arm = begun.or_else(|| Arm::taken_over(fg, self.now)).or(fg.arm);
            if gesture_name(&fg.pose.anim).is_some() {
                fg.pose.dur = 0.0;
            }
        } else if let Some((anim, entry)) = begun
            && self.has_clip(&fg.look.asset, anim)
        {
            fg.arm = None;
            fg.entry = Some(entry);
            return Want {
                anim: anim.to_string(),
                gait: anim.to_string(),
                once: true,
                restart: true,
                ..Want::default()
            };
        }
        if graze::grazes(p) && self.has_clip(&fg.look.asset, graze::GRAZE) {
            return graze::graze_want();
        }
        gait
    }

    /// Eigenes gemaltes Blatt eines Bosses, wenn es da ist.
    pub(super) fn own_sheet(&self, e: &Enemy) -> Option<&'static str> {
        let own = OWN.iter().find(|(id, _)| e.boss && *id == e.kind)?.1;
        self.has_painting(own).then_some(own)
    }

    /// Blick eines stehenden gemalten Bosses: Er folgt dem nächsten lebenden König, aber erst, wenn der eine Weile auf der
    /// anderen Seite ist, sonst zappelt er.
    pub(super) fn boss_gaze(&self, fg: &mut Figure, e: &Enemy, kings: &[Player]) {
        let away = kings.iter().filter(|p| p.crown.is_none()).map(|p| p.x - e.x);
        let near = away
            .filter(|d| d.abs() <= SIGHT)
            .min_by(|a, b| a.abs().total_cmp(&b.abs()));
        let Some(d) = near.filter(|d| d.abs() > BLIND && (*d < 0.0) != fg.left) else {
            fg.turn = None;
            return;
        };
        let since = *fg.turn.get_or_insert(self.now);
        if !fg.known || self.now - since >= SLOW_TURN {
            fg.left = d < 0.0;
            fg.turn = None;
        }
    }
}

#[cfg(test)]
#[path = "gestures_tests.rs"]
pub mod gestures_tests;
