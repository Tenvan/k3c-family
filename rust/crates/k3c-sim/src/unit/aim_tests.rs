//! Zielwahl (NW10.3): Kronendieb, Träger, Nächster; keine Besiegten und Unverwundbaren; verteilte Pfeile.

use super::aim::{shoot, strike};
use super::spot_testutil::*;
use crate::state::{Crown, ItemDrop, Projectile, World};

/// Vier Gegner vor `x`, der nächste zuerst: gewöhnlich, mit Gold, mit Ausrüstung, mit Krone.
fn thieves(w: &mut World, x: f64) -> [i64; 4] {
    let ids = [1.0, 2.0, 2.5, 3.0].map(|d| dummy(w, x + d));
    let n = w.enemies.len();
    w.enemies[n - 3].carried_gold = 1;
    w.enemies[n - 2].carried = Some(ItemDrop::default());
    w.enemies[n - 1].crown = Some(Crown::default());
    ids
}

fn kill(w: &mut World, id: i64) {
    let e = w.enemies.iter_mut().find(|e| e.id == id).expect("Gegner");
    e.hp = 0.0;
}

#[test]
fn erst_die_krone_dann_die_beute_dann_der_naechste() {
    let mut w = yard("groups", 20.0);
    let v = vals(&w);
    let x = w.hub_x + 30.0;
    let [plain, gold, gear, crown] = thieves(&mut w, x);
    for want in [crown, gold, gear, plain] {
        assert_eq!(strike(&w, &v, [x; 2], 5.0), Some(want));
        assert_eq!(shoot(&w, &v, [x; 2], 5.0), Some(want));
        kill(&mut w, want);
    }
    assert_eq!(strike(&w, &v, [x; 2], 5.0), None, "Besiegte wählt niemand");
    assert_eq!(shoot(&w, &v, [x; 2], 5.0), None);
}

#[test]
fn der_rang_gilt_nur_in_reichweite_und_gleichstand_geht_an_die_kleinere_id() {
    let mut w = yard("groups", 20.0);
    let v = vals(&w);
    let x = w.hub_x + 30.0;
    let ids = thieves(&mut w, x);
    assert_eq!(strike(&w, &v, [x; 2], 1.5), Some(ids[0]), "die Krone ist zu weit weg");
    // Von der Front der Reihe aus reicht er weiter als von sich aus.
    assert_eq!(strike(&w, &v, [x - 20.0, x], 5.0), Some(ids[3]));
    w.enemies.clear();
    let (a, b) = (dummy(&mut w, x + 2.0), dummy(&mut w, x - 2.0));
    w.enemies.reverse();
    assert_eq!(strike(&w, &v, [x; 2], 5.0), Some(a.min(b)));
}

#[test]
fn unverwundbare_waehlt_niemand() {
    let mut w = yard("groups", 20.0);
    let v = vals(&w);
    let x = w.hub_x + 30.0;
    let ei = crate::enemies::testutil::spawn(&mut w, "mineGhost", x + 1.0);
    let ghost = w.enemies[ei].id;
    w.enemies[ei].spawned = w.time;
    assert_eq!(shoot(&w, &v, [x; 2], 5.0), Some(ghost), "noch verwundbar");
    w.time += v.enemies["mineGhost"].phases.every_seconds + 0.5;
    assert_eq!(shoot(&w, &v, [x; 2], 5.0), None);
    assert_eq!(strike(&w, &v, [x; 2], 5.0), None);
    let other = dummy(&mut w, x + 4.0);
    assert_eq!(shoot(&w, &v, [x; 2], 5.0), Some(other));
    assert_eq!(strike(&w, &v, [x; 2], 5.0), Some(other));
}

#[test]
fn wer_schon_genug_pfeile_bekommt_wird_ausgelassen() {
    let mut w = yard("groups", 20.0);
    let v = vals(&w);
    let x = w.hub_x + 30.0;
    let (near, far) = (dummy(&mut w, x + 1.0), dummy(&mut w, x + 3.0));
    w.enemies.iter_mut().for_each(|e| e.hp = 20.0);
    let arrow = |w: &mut World, target_id: i64, damage: f64, team: &str| {
        w.projectiles.push(Projectile {
            target_id,
            damage,
            team: team.into(),
            ..Projectile::default()
        });
    };
    arrow(&mut w, near, 15.0, "player");
    arrow(&mut w, near, 15.0, "enemy");
    assert_eq!(shoot(&w, &v, [x; 2], 5.0), Some(near), "ein Pfeil reicht nicht");
    arrow(&mut w, near, 15.0, "player");
    assert_eq!(shoot(&w, &v, [x; 2], 5.0), Some(far));
    assert_eq!(strike(&w, &v, [x; 2], 5.0), Some(near), "Krieger zählen keine Pfeile");
    arrow(&mut w, far, 20.0, "player");
    assert_eq!(shoot(&w, &v, [x; 2], 5.0), Some(near), "sonst der Nächste");
}

/// Zwei Schützen, zwei Gegner mit je einem Pfeil Restleben: Im selben Takt bekommt jeder seinen.
#[test]
fn zwei_schuetzen_nehmen_zwei_ziele() {
    let mut w = yard("groups", 20.0);
    crowd(&mut w, "archer", 2, 1.0);
    run(&mut w, 15.0);
    let x = w.hub_x + 23.0;
    let ids = [dummy(&mut w, x), dummy(&mut w, x + 1.0)];
    for e in &mut w.enemies {
        (e.hp, e.max_hp) = (10.0, 10.0);
    }
    run(&mut w, crate::enemies::testutil::DT);
    let mut at: Vec<i64> = w.projectiles.iter().map(|p| p.target_id).collect();
    at.sort_unstable();
    assert_eq!(at, ids);
    run(&mut w, 2.0);
    assert!(w.enemies.is_empty(), "beide sind besiegt");
}

/// Im Spiel: Krieger und Schütze lassen den näheren Gegner stehen und treffen den Kronendieb.
#[test]
fn krieger_und_schuetze_treffen_den_kronendieb() {
    let mut w = yard("groups", 20.0);
    crowd(&mut w, "archer", 1, 1.0);
    crowd(&mut w, "warrior", 1, 1.0);
    run(&mut w, 15.0);
    let wall = w.hub_x + 20.0;
    let (near, thief) = (dummy(&mut w, wall + 0.8), dummy(&mut w, wall + 1.4));
    let own = w.players[0].index;
    w.enemies[1].crown = Some(Crown {
        owner: own,
        ..Crown::default()
    });
    run(&mut w, 3.0);
    assert_eq!(hurt(&w, near), 0.0);
    let (a, k) = (vals(&w).troops["archer"].damage, vals(&w).troops["warrior"].damage);
    assert!(hurt(&w, thief) > a + k, "beide treffen: {}", hurt(&w, thief));
}
