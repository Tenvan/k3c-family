//! Der Vorbote gegen die echten Daten: leise bei `windup`, nie als Trommelfeuer.

use serde_json::json;

use crate::audio::testutil::{effect, game_frame, planner, stage_world};

const SLOT: &str = "sfx:windup";

/// Zehn Sekunden mit je einem Ausholen pro Takt: Die Zahl der Klänge folgt den Abständen aus den Daten.
fn heard(ability: &str) -> usize {
    let mut p = planner();
    let w = stage_world("day", &[10.0, 14.0]);
    let ev = json!({"type": "windup", "from": 7, "x": 10.0, "at": 10.0, "r": 3.0, "in": 0.7, "ability": ability});
    (0..300)
        .map(|_| effect(p.plan(&game_frame(&w, 1, std::slice::from_ref(&ev))), SLOT).1)
        .sum()
}

#[test]
fn kein_trommelfeuer() {
    assert_eq!(heard("aoe"), 7, "alle 1,5 s");
    assert_eq!(heard("flameTrail"), 2, "die Spur nur alle 8 s");
}

#[test]
fn ausser_hoerweite_verbraucht_er_nichts() {
    let mut p = planner();
    let w = stage_world("day", &[10.0]);
    let at = |x: f64| json!({"type": "windup", "from": 7, "x": x, "ability": "aoe"});
    assert_eq!(effect(p.plan(&game_frame(&w, 1, &[at(5000.0)])), SLOT).1, 0);
    let m = p.plan(&game_frame(&w, 1, &[at(10.0)]));
    assert_eq!(effect(m, SLOT), (1.0, 1));
}
