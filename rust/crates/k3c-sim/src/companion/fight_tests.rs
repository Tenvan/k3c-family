//! B-1333: Kampf, Treffer und Heilen.
use super::testutil::*;
use super::{CompanionCommand, targets};
use crate::enemies::target::TargetKind;
use crate::enemies::{spawn_enemy, target::choose_target};
use crate::state::common::apply_damage_by;
use crate::state::{Troop, World};

fn fight() -> CompanionCommand {
    CompanionCommand {
        attack: true,
        ..CompanionCommand::default()
    }
}

/// Ein Gegner `dx` neben dem Begleiter.
fn foe(w: &mut World, dx: f64) -> usize {
    let x = w.companions.list[0].x + dx;
    spawn_enemy(w, "greed", x, None)
}

#[test]
fn nah_schlaegt_er_fern_schiesst_er() {
    let (_, _, mut isl) = with_companion(2);
    let c = cfg(&isl);
    let w = &mut isl.stages[0];
    let ei = foe(w, 1.0);
    let hp = w.enemies[ei].hp;
    let events = alone(w, &fight(), 0.04);
    assert_eq!((w.enemies[ei].hp, w.projectiles.len()), (hp - c.melee.damage, 0));
    assert_eq!(named(&events, "strike")[0]["hit"], true);
    w.enemies[ei].x = w.companions.list[0].x - c.bow.range + 1.0;
    alone(w, &fight(), c.melee.cooldown + 0.04);
    let arrow = w.projectiles.first().expect("Pfeil");
    assert_eq!(
        (arrow.target_id, arrow.team.as_str(), arrow.damage),
        (w.enemies[ei].id, "player", c.bow.damage)
    );
    assert_eq!(w.companions.list[0].facing, -1);
    w.enemies[ei].x = w.companions.list[0].x + c.bow.range + 5.0;
    let events = alone(w, &fight(), c.bow.cooldown + 0.04);
    assert_eq!(
        (w.projectiles.len(), named(&events, "strike")[0]["hit"].as_bool()),
        (1, Some(false)),
        "zu weit"
    );
}

/// Der Pfeil trifft im ganzen Takt.
#[test]
fn der_pfeil_trifft() {
    let (data, _, mut isl) = with_companion(2);
    let ei = foe(&mut isl.stages[0], -7.0);
    let hp = isl.stages[0].enemies[ei].hp;
    once(&mut isl, &data, &fight());
    run(&mut isl, &data, &go(0.0), 0.5);
    assert_eq!(isl.stages[0].enemies[ei].hp, hp - cfg(&isl).bow.damage);
}

/// Ein Treffer kostet Münzen und macht benommen, er stirbt nie; danach ist er kurz kein Ziel.
#[test]
fn treffer_kostet_muenzen_und_benommenheit() {
    let (_, _, mut isl) = with_companion(2);
    let c = cfg(&isl);
    let w = &mut isl.stages[0];
    w.companions.list[0].gold = c.hit.coins + 1;
    let (id, x) = (w.companions.list[0].id, w.companions.list[0].x);
    foe(w, 1.0);
    w.events.clear();
    apply_damage_by(w, id, 999.0, "greed", None);
    assert_eq!((w.companions.list[0].gold, w.coins.len() as i64), (1, c.hit.coins));
    assert!(w.coins.iter().all(|k| k.loot && k.x < x), "weg vom Gegner");
    assert_eq!(named(&w.events, "companionDazed")[0]["lost"], c.hit.coins);
    apply_damage_by(w, id, 999.0, "greed", None);
    assert_eq!(w.companions.list[0].gold, 1, "benommen: kein zweiter Treffer");
    assert_eq!(targets(w).count(), 0);
    let busy = CompanionCommand { move_x: 1.0, ..fight() };
    let events = alone(w, &busy, c.hit.daze_seconds - 0.1);
    assert!(named(&events, "strike").is_empty() && (w.companions.list[0].x - x).abs() < 0.01);
    alone(w, &go(0.0), 0.2);
    assert_eq!(targets(w).count(), 0, "wach, aber noch geschützt");
    alone(w, &go(0.0), c.hit.safe_seconds);
    assert_eq!(targets(w).count(), 1);
    w.companions.list[0].gold = 0;
    apply_damage_by(w, id, 999.0, "greed", None);
    assert_eq!(w.companions.list.len(), 1, "ohne Münzen nur benommen");
}

/// Gegner greifen ihn an wie andere Ziele, und der Treffer kommt im Takt an.
#[test]
fn gegner_greifen_ihn_an() {
    let (data, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    (w.companions.list[0].gold, w.players[0].x) = (5, w.players[0].x + 15.0);
    let ei = foe(w, 0.5);
    let v = crate::world::vals(w);
    assert_eq!(
        choose_target(w, &v, ei, 1.0, None).map(|t| t.kind),
        Some(TargetKind::Companion)
    );
    let events = run(&mut isl, &data, &go(0.0), 1.5);
    assert_eq!(named(&events, "companionDazed").len(), 1);
}

#[test]
fn heilen_mit_abklingzeit_und_nur_bei_bedarf() {
    let (_, _, mut isl) = with_companion(2);
    assert_eq!(super::join(&mut isl, 3), Ok(1));
    let c = cfg(&isl);
    let w = &mut isl.stages[0];
    let heal = CompanionCommand {
        heal: true,
        ..CompanionCommand::default()
    };
    assert!(named(&alone(w, &heal, 0.1), "companionHeal").is_empty());
    assert_eq!(
        w.companions.list[0].heal_cooldown, 0.0,
        "niemand verletzt: keine Wartezeit"
    );
    let x = w.companions.list[0].x;
    for dx in [1.0, c.heal.radius_units + 1.0] {
        let id = w.new_id();
        w.troops.push(Troop {
            id,
            kind: "archer".into(),
            x: x + dx,
            hp: 10.0,
            max_hp: 50.0,
            ..Troop::default()
        });
    }
    (w.companions.list[1].x, w.companions.list[1].dazed_for) = (x, 5.0);
    let events = alone(w, &heal, 0.2);
    assert_eq!(named(&events, "companionHeal").len(), 1);
    assert_eq!(named(&events, "companionHeal")[0]["count"], 2);
    assert_eq!((w.troops[0].hp, w.troops[1].hp), (10.0 + c.heal.amount, 10.0));
    assert_eq!(w.companions.list[1].dazed_for, 0.0);
}
