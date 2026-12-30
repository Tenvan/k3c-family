//! B-1418: Der Spielstand hält Ladung, Ruf, Meister, Helden und Königsschwert; Helden unter Tage behalten ihren Platz.

use super::special::*;
use super::{king_sword, round_table};
use crate::cargo::Bay;
use crate::cargo::load::perform;
use crate::island::house_testutil::{game_island, game_world};
use crate::island::testutil::{load_into, on_stage, save_json};
use crate::island::{add_island_player, next_island};
use crate::state::special::SpecialState;
use crate::unit::jobs::make_fighter;
use crate::unit::spawn_vagrant;
use crate::world::vals;

#[test]
fn der_spielstand_haelt_die_besonderen_bauten() {
    let (data, world) = game_world("britannien");
    let mut isl = game_island(&data, &world, "bauten");
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    let state = SpecialState {
        sphinx_night: 3,
        sun: 0.4,
        drum_side: -1.0,
        drum_left: 7.5,
        drum_wait: 2.0,
        guest: true,
        guest_day: 9,
        ..SpecialState::default()
    };
    let w = &mut isl.stages[0];
    w.troops.clear();
    let hub = w.hub_x;
    for hero in [ROUND_TABLE, TEA_HOUSE, ""] {
        let ti = spawn_vagrant(w, hub, hub);
        w.troops[ti].hero = hero.into();
        make_fighter(w, ti, "warrior");
    }
    w.special = state.clone();
    w.special.omen = Some(1.0); // abgeleitet: gehört nicht in den Stand
    (w.players[1].sword_night, w.players[1].king_sword) = (13, true);
    (w.cycle.phase, w.cycle.day) = ("night".into(), 13);
    let hp: Vec<f64> = w.troops.iter().map(|t| t.max_hp).collect();
    let saved = save_json(&isl, "2026-12-30T00:00:00Z");
    let mut isl = load_into(&data, &saved, world).expect("laden");
    let w = &mut isl.stages[0];
    (w.cycle.phase, w.cycle.day) = ("night".into(), 13);
    assert_eq!(w.special, state);
    let heroes: Vec<_> = w.troops.iter().filter(|t| !t.is_wild()).collect();
    let kinds: Vec<&str> = heroes.iter().map(|t| t.hero.as_str()).collect();
    assert_eq!(kinds, [ROUND_TABLE, TEA_HOUSE, ""]);
    assert_eq!(heroes.iter().map(|t| t.max_hp).collect::<Vec<_>>(), hp);
    let held: Vec<bool> = w.players.iter().map(|p| king_sword::is_held(w, p)).collect();
    assert_eq!(held, [false, true]);
}

/// Ein Meister fährt mit: an Bord, im Spielstand und auf der neuen Insel bleibt er Held und behält seinen Platz.
#[test]
fn ein_held_faehrt_mit_und_bleibt_held() {
    let (data, world) = game_world("sengoku");
    let mut isl = game_island(&data, &world, "fahrt");
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    let w = &mut isl.stages[0];
    w.troops.clear();
    let hub = w.hub_x;
    let ti = spawn_vagrant(w, hub, hub);
    w.troops[ti].hero = TEA_HOUSE.into();
    make_fighter(w, ti, "warrior");
    let full = w.troops[ti].max_hp;
    w.troops[ti].hp = full / 4.0; // verwundet: seine vollen Lebenspunkte gehen nicht verloren
    let cfg = isl.cargo.cfg.clone().expect("Fracht");
    perform(&mut isl, 0, &cfg, Bay::Troops, hub).expect("an Bord");
    assert!(isl.stages[0].troops.is_empty());
    let saved = save_json(&isl, "2026-12-30T00:00:00Z");
    let mut isl = load_into(&data, &saved, world).expect("laden");
    on_stage(&mut isl, &data, 0, |w, _| {
        assert_eq!(w.special.heroes_elsewhere, [1, 0], "an Bord behält er seinen Platz");
    });
    let def = isl.next_def().expect("Ziel");
    let next = next_island(&data, &isl, &def).expect("neue Insel");
    let heroes: Vec<_> = next
        .stages
        .iter()
        .flat_map(|w| &w.troops)
        .filter(|t| t.hero == TEA_HOUSE)
        .collect();
    assert_eq!(
        heroes.iter().map(|t| (t.hp, t.max_hp)).collect::<Vec<_>>(),
        [(full / 4.0, full)]
    );
}

/// Ein Held der Tafelrunde geht nach unten: Oben wird sein Platz nicht frei.
#[test]
fn helden_unter_tage_behalten_ihren_platz() {
    let (data, world) = game_world("britannien");
    let mut isl = game_island(&data, &world, "unten");
    let w = &mut isl.stages[1];
    let hub = w.hub_x;
    let ti = spawn_vagrant(w, hub, hub);
    w.troops[ti].hero = ROUND_TABLE.into();
    make_fighter(w, ti, "warrior");
    on_stage(&mut isl, &data, 0, |w, _| {
        assert_eq!(w.special.heroes_elsewhere, [0, 1]);
        assert_eq!(round_table::heroes_here(w, ROUND_TABLE), 0);
        assert!(vals(w).special.contains_key(ROUND_TABLE));
    });
}
