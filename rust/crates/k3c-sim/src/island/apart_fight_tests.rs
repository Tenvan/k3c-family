//! Einer wechselt mitten in Nacht, Welle, Bosskampf, mit Banner oder an der Beute; der andere kämpft weiter.

use super::*;
use crate::enemies::testutil::{spawn, warrior_at};
use crate::island::create_island_in;
use crate::island::testutil::parse_test_world;
use crate::state::Coin;

const DAWN: usize = 3;
const NIGHT: usize = 2;
const DEEP: usize = 3;

/// Insel mit vier Ebenen, Bau in jeder, Monarch 0 oben und Monarch 1 ganz unten; beide Endbosse sind geweckt.
fn two_bosses() -> (Data, Island) {
    let data = test_data();
    let world = parse_test_world(r#","depths":[0,1,2,3]"#).expect("Welt");
    let def = world.islands[0].clone();
    let opts = def.create_options(&data.biomes);
    let mut isl = create_island_in(&data, &world, "bosse", &def.depths, 1.0, opts).expect("Insel");
    for (index, stage) in [(0, 0), (1, DEEP)] {
        add_island_player(&mut isl, stage);
        build_site(&mut isl.stages[stage], if stage == 0 { DOWN } else { UP });
        let x = lair_x(&isl.stages[stage]);
        put(&mut isl, index, x);
    }
    boss_step(&mut isl, &data);
    for stage in [0, DEEP] {
        assert!(boss(&isl.stages[stage]).is_some(), "Stufe {stage}: wach");
    }
    (data, isl)
}

fn lair_x(w: &World) -> f64 {
    w.level.entities.iter().find(|e| e.kind == "lair").expect("Bau").x
}

/// HP des Endbosses der Stufe, `None`: er schläft oder ist besiegt.
fn boss(w: &World) -> Option<f64> {
    let id = &w.lair_boss.as_ref().expect("Boss").id;
    w.enemies.iter().find(|e| e.kind == *id).map(|e| e.hp)
}

fn set_boss(w: &mut World, hp: f64) {
    let id = w.lair_boss.as_ref().expect("Boss").id.clone();
    w.enemies.iter_mut().filter(|e| e.kind == id).for_each(|e| e.hp = hp);
}

/// Ein Takt, in dem die Monarchen Gold und Krone behalten; der Boss soll hier niemanden berauben.
fn boss_step(isl: &mut Island, data: &Data) {
    for i in [0, 1] {
        let p = king_mut(isl, i);
        (p.crown, p.gold, p.last_stand_for) = (None, 1000, 1.0);
    }
    tick(isl, data, &[]);
}

/// Nacht in beiden Ebenen: Oben kommt die Welle. Der Monarch oben geht hinunter, die Welle läuft ohne ihn weiter und
/// folgt ihm nicht; der andere unten merkt davon nichts.
#[test]
fn wechsel_mitten_in_der_nachtwelle() {
    let (data, mut isl) = split("nacht", &[0, 1]);
    isl.stages.iter_mut().for_each(|w| w.enemies.clear());
    before_phase(&mut isl, NIGHT);
    let ev = run(&mut isl, &data, 0.2);
    assert_eq!((count(&ev[0], "wave"), count(&ev[1], "wave")), (1, 0));
    let queued = isl.stages[0].spawn_queue.len() + isl.stages[0].enemies.len();
    assert!(queued > 0, "die Welle steht an");
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(stages(&isl), (Some(1), Some(1)));
    assert_eq!(isl.stages[0].cycle.phase, "night");
    // Die Welle marschiert auf die verlassene Burg; ohne Mauer und Truppen fällt sie, der Monarch unten bleibt heil.
    let (mut seconds, mut near, mut fell) = (0.0, false, false);
    while !fell && seconds < 120.0 {
        tick(&mut isl, &data, &[]);
        seconds += DT;
        let w = &isl.stages[0];
        near |= w.enemies.iter().any(|e| (e.x - w.hub_x).abs() < 20.0);
        fell = count(&w.events, "castleFallen") > 0;
    }
    println!("Burg oben ohne Mauern und Truppen gefallen: {fell}, nach {seconds:.0} s Nacht");
    assert!(near && fell);
    assert!(isl.stages[1].enemies.iter().all(|e| !e.kind.contains("goblin")));
    assert!(!isl.over);
    take_stairs(&mut isl, &data, 0, UP);
    assert_eq!(isl.stage_of(0), Some(0));
}

/// Wer im Takt des Morgengrauens die Treppe nimmt, bekommt sein Morgengold genau einmal, und zwar das der alten Ebene.
#[test]
fn morgengold_beim_wechsel_genau_einmal() {
    let gold = |swap: bool| {
        let (data, mut isl) = split("morgen", &[0, 1]);
        isl.stages.iter_mut().for_each(|w| w.enemies.clear());
        before_phase(&mut isl, DAWN);
        king_mut(&mut isl, 0).gold = 5;
        king_mut(&mut isl, 1).gold = 5;
        to_stairs(&mut isl, 0, DOWN);
        to_stairs(&mut isl, 1, UP);
        let mut dawns = [0, 0];
        for _ in 0..6 {
            // Der Druck trifft genau den Takt, in dem die Phase wechselt.
            let next = isl.stages[0].time + DT;
            let night = &crate::world::base::base().expect("Daten").day_night;
            let breaks = crate::world::cycle::cycle_at(night, next).phase == "dawn";
            let press: &[i64] = if swap && breaks && dawns == [0, 0] {
                &[0, 1]
            } else {
                &[]
            };
            tick(&mut isl, &data, press);
            for (n, w) in dawns.iter_mut().zip(&isl.stages) {
                *n += count(&w.events, "dawn");
            }
        }
        assert_eq!(dawns, [1, 1]);
        let want = if swap { (Some(1), Some(0)) } else { (Some(0), Some(1)) };
        assert_eq!(stages(&isl), want);
        (king(&isl, 0).gold, king(&isl, 1).gold)
    };
    let stay = gold(false);
    assert!(stay.0 > 5 && stay.1 > stay.0, "unten gibt es mehr: {stay:?}");
    assert_eq!(gold(true), stay);
}

/// Beide Endbosse sind wach. Der Monarch der tiefsten Ebene flieht über die Treppe: Sein Boss bleibt wach und verletzt.
/// Vor dem freiwilligen oben steht noch jemand, auch der bleibt wach.
#[test]
fn flucht_aus_dem_bosskampf() {
    let (data, mut isl) = two_bosses();
    let half = boss(&isl.stages[DEEP]).expect("wach") * 0.5;
    set_boss(&mut isl.stages[DEEP], half);
    take_stairs(&mut isl, &data, 1, UP);
    assert_eq!(isl.stage_of(1), Some(DEEP - 1));
    let near = lair_x(&isl.stages[0]) + 12.0;
    for _ in 0..(30.0 / DT) as usize {
        put(&mut isl, 0, near);
        boss_step(&mut isl, &data);
    }
    let left = boss(&isl.stages[DEEP]).expect("der unterste bleibt wach");
    assert!(left <= half, "er heilt nicht: {half} -> {left}");
    assert!(boss(&isl.stages[0]).is_some());
    assert!(!isl.endboss_defeated && !isl.over);
}

/// Beide Endbosse fallen im selben Takt, jeder in seiner Ebene: ein freiwilliger Sieg und einer für die Insel.
#[test]
fn beide_endbosse_fallen_im_selben_takt() {
    let (data, mut isl) = two_bosses();
    for stage in [0, DEEP] {
        set_boss(&mut isl.stages[stage], 0.0);
    }
    boss_step(&mut isl, &data);
    let won = |stage: usize| count(&isl.stages[stage].events, "bossDefeated");
    assert_eq!((won(0), won(DEEP)), (1, 1));
    assert!(isl.endboss_defeated);
    assert_eq!(isl.defeated_bosses.len(), 1, "{:?}", isl.defeated_bosses);
    assert!(isl.endboss.is_empty(), "kein Kampf hängt nach");
}

/// Ohne die nativen Regeln steht das Banner nach der Treppe wieder am Tor, der Trupp bleibt in seiner Ebene und ist frei. Mit
/// ihnen kommt das Gefolge mit (`squad_stairs_tests`).
#[test]
fn ohne_native_regeln_bleiben_banner_und_trupp_oben() {
    let (_, mut isl) = apart("banner", &[0, 1]);
    for w in &mut isl.stages {
        w.enemies.clear();
        let mut v = (**w.vals.as_ref().expect("Wertesatz")).clone();
        v.native_rules = false;
        w.vals = Some(std::sync::Arc::new(v));
    }
    let w = &mut isl.stages[0];
    let (id, hub) = (w.players[0].id, w.hub_x);
    w.players[0].banner = 1;
    let ti = warrior_at(w, hub);
    w.troops[ti].group = id;
    let squad = w.troops[ti].id;
    let troops = isl.stages[1].troops.len();
    let x = crate::state::links::travel_points(&isl.stages[0])[0].x; // hier zählt das Stehen am Reisepunkt
    put(&mut isl, 0, x);
    isl.travel
        .insert(0, crate::island::travel::IslandTravel { x, progress: 1.0 });
    crate::island::travel::step_island_travel(&mut isl, DT);
    assert_eq!(stages(&isl).0, Some(1));
    let p = king(&isl, 0);
    assert_eq!((p.banner, p.banner_out), (0, false));
    let t = isl.stages[0]
        .troops
        .iter()
        .find(|x| x.id == squad)
        .expect("bleibt oben");
    assert_eq!(t.group, 0, "frei");
    assert_eq!(isl.stages[1].troops.len(), troops, "niemand zieht mit");
}

/// Beute auf dem Boden bleibt in ihrer Ebene, auch die eigenen herausgeschlagenen Münzen; der andere darf sie holen.
#[test]
fn beute_bleibt_in_ihrer_ebene() {
    let (data, mut isl) = apart("beute", &[0, 1]);
    isl.stages.iter_mut().for_each(|w| w.enemies.clear());
    let x = isl.stages[0].hub_x + 50.0;
    let own = king(&isl, 0).id;
    for i in 0..3 {
        let w = &mut isl.stages[0];
        let id = w.new_id();
        w.coins.push(Coin {
            id,
            x: x + f64::from(i) * 0.1,
            loot: true,
            blocked_player_id: Some(own),
            blocked_until: 1e9,
            ..Coin::default()
        });
    }
    king_mut(&mut isl, 1).gold = 4;
    take_stairs(&mut isl, &data, 0, DOWN);
    run(&mut isl, &data, 2.0);
    let left = isl.stages[0].coins.iter().filter(|c| c.loot).count();
    assert_eq!(left, 3, "sie warten oben");
    put(&mut isl, 1, x);
    run(&mut isl, &data, 1.0);
    assert_eq!(king(&isl, 1).gold, 7);
}

/// Ein Kampf in jeder Ebene zugleich: Treffer unten kosten den oben nichts und umgekehrt.
#[test]
fn treffer_wirken_nur_in_der_eigenen_ebene() {
    let (data, mut isl) = split("treffer", &[0, 1]);
    isl.stages.iter_mut().for_each(|w| w.enemies.clear());
    for i in [0, 1] {
        king_mut(&mut isl, i).gold = 10;
        king_mut(&mut isl, i).arrival_shield_for = 0.0; // der Ankunftsschutz (B-1447) ist hier vorbei
    }
    let x = isl.stages[1].hub_x + 40.0;
    put(&mut isl, 1, x);
    spawn(&mut isl.stages[1], "bat", x + 0.5);
    run(&mut isl, &data, 3.0);
    assert_eq!(king(&isl, 0).gold, 10);
    let coins = isl.stages[1].coins.len() as i64;
    assert!(king(&isl, 1).gold < 10 && coins > 0, "unten getroffen");
    assert!(isl.stages[0].coins.iter().all(|c| !c.loot));
}
