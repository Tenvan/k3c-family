//! Ein geweckter freiwilliger Endboss schläft wieder ein (B-1419/AC-04, 🧑 2026-12-24): nach einer Weile ohne Monarch in
//! der Nähe und beim Burgfall. Zwei Spieler in zwei Ebenen.

use super::side_lair_tests::{DEEP, alive, boss_id_of, count, island, lair_x, step, wake};
use crate::boss::endboss::at_lair;
use crate::enemies::testutil::warrior_at;
use crate::island::testutil::DT;
use crate::island::{Island, SaveTables, from_island_save_in};
use crate::state::links::values_of;
use crate::state::{Event, Hazard, ItemDrop, Projectile, World};
use k3c_data::Data;

fn lair(isl: &Island, stage: usize) -> k3c_data::bosses::BossDataLair {
    isl.stages[stage].lair_boss.as_ref().expect("Boss").lair.clone()
}

/// Weckt den Boss oben und schickt den Spieler `away` Units weg, zur Burg hin.
fn wake_and_go(isl: &mut Island, data: &Data, away: f64) -> f64 {
    wake(isl, data, 0);
    let x = lair_x(&isl.stages[0]).expect("Bau");
    let side = (isl.stages[0].hub_x - x).signum();
    isl.stages[0].players[0].x = x + side * away;
    side
}

/// Tickt `seconds` und hält den Spieler oben fest; liefert die Ereignisse der oberen Stufe.
fn run(isl: &mut Island, data: &Data, seconds: f64) -> Vec<Event> {
    let x = isl.stages[0].players[0].x;
    let mut out = Vec::new();
    for _ in 0..(seconds / DT).round() as usize {
        isl.stages[0].players[0].x = x;
        out.extend(step(isl, data).swap_remove(0));
    }
    out
}

fn sides(w: &World) -> usize {
    w.enemies.iter().filter(|e| e.side).count()
}

fn asleep(isl: &Island) -> bool {
    sides(&isl.stages[0]) == 0 && !isl.endboss.iter().any(|f| f.home == 0)
}

fn boss_index(w: &World) -> usize {
    w.enemies.iter().position(|e| e.side && e.boss).expect("wach")
}

#[test]
fn schlaeft_ein_und_wacht_mit_vollem_leben_auf() {
    let (mut isl, data) = island("", true);
    let hub = isl.stages[0].hub_x;
    let ti = warrior_at(&mut isl.stages[0], hub);
    wake_and_go(&mut isl, &data, 20.0);
    run(&mut isl, &data, 12.0);
    let boss = boss_index(&isl.stages[0]);
    isl.stages[0].enemies[boss].hp *= 0.5;
    assert!(isl.endboss[0].escort && sides(&isl.stages[0]) > 1, "Geleit und Helfer");
    let far = isl.stages[0].troops[ti].x;
    assert!((far - hub).abs() > 20.0, "der Krieger ist unterwegs");
    let (coins, pool) = (isl.stages[0].coins.len(), isl.skill_pool);
    isl.stages[0].players[0].x = hub;
    let wait = lair(&isl, 0).sleep_seconds;
    run(&mut isl, &data, wait - 1.0);
    assert!(!asleep(&isl), "noch wach");
    let marched = isl.stages[0].troops[ti].x;
    let ev = run(&mut isl, &data, 2.0);
    assert!(asleep(&isl), "schläft");
    assert_eq!(count(&ev, "bossDefeated") + count(&ev, "kill"), 0, "kein Sieg");
    assert!(isl.beaten_lairs.is_empty() && isl.skill_pool == pool && isl.stages[0].coins.len() <= coins);
    run(&mut isl, &data, 5.0);
    let now = isl.stages[0].troops[ti].x;
    assert!((now - hub).abs() < (marched - hub).abs(), "zurück auf den Posten");
    let r = isl.stages[0].island_ref_view();
    let x = lair_x(&isl.stages[0]).expect("Bau");
    isl.stages[0].players[0].x = x + 30.0 * (hub - x).signum();
    assert!(
        at_lair(&isl.stages[0], r.as_ref(), &isl.stages[0].players[0]),
        "Hinweis am Bau"
    );
    let ev = wake(&mut isl, &data, 0);
    assert_eq!(count(&ev[0], "bossSpawned"), 1);
    let w = &isl.stages[0];
    let e = &w.enemies[boss_index(w)];
    assert!(
        e.hp == e.max_hp && e.phase == 1 && !isl.endboss[0].escort,
        "wie beim ersten Mal"
    );
}

