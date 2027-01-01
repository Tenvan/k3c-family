//! B-1585: Münzen von unterwegs bleiben im Beutel, bis ein Monarch davor steht.

use super::coin_pickup::{KING_UNITS, PURSE_MAX, SEE_UNITS};
use super::hammer::spawn_vagrant_with;
use crate::enemies::testutil::*;
use crate::state::{Camp, Coin, World};

/// Gegründete Welt am Tag, ohne Gegner, Lager und Plätze; beide Monarchen stehen weit weg.
fn calm() -> World {
    let mut w = quiet_world();
    let players = [add_player(&mut w), add_player(&mut w)];
    for pi in players {
        w.players[pi].x = w.hub_x - 150.0;
        w.players[pi].gold = 0;
    }
    (w.sites, w.troops, w.coins, w.camps, w.nodes) = Default::default();
    (w.hub_site, w.castle_gold, w.gold_pile, w.wood_pile) = (None, 0, 0, 0);
    assert!(!w.unfounded && w.vals.as_ref().is_some_and(|v| v.native_rules));
    w
}

fn coin(w: &mut World, x: f64) -> usize {
    let id = w.new_id();
    w.coins.push(Coin {
        id,
        x,
        ..Coin::default()
    });
    w.coins.len() - 1
}

fn soldier(w: &mut World, x: f64) -> usize {
    let ti = add_peasant(w, x, "");
    w.troops[ti].kind = "warrior".into();
    ti
}

/// AC-01, AC-02: Bürger und Krieger heben ihre Münzen auf und behalten sie, bis ein Monarch vor ihnen steht: Dem werfen sie sie zu.
#[test]
fn muenzen_bleiben_im_beutel_bis_ein_monarch_davor_steht() {
    for (fighter, pi) in [(false, 0), (true, 1)] {
        let mut w = calm();
        let x = w.hub_x + 40.0;
        let ti = if fighter {
            soldier(&mut w, x)
        } else {
            add_peasant(&mut w, x, "")
        };
        for d in [2.0, 3.0, SEE_UNITS - 0.5] {
            coin(&mut w, x + d);
        }
        assert!(
            run_until(&mut w, 10.0, &|w: &World| w.troops[0].purse == 3) >= 0.0,
            "{fighter}"
        );
        run(&mut w, 5.0);
        assert_eq!(
            (w.troops[ti].purse, w.castle_gold, w.coins.len()),
            (3, 0, 0),
            "behält sie"
        );
        w.players[pi].x = w.troops[ti].x + 1.0;
        run(&mut w, 1.5);
        assert_eq!((w.troops[ti].purse, w.players[pi].gold), (0, 3), "{fighter}");
        assert!(w.coins.is_empty() && w.players[1 - pi].gold == 0);
    }
}

/// AC-01: Mehr als 20 trägt keiner.
#[test]
fn mehr_als_zwanzig_traegt_keiner() {
    let mut w = calm();
    let x = w.hub_x + 40.0;
    add_peasant(&mut w, x, "");
    w.troops[0].purse = PURSE_MAX - 1;
    for d in [1.0, 2.0, 3.0] {
        coin(&mut w, x + d);
    }
    run(&mut w, 10.0);
    assert_eq!((w.troops[0].purse, w.coins.len()), (PURSE_MAX, 2));
}

/// AC-02: Geworfen wird nur, was in den Beutel passt, und nur, wer steht und seine Krone hat, bekommt etwas; stehen beide
/// davor, bekommt es der mit dem leereren Beutel.
#[test]
fn wem_die_leute_ihr_gold_zuwerfen() {
    let mut w = calm();
    let v = w.vals.clone().expect("Werte");
    let (x, max) = (w.hub_x + 40.0, v.economy.purse.max_gold);
    add_peasant(&mut w, x, "");
    w.troops[0].purse = 5;
    let tossed = |w: &mut World| {
        super::coin_pickup::toss(w, None, 0);
        w.coins.len()
    };
    assert_eq!(tossed(&mut w), 0, "niemand da");
    (w.players[0].x, w.players[0].vx) = (x, 4.0);
    assert_eq!(tossed(&mut w), 0, "reitet vorbei");
    w.players[0].vx = 0.0;
    w.players[0].free = true;
    assert_eq!(tossed(&mut w), 0, "niemand steuert ihn");
    w.players[0].free = false;
    w.players[0].gold = max;
    assert_eq!(tossed(&mut w), 0, "Beutel voll");
    w.players[0].gold = max - 2;
    assert_eq!((tossed(&mut w), w.troops[0].purse), (2, 3));
    assert_eq!((tossed(&mut w), w.troops[0].purse), (2, 3), "was fliegt, zählt mit");
    w.players[1].x = x + 1.0;
    w.coins.clear();
    assert_eq!((tossed(&mut w), w.troops[0].purse), (3, 0));
    assert!(
        w.coins
            .iter()
            .all(|c| c.x == x + 1.0 && c.from_x == x && c.lands_at > w.time)
    );
    // beide haben genug Platz für alles: mehr Platz entscheidet, nicht die Reihenfolge
    for (golds, to) in [([0, max - 10], x), ([max - 10, 0], x + 1.0), ([0, 0], x)] {
        w.coins.clear();
        w.troops[0].purse = 5;
        (w.players[0].gold, w.players[1].gold) = (golds[0], golds[1]);
        assert_eq!(tossed(&mut w), 5);
        assert!(w.coins.iter().all(|c| c.x == to), "{golds:?}");
    }
}

