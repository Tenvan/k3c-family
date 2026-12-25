//! Gegenfeuer (NW10.3): Schützen treten gegen Fernkämpfer kurz vor die Mauer und kehren zurück.

use std::sync::Arc;

use super::sally::sally;
use super::spot::Duty;
use super::spot_testutil::*;
use crate::enemies::testutil::{DT, spawn};
use crate::state::World;

const WALL: f64 = 20.0;

/// Hof mit den Werten `folk` und `n` Schützen je Seite, alle auf ihrem Posten.
fn guarded(n: usize) -> (World, [Vec<i64>; 2]) {
    let mut w = yard("groups", WALL);
    let mut v = (*vals(&w)).clone();
    v.folk = crate::world::values_room::default_values().folk.clone();
    w.vals = Some(Arc::new(v));
    let ids = [-1.0, 1.0].map(|side| crowd(&mut w, "archer", n, side));
    run(&mut w, 20.0);
    (w, ids)
}

/// Ein Goblin-Bogenschütze, der `d` Units vor der Mauer der Seite `side` steht.
fn bowman(w: &mut World, side: f64, d: f64) -> i64 {
    let x = w.hub_x + side * (WALL + d);
    let ei = spawn(w, "goblinArcher", x);
    let e = &mut w.enemies[ei];
    (e.speed, e.damage, e.hp, e.max_hp) = (0.0, 0.0, 1e9, 1e9);
    e.id
}

/// Wie viele der Schützen `ids` vor ihrer Mauer stehen.
fn outside(w: &World, ids: &[i64]) -> usize {
    xs(w, ids).iter().filter(|x| (**x - w.hub_x).abs() > WALL).count()
}

fn sallies(w: &World, ids: &[i64]) -> usize {
    let on = |id: &&i64| w.troop(**id).expect("Schütze").spot.key.duty == Duty::Sally;
    ids.iter().filter(on).count()
}

#[test]
fn sie_treten_vor_treffen_ihn_und_kehren_zurueck() {
    let (mut w, [left, right]) = guarded(4);
    let before = xs(&w, &right);
    let e = bowman(&mut w, 1.0, 10.7);
    run(&mut w, 8.0);
    assert_eq!(outside(&w, &right), 2, "zwei stehen draußen");
    assert_eq!(outside(&w, &left), 0, "die andere Seite bleibt");
    apart(xs(&w, &right), MIN);
    let front = xs(&w, &right).into_iter().fold(0.0, f64::max) - w.hub_x - WALL;
    assert!(front <= 2.4 + 1e-6, "höchstens 2,4 Units vor der Mauer: {front:.2}");
    let hit = hurt(&w, e);
    run(&mut w, 4.0);
    let shot = vals(&w).troops["archer"].damage;
    assert!(hurt(&w, e) - hit >= 4.0 * 3.0 * shot, "alle vier schießen mit");
    w.enemies.clear();
    run(&mut w, 10.0);
    assert_eq!(sallies(&w, &right), 0);
    assert_eq!(outside(&w, &right), 0, "wieder drinnen");
    apart(xs(&w, &right), MIN);
    let depth = |xs: &[f64]| xs.iter().copied().fold(f64::INFINITY, f64::min);
    assert!((depth(&xs(&w, &right)) - depth(&before)).abs() < 2.0, "am alten Posten");
}

#[test]
fn vor_einem_nahkaempfer_bleiben_sie_drinnen() {
    let (mut w, [_, right]) = guarded(3);
    bowman(&mut w, 1.0, 10.7);
    let x = w.hub_x + WALL;
    let goblin = dummy(&mut w, x + 7.9);
    run(&mut w, 5.0);
    assert_eq!((sallies(&w, &right), outside(&w, &right)), (0, 0));
    w.enemies
        .iter_mut()
        .filter(|e| e.id == goblin)
        .for_each(|e| e.x = x + 8.1);
    run(&mut w, 5.0);
    assert_eq!(outside(&w, &right), 2, "weit genug weg");
    w.enemies
        .iter_mut()
        .filter(|e| e.id == goblin)
        .for_each(|e| e.x = x + 7.9);
    run(&mut w, 5.0);
    assert_eq!(
        (sallies(&w, &right), outside(&w, &right)),
        (0, 0),
        "sie ziehen sich zurück"
    );
}

#[test]
fn beide_seiten_zugleich_und_wer_schon_erreichbar_ist_lockt_niemanden() {
    let (mut w, [left, right]) = guarded(2);
    bowman(&mut w, -1.0, 10.7);
    bowman(&mut w, 1.0, 10.7);
    run(&mut w, 5.0);
    assert_eq!((outside(&w, &left), outside(&w, &right)), (2, 2));
    w.enemies.clear();
    run(&mut w, 10.0);
    bowman(&mut w, 1.0, 7.0); // vom Posten aus in Reichweite
    bowman(&mut w, -1.0, 20.0); // auch von draußen zu weit
    run(&mut w, 5.0);
    assert_eq!((sallies(&w, &left), sallies(&w, &right)), (0, 0));
}

/// Der Nebel verkürzt die Reichweite: Dann lohnt sich der Schritt vor die Mauer erst bei näheren Gegnern.
#[test]
fn im_nebel_zaehlt_die_kuerzere_reichweite() {
    let (mut w, [_, right]) = guarded(2);
    let v = vals(&w);
    let goes = |w: &World| sally(w, &v, w.troop(right[0]).expect("Schütze")).is_some();
    w.weather_range_def = 0.5; // reicht vom Posten 3, von draußen 6 Units vor die Mauer
    bowman(&mut w, 1.0, 10.7);
    assert!(!goes(&w), "zu weit im Nebel");
    w.enemies.clear();
    bowman(&mut w, 1.0, 5.0);
    assert!(goes(&w));
    w.weather_range_def = 1.0;
    assert!(!goes(&w), "ohne Nebel reicht er vom Posten");
}

#[test]
fn turm_gruppe_gefolge_und_krieger_treten_nicht_vor() {
    let (mut w, [_, right]) = guarded(1);
    bowman(&mut w, 1.0, 10.7);
    let v = vals(&w);
    let free = w.troop(right[0]).expect("Schütze").clone();
    assert!(sally(&w, &v, &free).is_some());
    let mut others = [free.clone(), free.clone(), free.clone()];
    others[0].tower_id = Some(1);
    others[1].group = w.players[0].id;
    others[2].kind = "warrior".into();
    assert!(others.iter().all(|t| sally(&w, &v, t).is_none()));
}

/// Der Gegner läuft um beide Grenzen der Reichweite hin und her: Die Schützen wechseln ihren Platz dabei nicht ständig.
#[test]
fn ein_pendelndes_ziel_laesst_sie_nicht_flackern() {
    for mid in [11.0, 8.0] {
        let (mut w, [_, right]) = guarded(3);
        let e = bowman(&mut w, 1.0, mid);
        let (hub, mut changes) = (w.hub_x, 0);
        let mut last: Vec<Duty> = Vec::new();
        for n in 0..(20.0 / DT) as usize {
            let off = (n as f64 * DT * 3.0).sin() * 0.9;
            w.enemies
                .iter_mut()
                .filter(|o| o.id == e)
                .for_each(|o| o.x = hub + WALL + mid + off);
            run(&mut w, DT);
            let now: Vec<Duty> = right
                .iter()
                .map(|id| w.troop(*id).expect("Schütze").spot.key.duty)
                .collect();
            changes += usize::from(!last.is_empty() && now != last);
            last = now;
        }
        assert!(changes <= 1, "{changes} Wechsel bei {mid} Units");
    }
}