#[test]
fn am_rand_reiten_haelt_ihn_ohne_flackern_wach() {
    let (mut isl, data) = island("", true);
    let l = lair(&isl, 0);
    let side = wake_and_go(&mut isl, &data, l.trigger_units + 5.0);
    run(&mut isl, &data, 1.0);
    let x = lair_x(&isl.stages[0]).expect("Bau");
    let id = isl.endboss[0].boss_id;
    for lap in 0..8 {
        let off = if lap % 2 == 0 { 3.0 } else { -3.0 };
        isl.stages[0].players[0].x = x + side * (l.sleep_units + off);
        let ev = run(&mut isl, &data, l.sleep_seconds / 2.0);
        assert_eq!(count(&ev, "bossSpawned"), 0, "Runde {lap}");
        let f = isl.endboss.iter().find(|f| f.home == 0).expect("Kampf läuft");
        assert!(f.boss_id == id && f.escort, "Runde {lap}");
    }
}

/// Die Entscheidung nennt nur den Monarchen: Kämpfer allein halten ihn nicht wach, sie kehren auf ihre Posten zurück.
#[test]
fn kaempfer_am_boss_halten_ihn_nicht_wach() {
    let (mut isl, data) = island("", true);
    let wait = lair(&isl, 0).sleep_seconds;
    let x = lair_x(&isl.stages[0]).expect("Bau");
    let hub = isl.stages[0].hub_x;
    let ti = warrior_at(&mut isl.stages[0], x);
    wake_and_go(&mut isl, &data, 20.0);
    run(&mut isl, &data, 1.0);
    isl.stages[0].players[0].x = hub;
    for part in [wait - 1.0, 2.0] {
        let w = &mut isl.stages[0];
        (w.troops[ti].hp, w.troops[ti].max_hp) = (1e9, 1e9);
        let boss = boss_index(w);
        w.enemies[boss].hp = w.enemies[boss].max_hp;
        assert!((w.troops[ti].x - x).abs() < 15.0, "die Truppe kämpft am Bau");
        run(&mut isl, &data, part);
    }
    assert!(asleep(&isl), "kein Monarch in der Nähe");
    run(&mut isl, &data, 5.0);
    let now = isl.stages[0].troops[ti].x;
    assert!((now - hub).abs() < (x - hub).abs() - 10.0, "zurück auf den Posten");
}

/// Tickt `seconds` ohne die Hilfe `step`, die Kronen wieder aufsetzt: Die Krone des oberen Spielers liegt weit weg am Boden.
fn run_crownless(isl: &mut Island, data: &Data, x: f64, seconds: f64) {
    for _ in 0..(seconds / DT).round() as usize {
        let w = &mut isl.stages[0];
        w.players[0].x = x;
        w.players[0].crown = Some(crate::state::shared::Crown {
            owner: w.players[0].index,
            state: crate::crown::CROWN_GROUND.into(),
            x: w.hub_x,
            ..Default::default()
        });
        let boss = boss_index(w);
        w.enemies[boss].hp = w.enemies[boss].max_hp;
        crate::island::step_island(isl, &[], &data.difficulty, DT);
        if asleep(isl) {
            return;
        }
    }
}

/// Wer am Boss die Krone verliert, ist noch da: Der Boss schläft erst ein, wenn auch dieser Monarch wegreitet.
#[test]
fn monarch_ohne_krone_haelt_ihn_wach() {
    let (mut isl, data) = island("", true);
    let l = lair(&isl, 0);
    wake_and_go(&mut isl, &data, 20.0);
    run(&mut isl, &data, 1.0);
    let near = isl.stages[0].players[0].x;
    run_crownless(&mut isl, &data, near, l.sleep_seconds + 2.0);
    assert!(!asleep(&isl), "der Monarch steht noch am Bau");
    let hub = isl.stages[0].hub_x;
    run_crownless(&mut isl, &data, hub, l.sleep_seconds + 2.0);
    assert!(asleep(&isl), "jetzt ist er weg");
}

