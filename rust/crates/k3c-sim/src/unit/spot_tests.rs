//! B-1396: Kämpfer am Posten stehen nebeneinander, mit ungleichem Abstand, und kämpfen wie bisher.

use super::spot_testutil::*;
use crate::state::World;

const WALL: f64 = 244.0;

#[test]
fn dreissig_krieger_stehen_mit_ungleichem_abstand_innen_an_der_mauer() {
    for side in [-1.0, 1.0] {
        let mut w = yard("groups", 44.0);
        let ids = crowd(&mut w, "warrior", 30, side);
        run(&mut w, 15.0);
        let at = xs(&w, &ids);
        apart(at.clone(), MIN);
        let g = gaps(at.clone());
        let (lo, hi) = g.iter().fold((9.0f64, 0.0f64), |(l, h), d| (l.min(*d), h.max(*d)));
        assert!(hi - lo > 0.2, "zu gleichmäßig: {g:.2?}");
        let depth = |x: &f64| (w.hub_x + side * 44.0 - x) * side;
        assert!(at.iter().all(|x| depth(x) > 0.0), "außerhalb der Mauer: {at:.1?}");
        let front = at.iter().map(depth).fold(f64::INFINITY, f64::min);
        assert!(front < 1.5, "die Reihe beginnt {front:.1} hinter der Mauer");
        assert!(
            at.iter().map(depth).fold(0.0, f64::max) < 45.0,
            "Reihe zu lang: {at:.1?}"
        );
    }
}

#[test]
fn krieger_und_schuetzen_teilen_sich_die_reihe() {
    let mut w = yard("groups", 44.0);
    let mut ids = crowd(&mut w, "warrior", 20, 1.0);
    ids.extend(crowd(&mut w, "archer", 12, 1.0));
    ids.extend(crowd(&mut w, "eliteWarrior", 4, 1.0));
    ids.extend(crowd(&mut w, "eliteArcher", 4, 1.0));
    run(&mut w, 15.0);
    apart(xs(&w, &ids), MIN);
}

#[test]
fn wer_steht_bewegt_sich_nicht_mehr() {
    let mut w = yard("groups", 44.0);
    crowd(&mut w, "warrior", 30, 1.0);
    crowd(&mut w, "archer", 30, -1.0);
    run(&mut w, 20.0);
    let before: Vec<f64> = w.troops.iter().map(|t| t.x).collect();
    for _ in 0..300 {
        run(&mut w, 1.0 / 30.0);
        let now: Vec<f64> = w.troops.iter().map(|t| t.x).collect();
        assert_eq!(now, before);
    }
}

/// Zeit in Takten, bis der Krieger `id` weiter als `x` ist.
fn ticks_to(w: &mut World, id: i64, x: f64) -> usize {
    (0..3000)
        .find(|_| {
            run(w, 1.0 / 30.0);
            x_of(w, id) >= x
        })
        .expect("kommt nie an")
}

#[test]
fn laufende_werden_von_stehenden_nicht_aufgehalten() {
    let time = |others: usize| {
        let mut w = yard("groups", 44.0);
        crowd(&mut w, "warrior", others, 1.0);
        run(&mut w, 15.0);
        let id = crowd(&mut w, "warrior", 1, 1.0)[0];
        w.troop_mut(id).expect("Truppe").x = w.hub_x - 40.0;
        ticks_to(&mut w, id, 205.0) // so weit läuft auch der Letzte einer vollen Reihe
    };
    assert_eq!(time(0), time(30));
}

#[test]
fn niemand_rueckt_wenn_einer_kommt_oder_faellt() {
    let mut w = yard("groups", 44.0);
    let ids = crowd(&mut w, "warrior", 20, 1.0);
    run(&mut w, 15.0);
    let before = xs(&w, &ids);
    let new = crowd(&mut w, "archer", 3, 1.0);
    run(&mut w, 15.0);
    assert_eq!(xs(&w, &ids), before, "ein Neuer verschiebt die Reihe");
    let gone = ids[4];
    let hole = x_of(&w, gone);
    w.troops.retain(|t| t.id != gone);
    let rest: Vec<i64> = ids.iter().copied().filter(|i| *i != gone).chain(new).collect();
    let stood = xs(&w, &rest);
    run(&mut w, 5.0);
    assert_eq!(xs(&w, &rest), stood, "die Reihe rückt nach");
    let next = crowd(&mut w, "warrior", 1, 1.0)[0];
    run(&mut w, 15.0);
    let x = x_of(&w, next);
    assert!(
        (x - hole).abs() < 1.0,
        "die Lücke bei {hole:.1} bleibt offen, der Neue steht bei {x:.1}"
    );
    apart(xs(&w, &rest).into_iter().chain([x]).collect(), MIN);
}

/// Setzt die rechte Mauer auf den Abstand `d` vom Hub.
fn move_wall(w: &mut World, d: f64) {
    let hub = w.hub_x;
    let s = w.sites.iter_mut().find(|s| s.kind == "wall" && s.x > hub);
    s.expect("rechte Mauer").x = hub + d;
}

