//! B-1253: Gefahr für Handwerker.

use crate::enemies::testutil::*;

/// B-1253: Nach Sonnenaufgang arbeitet der Handwerker, obwohl ein Wellen-Gegner fern noch lebt; nachts und bei
/// Feindkontakt gilt Gefahr (mit 2 Spielern).
#[test]
fn handwerker_arbeiten_ab_sonnenaufgang() {
    use crate::state::common::{danger_for, is_dangerous};
    let mut w = quiet_world();
    let _players = [add_player(&mut w), add_player(&mut w)];
    let x = w.hub_x;
    let worker = add_peasant(&mut w, x, "");
    w.troops[worker].hammer = true;
    let enemy = spawn(&mut w, "wolf", x + 60.0);
    w.cycle.phase = "day".into();
    assert!(is_dangerous(&w) && !danger_for(&w, worker), "ferner Gegner am Tag");
    w.enemies[enemy].x = w.troops[worker].x + 1.0;
    assert!(danger_for(&w, worker), "Feindkontakt");
    w.enemies.clear();
    w.cycle.phase = "night".into();
    assert!(danger_for(&w, worker), "Nacht");
}

/// B-1253: Ohne native Regeln (Vergleichsläufe mit Go) gilt auch für Handwerker die alte Gefahr.
#[test]
fn ohne_native_regeln_wie_go() {
    use crate::state::common::danger_for;
    let mut w = quiet_world();
    let _players = [add_player(&mut w), add_player(&mut w)];
    let x = w.hub_x;
    let worker = add_peasant(&mut w, x, "");
    w.troops[worker].hammer = true;
    spawn(&mut w, "wolf", x + 60.0);
    w.cycle.phase = "day".into();
    let mut vals = (*crate::world::vals(&w)).clone();
    vals.native_rules = false;
    w.vals = Some(std::sync::Arc::new(vals));
    assert!(danger_for(&w, worker), "ferner Gegner am Tag wie in Go");
}

/// B-1253: Ein Ziel bei oder hinter einem Gegner wählt der Handwerker nicht, sonst pendelt er am Rand der Hörweite.
#[test]
fn kein_ziel_hinter_einem_gegner() {
    use crate::state::common::way_blocked;
    let mut w = quiet_world();
    let _players = [add_player(&mut w), add_player(&mut w)];
    let x = w.hub_x;
    let worker = add_peasant(&mut w, x, "");
    w.troops[worker].hammer = true;
    w.cycle.phase = "day".into();
    let enemy = spawn(&mut w, "wolf", x + 30.0);
    w.enemies[enemy].x = x + 30.0;
    let at = w.troops[worker].x;
    assert!(way_blocked(&w, worker, at + 25.0), "Ziel in Hörweite des Gegners");
    assert!(way_blocked(&w, worker, at + 60.0), "Ziel hinter dem Gegner");
    assert!(!way_blocked(&w, worker, at - 40.0), "andere Seite");
}
