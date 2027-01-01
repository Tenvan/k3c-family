//! Das Gefolge nimmt die Treppe (NW10.2, B-1398), immer mit zwei Monarchen.

use k3c_data::Data;

use super::testutil::{DT, new_island, test_data};
use super::{Island, add_island_player, step_island};
use crate::enemies::testutil::{build_site, warrior_at};
use crate::state::{Player, PlayerCommand, Troop};
use crate::world::base::base;
use crate::world::cycle::cycle_phases;

const DOWN: &str = "stairsDown";
const UP: &str = "stairsUp";

/// Zwei Ebenen mit gebauten Treppen, zwei Monarchen oben, stehende Zeit, keine Gegner und keine fremden Leute.
fn island() -> (Data, Island) {
    let data = test_data();
    let mut isl = new_island(&data, "gefolge", &[0, 1]);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    for w in &mut isl.stages {
        w.cycle_speed = 0.0;
        w.troops.clear();
        w.enemies.clear();
        w.portals.clear();
    }
    build_site(&mut isl.stages[0], DOWN);
    build_site(&mut isl.stages[1], UP);
    (data, isl)
}

fn stairs(isl: &Island, stage: usize, kind: &str) -> f64 {
    super::errand::built_stairs(&isl.stages[stage], kind).expect("Treppe")
}

fn king(isl: &Island, index: i64) -> &Player {
    let all = isl.players();
    all.into_iter().find(|p| p.index == index).expect("Monarch")
}

/// Monarch `index` trägt das Banner; je Abstand steht ein Krieger seines Gefolges neben der Treppe nach unten.
fn retinue(isl: &mut Island, index: usize, dist: &[f64]) {
    let x = stairs(isl, 0, DOWN);
    let w = &mut isl.stages[0];
    w.players[index].banner = 1;
    let lord = w.players[index].id;
    for d in dist {
        let ti = warrior_at(w, x + d);
        w.troops[ti].group = lord;
    }
}

fn followers(isl: &Island, index: i64) -> (usize, Vec<&Troop>) {
    let stage = isl.stage_of(index).expect("Stufe");
    let id = king(isl, index).id;
    let mine = isl.stages[stage].troops.iter().filter(|t| t.group == id);
    (stage, mine.collect())
}

/// Monarch `index` nimmt mit einem neuen Druck die Treppe `kind`.
fn take_stairs(isl: &mut Island, data: &Data, index: i64, kind: &str) {
    let from = isl.stage_of(index).expect("Stufe");
    let x = stairs(isl, from, kind);
    let p = isl.stages[from].players.iter_mut().find(|p| p.index == index);
    let p = p.expect("Monarch");
    (p.x, p.vx) = (x, 0.0);
    tick(isl, data, None);
    tick(isl, data, Some(index));
    assert_ne!(isl.stage_of(index), Some(from), "Monarch {index} nimmt {kind}");
}

fn tick(isl: &mut Island, data: &Data, pays: Option<i64>) {
    let cmd = |i: i64| PlayerCommand {
        pay: pays == Some(i),
        ..PlayerCommand::default()
    };
    step_island(isl, &[cmd(0), cmd(1)], &data.difficulty, DT);
}

fn run(isl: &mut Island, data: &Data, seconds: f64) {
    (0..(seconds / DT).round() as usize).for_each(|_| tick(isl, data, None));
}

#[test]
fn das_gefolge_geht_mit_der_andere_trupp_bleibt() {
    let (data, mut isl) = island();
    retinue(&mut isl, 0, &[-2.0, 1.0, 3.0]);
    retinue(&mut isl, 1, &[-3.0, 2.0]);
    let other: Vec<i64> = followers(&isl, 1).1.iter().map(|t| t.id).collect();
    take_stairs(&mut isl, &data, 0, DOWN);
    let (stage, mine) = followers(&isl, 0);
    assert_eq!((stage, mine.len()), (1, 3), "zieht mit");
    let up = stairs(&isl, 1, UP);
    assert!(
        mine.iter().all(|t| (t.x - up).abs() < 1.0 && t.errand_from == 0),
        "an der Gegentreppe"
    );
    let p = king(&isl, 0);
    assert_eq!((p.banner != 0, p.banner_out), (true, false), "Banner behalten");
    let (stage, theirs) = followers(&isl, 1);
    assert_eq!(stage, 0);
    assert_eq!(theirs.iter().map(|t| t.id).collect::<Vec<_>>(), other, "bleibt oben");

    // Es folgt ihm dort, auch weit draußen, und kommt nicht von selbst zurück.
    let far = isl.stages[1].hub_x + 25.0;
    isl.stages[1].players[0].x = far;
    run(&mut isl, &data, 30.0);
    let (stage, mine) = followers(&isl, 0);
    assert_eq!((stage, mine.len()), (1, 3));
    assert!(mine.iter().all(|t| (t.x - far).abs() < 15.0), "folgt ihm");
}

