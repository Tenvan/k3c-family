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
    let before = (w.troops[ti].x - w.hub_x).abs();
    run(&mut w, 5.0);
    assert!(w.sites[site].state != "built" && w.troops[ti].job.is_none());
    let after = (w.troops[ti].x - w.hub_x).abs();
    assert!(after < before - 5.0, "Richtung Burg: {before} -> {after}");
    let refuge = crate::unit::shelter_x(&mut w, ti);
    let safe = |w: &World| (w.troops[ti].x - refuge).abs() < 3.0;
    assert!(run_until(&mut w, 60.0, &safe) >= 0.0, "nicht am Schutzplatz");
}

/// B-1482 AC-03: Ein bezahltes Werkzeug wird während des Angriffs fertig.
#[test]
fn bezahltes_werkzeug_wird_beim_angriff_fertig() {
    let mut w = quiet_world();
    w.cycle_speed = 1e-6;
    let players = [add_player(&mut w), add_player(&mut w)];
    let shop = build_site(&mut w, "workshop");
    let x = w.sites[shop].x;
    let cost = crate::unit::hammer::belt_cost();
    (w.stock.wood, w.stock.stone) = (cost.wood, cost.stone);
    let paid = |w: &World| w.sites[shop].bow_paid_gold >= cost.gold || w.sites[shop].craft_done > 0.0;
    assert!(pay_at(&mut w, &players, x, 10.0, &paid), "Hammer nicht bezahlt");
    assert_eq!(w.sites[shop].hammers, 0);
    let foe = spawn(&mut w, "skeleton", x + 1.0);
    w.enemies[foe].stun = f64::INFINITY;
    let done = |w: &World| w.sites[shop].hammers == 1;
    assert!(run_until(&mut w, 80.0, &done) >= 0.0, "beim Angriff nicht hergestellt");
}
