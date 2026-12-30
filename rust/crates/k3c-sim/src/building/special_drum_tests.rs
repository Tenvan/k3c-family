//! B-1418: Der Ruf der Trommel und was er in Ruhe lässt: Türme der Gegenseite, Gruppen im Angriff und das Horn. Immer mit
//! zwei Königen.

use super::special::DRUM_TOWER;
use super::special_tests::{at, court, run};
use crate::combat::squad::{recall_groups, send_groups};
use crate::combat::testutil::{troop, vals};
use crate::enemies::testutil::built_site;
use crate::state::World;
use crate::unit::archer::is_on_tower;

/// Hof bei Nacht mit Trommelturm.
fn yard() -> World {
    let mut w = court(&[DRUM_TOWER]);
    at(&mut w, 1, "night");
    w
}

fn drum(w: &mut World, side: f64) {
    (w.special.drum_side, w.special.drum_left) = (side, 20.0);
}

/// Ein Führer mit einem Soldaten auf der Seite; liefert seine ID.
fn group(w: &mut World, side: f64) -> i64 {
    let l = troop(w, "warrior", side * 16.0, side);
    let id = w.troops[l].id;
    (w.troops[l].leader, w.troops[l].group) = (true, id);
    let m = troop(w, "warrior", side * 15.0, side);
    w.troops[m].group = id;
    id
}

fn sortie(w: &World, id: i64) -> f64 {
    w.troop(id).expect("Führer").sortie
}

#[test]
fn nach_dem_ruf_steigen_schuetzen_auf_die_tuerme_ihrer_seite() {
    let mut w = yard();
    let hub = w.hub_x;
    for side in [-1.0, 1.0] {
        built_site(&mut w, "tower", hub + side * 16.0);
    }
    let archers = [-1.0, -1.0].map(|side| {
        let ti = troop(&mut w, "archer", side * 14.0, side);
        w.troops[ti].id
    });
    run(&mut w, 3.0);
    let sides = |w: &World| {
        archers.map(|id| {
            let t = w.troop(id).expect("Schütze");
            (is_on_tower(w, t), (t.x - hub).signum())
        })
    };
    let home = sides(&w);
    assert!(home.contains(&(true, -1.0)), "{home:?}");
    drum(&mut w, 1.0);
    run(&mut w, 15.0);
    assert!(sides(&w).contains(&(true, 1.0)), "auf dem Turm der bedrohten Seite");
    run(&mut w, 25.0);
    assert_eq!(sides(&w), home, "zurück");
}

#[test]
fn eine_gruppe_im_angriff_laeuft_weiter() {
    let mut w = yard();
    let id = group(&mut w, -1.0);
    let v = vals(&w);
    send_groups(&mut w, &v, -1.0);
    run(&mut w, 1.0);
    let member = w.troops[1].id;
    let x = |w: &World| [id, member].map(|id| w.troop(id).expect("Truppe").x);
    let before = x(&w);
    drum(&mut w, 1.0);
    run(&mut w, 2.0);
    let way = [0, 1].map(|i| before[i] - x(&w)[i]);
    let speed = v.troops["warrior"].speed;
    assert!(
        way.iter().all(|d| *d > 0.0 && *d <= 2.0 * speed + 1e-6),
        "weiter nach links, im eigenen Tempo: {way:?}"
    );
    recall_groups(&mut w, 1.0);
    assert_eq!(sortie(&w, id), -1.0, "das rechte Horn meint sie nicht");
    recall_groups(&mut w, -1.0);
    assert_eq!(sortie(&w, id), 0.0, "das linke findet sie");
}

/// Eine Gruppe, die auf den Ruf hin rechts steht und dort ausrückt, gehört bis zur Rückkehr dem rechten Horn.
#[test]
fn das_horn_findet_die_gerufene_gruppe_wieder() {
    let mut w = yard();
    let id = group(&mut w, -1.0);
    let v = vals(&w);
    drum(&mut w, 1.0);
    send_groups(&mut w, &v, 1.0);
    assert_eq!(sortie(&w, id), 1.0);
    run(&mut w, 1.0);
    w.special.drum_left = 0.0;
    send_groups(&mut w, &v, -1.0);
    assert_eq!(sortie(&w, id), 1.0, "das linke Horn dreht den Angriff nicht um");
    recall_groups(&mut w, 1.0);
    assert_eq!(sortie(&w, id), 0.0);
}