/// B-1418: Ein Held bleibt über die Treppe Held, mit denselben Lebenspunkten; sein Platz oben bleibt besetzt.
#[test]
fn ein_held_bleibt_ueber_die_treppe_held() {
    use crate::building::special::{ROUND_TABLE, TEA_HOUSE};
    let (data, mut isl) = island();
    retinue(&mut isl, 0, &[-2.0]);
    retinue(&mut isl, 1, &[2.0]);
    for (t, hero) in isl.stages[0].troops.iter_mut().zip([ROUND_TABLE, TEA_HOUSE]) {
        t.hero = hero.into();
        (t.hp, t.max_hp) = (90.0, 150.0);
    }
    take_stairs(&mut isl, &data, 0, DOWN);
    take_stairs(&mut isl, &data, 1, DOWN);
    let below: Vec<_> = isl.stages[1]
        .troops
        .iter()
        .map(|t| (t.hero.as_str(), t.hp, t.max_hp))
        .collect();
    assert_eq!(below, [(ROUND_TABLE, 90.0, 150.0), (TEA_HOUSE, 90.0, 150.0)]);
    tick(&mut isl, &data, None);
    assert_eq!(isl.stages[0].special.heroes_elsewhere, [1, 1]);
    take_stairs(&mut isl, &data, 0, UP);
    tick(&mut isl, &data, None);
    assert_eq!(isl.stages[0].troops[0].hero, ROUND_TABLE);
    assert_eq!(isl.stages[0].special.heroes_elsewhere, [1, 0]);
}

/// B-1418: Reitet ein König mit dem Königsschwert die Treppe hinab, fehlt es oben weiter im Stein; auch wenn beide es führen.
#[test]
fn das_koenigsschwert_fehlt_oben_auch_unter_tage() {
    use crate::building::king_sword::is_out;
    let (data, mut isl) = island();
    let (phases, _) = cycle_phases(&base().expect("Basis").day_night);
    let night = phases.iter().find(|p| p.name == "night").expect("Nacht");
    for w in &mut isl.stages {
        (w.cycle_speed, w.time) = (1.0, night.start + 0.5);
    }
    tick(&mut isl, &data, None);
    let day = isl.stages[0].cycle.day;
    for p in &mut isl.stages[0].players {
        (p.king_sword, p.sword_night) = (true, day);
    }
    let away = |isl: &Island| (isl.stages[0].special.swords_elsewhere, is_out(&isl.stages[0]));
    tick(&mut isl, &data, None);
    assert_eq!(away(&isl), (0, true));
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(away(&isl), (1, true), "einer unten, einer oben");
    isl.stages[0].players[0].king_sword = false;
    tick(&mut isl, &data, None);
    assert_eq!(away(&isl), (1, true), "nur der untere führt es");
    isl.stages[1].players[0].king_sword = false;
    tick(&mut isl, &data, None);
    assert_eq!(away(&isl), (0, false));
}

#[test]
fn wer_zu_weit_weg_ist_bleibt_und_wird_frei() {
    let (data, mut isl) = island();
    let reach = isl.values().folk.stairs_units;
    retinue(&mut isl, 0, &[reach - 1.0, -reach - 5.0]);
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(followers(&isl, 0).1.len(), 1);
    let left: Vec<i64> = isl.stages[0].troops.iter().map(|t| t.group).collect();
    assert_eq!(left, [0], "der Ferne ist oben und frei");
}

#[test]
fn hin_und_zurueck_geht_niemand_verloren_und_niemand_doppelt() {
    let (data, mut isl) = island();
    retinue(&mut isl, 0, &[-2.0, 0.0, 2.0]);
    retinue(&mut isl, 1, &[-1.0, 1.0]);
    for (i, t) in isl.stages[0].troops.iter_mut().enumerate() {
        t.hp = 500.0 + i as f64; // daran sind sie nach dem Umzug noch zu erkennen
    }
    let all = |isl: &Island| {
        let mut hp: Vec<f64> = isl.stages.iter().flat_map(|w| w.troops.iter().map(|t| t.hp)).collect();
        hp.sort_by(f64::total_cmp);
        hp
    };
    let before = all(&isl);
    for lap in 0..3 {
        for index in [0, 1] {
            take_stairs(&mut isl, &data, index, DOWN);
            assert_eq!(all(&isl), before, "Runde {lap}, hinab");
        }
        for index in [1, 0] {
            take_stairs(&mut isl, &data, index, UP);
            assert_eq!(all(&isl), before, "Runde {lap}, hinauf");
        }
    }
    assert_eq!((followers(&isl, 0).1.len(), followers(&isl, 1).1.len()), (3, 2));
    for w in &isl.stages {
        let mut ids: Vec<i64> = w.troops.iter().map(|t| t.id).collect();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), w.troops.len(), "IDs eindeutig");
    }
}