#[test]
fn wechselt_die_mauer_zieht_die_reihe_geschlossen_um() {
    let mut w = yard("groups", 60.0);
    let ids = crowd(&mut w, "warrior", 20, 1.0);
    run(&mut w, 25.0);
    let order = |w: &World| {
        let mut o = ids.clone();
        o.sort_by(|a, b| x_of(w, *a).total_cmp(&x_of(w, *b)));
        o
    };
    let first = order(&w);
    for d in [40.0, 60.0] {
        move_wall(&mut w, d);
        for _ in 0..300 {
            run(&mut w, 1.0 / 30.0);
            assert_eq!(order(&w), first, "beim Umzug tauschen zwei den Platz");
        }
        run(&mut w, 5.0);
        let at = xs(&w, &ids);
        apart(at.clone(), MIN);
        assert!(at.iter().all(|x| *x < w.hub_x + d), "vor der Mauer bei {d}: {at:.1?}");
        assert!(
            at.iter().any(|x| *x > w.hub_x + d - 2.0),
            "niemand an der Mauer: {at:.1?}"
        );
    }
}

/// Schaden am Gegner bei Mauer + `off` in `seconds` durch `n` Kämpfer, die schon stehen.
fn damage(kind: &str, n: usize, off: f64, old: bool, seconds: f64) -> f64 {
    let mut w = yard("groups", 44.0);
    if old {
        legacy(&mut w);
    }
    crowd(&mut w, kind, n, 1.0);
    run(&mut w, 25.0);
    let e = dummy(&mut w, WALL + off);
    run(&mut w, seconds);
    hurt(&w, e)
}

#[test]
fn eine_breite_reihe_schlaegt_so_stark_zu_wie_bisher() {
    let new = damage("warrior", 30, 1.5, false, 10.0);
    assert!(new > 0.0);
    assert_eq!(new, damage("warrior", 30, 1.5, true, 10.0));
    assert_eq!(
        damage("warrior", 30, 1.8, false, 10.0),
        0.0,
        "die Reichweite bleibt gleich"
    );
}

#[test]
fn der_letzte_schuetze_reicht_so_weit_wie_der_erste() {
    // Pfeile der Hinteren fliegen länger: Gezählt wird, wenn alle ersten Pfeile angekommen sind
    let shots = |off: f64, old: bool| {
        let mut w = yard("groups", 44.0);
        if old {
            legacy(&mut w);
        }
        crowd(&mut w, "archer", 30, 1.0);
        run(&mut w, 25.0);
        dummy(&mut w, WALL + off);
        let mut n = 0;
        for _ in 0..90 {
            run(&mut w, 1.0 / 30.0);
            n += w
                .events
                .iter()
                .filter(|e| e.get("type").is_some_and(|t| t == "arrow"))
                .count();
        }
        n
    };
    assert!(shots(7.9, false) >= 30);
    assert_eq!(shots(7.9, false), shots(7.9, true));
    assert_eq!(shots(8.1, false), 0, "die Reichweite bleibt gleich");
}

#[test]
fn ein_gegner_im_hof_trifft_auf_die_naechsten() {
    let mut w = yard("groups", 44.0);
    let ids = crowd(&mut w, "warrior", 20, 1.0);
    run(&mut w, 20.0);
    let back = xs(&w, &ids).into_iter().fold(f64::INFINITY, f64::min);
    let e = dummy(&mut w, back - 1.0);
    run(&mut w, 5.0);
    assert!(hurt(&w, e) > 0.0, "der Hinterste schlägt nur an der Mauer zu");
}

#[test]
fn zweihundert_leute_finden_zwischen_den_mauern_platz() {
    let mut w = yard("groups", 44.0);
    for side in [-1.0, 1.0] {
        crowd(&mut w, "warrior", 60, side);
        crowd(&mut w, "archer", 40, side);
    }
    run(&mut w, 40.0);
    let at: Vec<f64> = w.troops.iter().map(|t| t.x).collect();
    assert!(at.iter().all(|x| (x - w.hub_x).abs() < 44.0), "außerhalb: {at:.1?}");
    apart(at, MIN / 4.0);
}

#[test]
fn gleicher_seed_gleiche_aufstellung() {
    let line = |seed: &str| {
        let mut w = yard("groups", 44.0);
        w.level.seed = seed.into();
        let rng = w.rng.clone();
        crowd(&mut w, "warrior", 30, 1.0);
        run(&mut w, 15.0);
        assert_eq!(w.rng, rng, "die Streuung verbraucht Würfe des Spiels");
        w.troops.iter().map(|t| t.x).collect::<Vec<f64>>()
    };
    assert_eq!(line("eins"), line("eins"));
    assert_ne!(line("eins"), line("zwei"));
}

#[test]
fn ohne_native_regeln_stehen_alle_am_alten_posten() {
    let mut w = yard("groups", 44.0);
    legacy(&mut w);
    crowd(&mut w, "warrior", 5, 1.0);
    crowd(&mut w, "archer", 5, 1.0);
    run(&mut w, 20.0);
    let at: Vec<f64> = w.troops.iter().map(|t| t.x).collect();
    assert_eq!(at[..5], [WALL - 0.5; 5]);
    assert_eq!(at[5..], [WALL - 2.0; 5]);
}

#[test]
fn ohne_mauer_stehen_sie_nebeneinander_bei_zehn() {
    let mut w = yard("groups", 44.0);
    w.sites.clear();
    let mut ids = crowd(&mut w, "warrior", 8, 1.0);
    ids.extend(crowd(&mut w, "archer", 8, 1.0));
    run(&mut w, 10.0);
    let at = xs(&w, &ids);
    apart(at.clone(), MIN);
    assert!(
        at.iter().all(|x| *x <= w.hub_x + 10.0),
        "vor dem alten Posten: {at:.1?}"
    );
}
