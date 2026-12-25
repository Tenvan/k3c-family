//! Gefahr: Welle ab der Warteschlange, Wachen nur in der Nähe, Ende nur bei besiegten Gegnern.

use k3c_sim::state::QueuedSpawn;

use super::super::ears::span_per_seat;
use super::super::testutil::{game_frame, stage_world};
use super::*;

fn foe(x: f64) -> Enemy {
    Enemy {
        x,
        hp: 5.0,
        ..Enemy::default()
    }
}

fn guard(x: f64) -> Enemy {
    Enemy { guard: true, ..foe(x) }
}

fn look(watch: &mut Watch, enemies: Vec<Enemy>, queue: usize, n: i64) -> (Danger, bool, bool) {
    let mut w = stage_world("night", &[0.0, 300.0]);
    w.enemies = enemies;
    w.spawn_queue = vec![QueuedSpawn::default(); queue];
    watch.look(&game_frame(&w, n, &[]), false);
    (watch.danger, watch.sighted, watch.cleared)
}

#[test]
fn attack_from_queue_to_last_enemy() {
    let mut w = Watch::default();
    assert_eq!(look(&mut w, vec![], 0, 1), (Danger::None, false, false));
    assert_eq!(
        look(&mut w, vec![], 3, 1),
        (Danger::Attack, false, false),
        "noch im Portal"
    );
    assert_eq!(
        look(&mut w, vec![foe(200.0)], 0, 1),
        (Danger::Attack, false, false),
        "fern"
    );
    assert_eq!(
        look(&mut w, vec![foe(3.0)], 0, 1),
        (Danger::Attack, true, false),
        "im Bild"
    );
    assert_eq!(look(&mut w, vec![], 0, 1), (Danger::None, false, true), "besiegt");
    assert_eq!(
        look(&mut w, vec![], 0, 1),
        (Danger::None, false, false),
        "nur einmal gemeldet"
    );
}

// Zwei Spieler weit auseinander: Es genügt, dass einer den Gegner sieht.
#[test]
fn either_player_can_sight_the_enemy() {
    let mut w = Watch::default();
    assert!(!look(&mut w, vec![foe(301.0)], 0, 1).1, "allein: zu weit");
    assert!(look(&mut w, vec![foe(301.0)], 0, 2).1, "der zweite sieht ihn");
}

#[test]
fn guards_and_fleeing_count_only_in_view() {
    let span = span_per_seat();
    let mut w = Watch::default();
    assert_eq!(look(&mut w, vec![guard(span)], 0, 1).0, Danger::None, "Lager außerhalb");
    assert_eq!(look(&mut w, vec![guard(0.4 * span)], 0, 1).0, Danger::Near);
    assert_eq!(
        look(&mut w, vec![guard(0.9 * span)], 0, 1).0,
        Danger::Near,
        "flattert nicht am Rand"
    );
    assert_eq!(
        look(&mut w, vec![guard(1.2 * span)], 0, 1),
        (Danger::None, false, false),
        "weggeritten, nicht besiegt"
    );
    look(&mut w, vec![guard(0.0)], 0, 1);
    assert_eq!(look(&mut w, vec![], 0, 1), (Danger::None, false, true), "Wache besiegt");
    let mut runs = foe(2.0 * span);
    runs.fleeing = true;
    assert_eq!(look(&mut w, vec![runs], 0, 1).0, Danger::None, "Fliehende in der Ferne");
}

fn boss(x: f64) -> Enemy {
    Enemy { boss: true, ..foe(x) }
}

// Der Boss zählt ab der Sicht eines Spielers, flattert nicht am Bildrand und endet mit seinem Tod.
#[test]
fn boss_counts_once_seen() {
    let span = span_per_seat();
    let mut w = Watch::default();
    let mut at = |x: f64, hp: f64, n: i64| {
        let e = Enemy { hp, ..boss(x) };
        look(&mut w, vec![e], 0, n);
        w.boss
    };
    assert!(!at(0.8 * span, 5.0, 1), "noch nicht im Bild");
    assert!(at(0.4 * span, 5.0, 1), "im Bild");
    assert!(at(0.9 * span, 5.0, 1), "am Rand");
    assert!(!at(1.1 * span, 5.0, 1), "weggeritten");
    assert!(!at(0.9 * span, 5.0, 1), "erst wieder im Bild");
    assert!(!at(300.0, 5.0, 1) && at(300.0, 5.0, 2), "der zweite Spieler sieht ihn");
    assert!(!at(300.0, 0.0, 2), "tot");
    look(&mut w, vec![foe(1.0)], 0, 1);
    assert!(!w.boss, "gewöhnlicher Gegner");
}

// B-1419: Der freiwillige Endboss und seine Helfer sind kein Angriff. Sie zählen in der Nähe, wegreiten ist kein Sieg.
#[test]
fn side_foes_count_only_nearby() {
    let span = span_per_seat();
    let side = |e: Enemy| Enemy { side: true, ..e };
    let mut w = Watch::default();
    let far = vec![side(boss(20.0 * span)), side(foe(19.0 * span))];
    assert_eq!(look(&mut w, far, 0, 1), (Danger::None, false, false), "fern");
    look(&mut w, vec![side(foe(0.2 * span))], 0, 1);
    assert_eq!(w.danger, Danger::Near, "im Bild");
    look(&mut w, vec![side(foe(0.9 * span))], 0, 1);
    assert_eq!(w.danger, Danger::Near, "am Rand");
    let away = look(&mut w, vec![side(foe(1.2 * span))], 0, 1);
    assert_eq!(away, (Danger::None, false, false), "weggeritten");
    look(&mut w, vec![side(foe(0.2 * span))], 0, 1);
    assert_eq!(look(&mut w, vec![], 0, 1), (Danger::None, false, true), "besiegt");
}

// Der Spieler verlässt die Stufe mitten im Angriff: Gefahr vorbei, aber niemand ist besiegt.
#[test]
fn leaving_the_stage_is_no_victory() {
    let mut w = Watch::default();
    look(&mut w, vec![foe(3.0)], 0, 1);
    let mut f = game_frame(&stage_world("night", &[0.0]), 1, &[]);
    f.stages[0].index = 1;
    f.seats[0].stage = 1;
    w.look(&f, false);
    assert_eq!((w.danger, w.cleared), (Danger::None, false));
}