/// Der Helfer trägt eine Krone, Ausrüstung und Gold; Fläche und Geschoss des Bosses sind unterwegs.
fn load_helper(isl: &mut Island) -> (f64, i64) {
    let kind = boss_id_of(&isl.stages[0]);
    let w = &mut isl.stages[0];
    let x = w.enemies[boss_index(w)].x;
    let id = w.new_id();
    let owner = w.players[0].index;
    let ei = w.enemies.iter().position(|e| e.side && !e.boss).expect("Helfer");
    w.players[0].crown = Some(crate::state::shared::Crown {
        owner,
        state: "enemy".into(),
        carrier: w.enemies[ei].id,
        ..Default::default()
    });
    w.enemies[ei].crown = w.players[0].crown.clone();
    w.enemies[ei].carried_gold = 3;
    w.enemies[ei].carried = Some(ItemDrop {
        id,
        kind: "archer".into(),
        ..ItemDrop::default()
    });
    for (cause, warn) in [(kind.as_str(), 0.5), (kind.as_str(), 0.0), ("lavaGolem", 0.0)] {
        w.hazards.push(Hazard {
            x,
            radius: 1.0,
            seconds_left: 100.0,
            warn_in: warn,
            warn_until: w.time + 1000.0,
            cause: cause.into(),
            ..Hazard::default()
        });
    }
    let target_id = w.castle.id;
    w.projectiles.push(Projectile {
        id: 900,
        x,
        target_id,
        team: "enemy".into(),
        speed: 0.01,
        cause: kind,
        ..Projectile::default()
    });
    (w.enemies[ei].x, id)
}

fn left_behind(w: &World, at: f64, drop: i64) {
    let c = w.players[0].crown.as_ref().expect("Krone");
    assert!(c.state == "ground" && c.carrier == 0 && (c.x - at).abs() < 2.0, "{c:?}");
    assert!(
        w.drops.iter().any(|d| d.id == drop && (d.x - at).abs() < 2.0),
        "Ausrüstung"
    );
    let gold = w.coins.iter().filter(|c| (c.x - at).abs() < 4.0).count();
    assert!(gold >= 3, "{gold} Münzen");
    assert!(w.projectiles.is_empty(), "kein Geschoss des Bosses");
}

#[test]
fn beim_einschlafen_faellt_die_beute() {
    let (mut isl, data) = island("", true);
    let hub = isl.stages[0].hub_x;
    wake_and_go(&mut isl, &data, 20.0);
    run(&mut isl, &data, 11.0);
    isl.stages[0].players[0].x = hub;
    isl.endboss[0].quiet = lair(&isl, 0).sleep_seconds;
    let (at, drop) = load_helper(&mut isl);
    crate::island::step_island(&mut isl, &[], &data.difficulty, DT); // ohne `step`: der setzt die Krone wieder auf
    assert!(asleep(&isl));
    let w = &isl.stages[0];
    left_behind(w, at, drop);
    assert_eq!(w.hazards.len(), 1, "nur die Fläche des anderen Bosses: {:?}", w.hazards);
}

#[test]
fn burgfall_schickt_nur_den_freiwilligen_boss_schlafen() {
    let (mut isl, data) = island("", true);
    wake(&mut isl, &data, DEEP);
    wake_and_go(&mut isl, &data, 20.0);
    run(&mut isl, &data, 11.0);
    let (at, drop) = load_helper(&mut isl);
    for stage in [0, DEEP] {
        isl.stages[stage].castle.hp = 0.0;
    }
    crate::island::step_island(&mut isl, &[], &data.difficulty, DT);
    assert!(asleep(&isl), "oben im selben Takt");
    left_behind(&isl.stages[0], at, drop);
    assert_eq!(count(&isl.stages[0].events, "bossDefeated"), 0);
    step(&mut isl, &data);
    assert!(asleep(&isl), "und er bleibt es");
    let deep = boss_id_of(&isl.stages[DEEP]);
    assert_eq!(alive(&isl.stages[DEEP], &deep), 1, "unten bleibt er wach");
}

