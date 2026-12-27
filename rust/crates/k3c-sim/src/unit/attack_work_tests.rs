//! B-1482: Beim Angriff arbeiten Handwerker weiter, solange kein Feind nah ist.

use crate::enemies::testutil::*;
use crate::state::World;

/// Mauer-Bauplatz, ein Handwerker dort, zwei Spieler und ein betäubter Wellen-Gegner `away` Units vom Platz.
fn attack(away: f64) -> (World, usize, usize) {
    let mut w = quiet_world();
    w.cycle_speed = 1e-6;
    let players = [add_player(&mut w), add_player(&mut w)];
    assert_eq!(players.len(), 2);
    let site = line_site(&mut w, "wall", 1, 1);
    w.sites[site].state = "waitingWorker".into();
    let x = w.sites[site].x;
    let ti = add_peasant(&mut w, x, "");
    w.troops[ti].hammer = true;
    let foe = spawn(&mut w, "skeleton", x + away);
    w.enemies[foe].stun = f64::INFINITY;
    (w, site, ti)
}

#[test]
fn ohne_feind_in_der_naehe_wird_beim_angriff_gebaut() {
    let (mut w, site, _) = attack(200.0);
    let built = |w: &World| w.sites[site].state == "built";
    assert!(run_until(&mut w, 120.0, &built) >= 0.0);
}

#[test]
fn mit_feind_am_platz_wird_nicht_gebaut() {
    let (mut w, site, ti) = attack(1.0);
    run(&mut w, 5.0);
    assert!(w.sites[site].state != "built" && w.troops[ti].job.is_none());
}
