//! Tests zu `cheatmenu`: der Stand hinter den Einträgen (B-1588).

use super::cheatmenu::Now;
use crate::view::devkeys::DevAction;

/// B-1588: Hinter den Einträgen steht, was gerade gilt.
#[test]
fn eintraege_nennen_tempo_und_tageszeit() {
    let now = |phase: &str| Now {
        timescale: 4,
        phase: phase.to_string(),
    };
    let act = |action: &str| DevAction {
        action: action.to_string(),
        ..Default::default()
    };
    assert_eq!(now("day").note(&act("nextPhase")), " · jetzt Tag, dann Abend");
    assert_eq!(now("dawn").note(&act("nextPhase")), " · jetzt Morgen, dann Tag");
    assert_eq!(now("").note(&act("nextPhase")), "", "ohne Spiel");
    let speed = |factor| DevAction {
        factor,
        ..act("timescale")
    };
    assert_eq!(now("day").note(&speed(4)), " · eingestellt");
    assert_eq!(now("day").note(&speed(2)), "");
    let phase = |phase: &str| DevAction {
        phase: phase.to_string(),
        ..act("phase")
    };
    assert_eq!(now("night").note(&phase("night")), " · jetzt");
    assert_eq!(now("night").note(&phase("day")), "");
    assert_eq!(now("day").note(&act("gold")), "");
}