/// Der Kampf ganz unten läuft weiter: derselbe Boss mit demselben Leben. Prüft auch den Kampf selbst; endete nur der,
/// stünde der Gegner noch da und der nächste Besuch stellte einen zweiten daneben.
fn same_fight_below(isl: &Island, id: i64, hp: f64) {
    let fights: Vec<i64> = isl
        .endboss
        .iter()
        .filter(|f| f.home == DEEP)
        .map(|f| f.boss_id)
        .collect();
    assert_eq!(fights, [id], "ein Kampf mit demselben Boss");
    let w = &isl.stages[DEEP];
    let bosses: Vec<(i64, f64)> = w
        .enemies
        .iter()
        .filter(|e| e.kind == boss_id_of(w))
        .map(|e| (e.id, e.hp))
        .collect();
    assert_eq!(bosses, [(id, hp)]);
}

#[test]
fn der_unterste_endboss_bleibt_wach() {
    let (mut isl, data) = island("", true);
    wake(&mut isl, &data, 0);
    wake(&mut isl, &data, DEEP);
    let id = isl.endboss.iter().find(|f| f.home == DEEP).expect("Kampf").boss_id;
    let w = &mut isl.stages[DEEP];
    let boss = w.enemies.iter_mut().find(|e| e.id == id).expect("Boss");
    boss.hp *= 0.5;
    let hp = boss.hp;
    w.players[0].x = w.hub_x;
    let wait = lair(&isl, DEEP).sleep_seconds;
    run(&mut isl, &data, wait + 2.0);
    same_fight_below(&isl, id, hp);
    assert!(!asleep(&isl), "oben steht der andere Spieler am Bau");
    // Der Spieler der oberen Ebene geht hinab: Oben ist niemand mehr, der Besuch unten zählt dort nicht.
    let p = isl.stages[0].players.remove(0);
    isl.stages[DEEP].players.push(p);
    isl.stages[DEEP].players[1].x = isl.stages[DEEP].hub_x;
    for _ in 0..((wait + 1.0) / DT) as usize {
        step(&mut isl, &data);
    }
    assert!(asleep(&isl), "leere Ebene");
    same_fight_below(&isl, id, hp);
    let ev = wake(&mut isl, &data, DEEP);
    assert_eq!(count(&ev[DEEP], "bossSpawned"), 0, "der Besuch weckt keinen zweiten");
    same_fight_below(&isl, id, hp);
}

#[test]
fn speichern_und_laden_mitten_in_der_wartezeit() {
    let (mut isl, data) = island("", true);
    let hub = isl.stages[0].hub_x;
    wake_and_go(&mut isl, &data, 20.0);
    isl.stages[0].players[0].x = hub;
    run(&mut isl, &data, 10.0);
    assert!(!asleep(&isl));
    let save = isl.to_save("2026-12-24T00:00:00Z").expect("Stand");
    let defaults = values_of(&isl.world).expect("Werte");
    let t = SaveTables {
        data: &data,
        defaults: &defaults,
        standard_world: &isl.world,
    };
    let mut loaded = from_island_save_in(&t, &save, 1.0, &isl.world).expect("Laden");
    run(&mut loaded, &data, 1.0);
    assert!(asleep(&loaded), "nach dem Laden liegt er im Bau");
    let ev = wake(&mut loaded, &data, 0);
    assert_eq!(count(&ev[0], "bossSpawned"), 1);
    let w = &loaded.stages[0];
    let e = &w.enemies[boss_index(w)];
    assert_eq!(e.hp, e.max_hp);
}

#[test]
fn wer_im_takt_des_einschlafens_faellt_zaehlt_als_besiegt() {
    let (mut isl, data) = island("", true);
    let hub = isl.stages[0].hub_x;
    wake_and_go(&mut isl, &data, 20.0);
    isl.stages[0].players[0].x = hub;
    isl.endboss[0].quiet = lair(&isl, 0).sleep_seconds;
    let boss = boss_index(&isl.stages[0]);
    isl.stages[0].enemies[boss].hp = 0.0;
    let ev = step(&mut isl, &data);
    assert_eq!(count(&ev[0], "bossDefeated"), 1);
    assert_eq!(isl.beaten_lairs, [0]);
}