/// AC-04: Kein Gold geht verloren: Treppe, Umgehauenwerden und Burgfall.
#[test]
fn gold_im_beutel_geht_nicht_verloren() {
    let mut w = calm();
    let v = w.vals.clone().expect("Werte");
    let x = w.hub_x + 40.0;
    soldier(&mut w, x);
    w.troops[0].purse = 7;
    super::warrior::lose_layer(&mut w, &v, 0);
    assert_eq!(w.troops[0].purse, 7, "umgehauen");
    let t = w.troops[0].clone();
    crate::island::errand::place(&mut w, t, x, 0);
    assert_eq!(w.troops[1].purse, 7, "an der Treppe");
    let saved = crate::state::save_economy::troops_save(&w);
    assert_eq!(saved.iter().map(|t| t.purse).sum::<i64>(), 14, "gespeichert");
    crate::world::castle_losses(&mut w);
    assert_eq!((w.troops.len(), w.coins.len()), (0, 14), "Burgfall: liegt am Boden");
}

/// AC-03: Der Monarch ist zuerst dran, und Münzen für Landstreicher bleiben liegen.
#[test]
fn muenzen_fuer_koenig_und_landstreicher_bleiben_liegen() {
    let mut w = calm();
    let v = w.vals.clone().expect("Werte");
    let x = w.hub_x + 40.0;
    add_peasant(&mut w, x, "");
    coin(&mut w, x + 2.0);
    let stays = |w: &mut World, why: &str| {
        w.troops[0].x = x;
        for _ in 0..30 {
            super::coin_pickup::collect(w, &v, None, 0, 0.1);
        }
        assert_eq!((w.coins.len(), w.troops[0].purse), (1, 0), "{why}");
    };
    w.players[1].x = x + 2.0 + KING_UNITS - 0.1;
    stays(&mut w, "König in der Nähe");
    w.players[1].x = w.hub_x - 150.0;
    w.coins[0].blocked_player_id = Some(w.players[0].id);
    w.camps.push(Camp {
        x: x + 20.0,
        ..Camp::default()
    });
    stays(&mut w, "geworfen am Lager");
    w.camps.clear();
    let ti = spawn_vagrant_with(&mut w, &v, x + 20.0, x + 20.0);
    stays(&mut w, "geworfen, Landstreicher in Reichweite");
    w.troops.remove(ti);
    w.coins[0].blocked_until = w.time + 5.0;
    stays(&mut w, "vorgemerkt");
    w.coins[0].blocked_until = 0.0;
    for _ in 0..30 {
        super::coin_pickup::collect(&mut w, &v, None, 0, 0.1);
    }
    assert!(w.coins.is_empty(), "sonst wird sie aufgehoben");
}

/// AC-03: Bei Gefahr und vor der Gründung sammelt niemand; Gebundene gehen keinen Umweg.
#[test]
fn wann_niemand_sammelt() {
    type Change = fn(&mut World);
    let cases: [(&str, Change); 5] = [
        ("Nacht", |w| w.cycle.phase = "night".into()),
        ("vor der Gründung", |w| w.unfounded = true),
        ("Turm", |w| w.troops[0].tower_id = Some(7)),
        ("Gruppe", |w| w.troops[0].group = 7),
        ("Angriff", |w| w.troops[0].attacking = true),
    ];
    for (why, change) in cases {
        let mut w = calm();
        let v = w.vals.clone().expect("Werte");
        let x = w.hub_x + 40.0;
        soldier(&mut w, x);
        coin(&mut w, x + 3.0);
        change(&mut w);
        for _ in 0..30 {
            super::coin_pickup::collect(&mut w, &v, None, 0, 0.1);
        }
        assert_eq!(w.coins.len(), 1, "{why}");
        assert!(w.troops[0].x == x, "{why}: bleibt stehen");
    }
}

/// Neben einem Gegner bleibt die Münze liegen, und niemand pendelt an der Grenze seiner Hörweite hin und her.
#[test]
fn neben_gegnern_holt_niemand_etwas() {
    for fighter in [false, true] {
        for away in [0.0, 4.0, 8.5, 9.5] {
            let mut w = calm();
            let v = w.vals.clone().expect("Werte");
            let x = w.hub_x + 40.0;
            if fighter {
                soldier(&mut w, x)
            } else {
                add_peasant(&mut w, x, "")
            };
            w.troops[0].hammer = !fighter;
            coin(&mut w, x + 5.0);
            let e = spawn(&mut w, "goblin", x + 5.0 + away);
            w.enemies[e].guard = true;
            for _ in 0..30 {
                assert!(
                    !super::coin_pickup::collect(&mut w, &v, None, 0, 0.1),
                    "{fighter} {away}"
                );
            }
            assert_eq!((w.coins.len(), w.troops[0].x), (1, x), "{fighter} {away}");
        }
    }
}
