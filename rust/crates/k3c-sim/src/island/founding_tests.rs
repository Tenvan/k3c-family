use super::*;
use crate::island::add_island_player;
use crate::island::testutil::{load_island, new_island, run_island, save_json, test_data};
use crate::state::{Coin, PlayerCommand};
use k3c_data::Data;

/// Eine frische Insel mit zwei Monarchen, wie der Raum sie anlegt.
fn fresh() -> (Data, Island) {
    let data = test_data();
    let mut isl = new_island(&data, "gruendung", &[0, 1]);
    begin_new(&mut isl);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    (data, isl)
}

fn pay(isl: &mut Island, pi: usize, coins: i64) {
    for _ in 0..coins {
        let w = &mut isl.stages[0];
        let v = crate::world::values_room::values(w);
        crate::economy::pay::pay_one_coin(w, &v, None, pi);
    }
}

#[test]
fn frische_insel_hat_nur_schild_haufen_und_drei_landstreicher() {
    let (data, mut isl) = fresh();
    let w = &isl.stages[0];
    assert_eq!(w.sites.len(), 1);
    assert_eq!(w.sites[0].kind, FOUNDATION);
    assert!(w.hub_site.is_none());
    assert!(!w.troops.iter().any(|t| t.serving()));
    let near = w.troops.iter().filter(|t| (t.x - w.hub_x).abs() <= 13.0);
    assert_eq!(near.count(), VAGRANTS.len());
    assert!(w.players.iter().all(|p| p.gold == 0));
    assert_eq!((w.gold_pile, w.wood_pile), (100, 90));
    assert_eq!(w.stock.wood, 0);
    // auch nach einer Weile keine weiteren Plätze und keine Gegner
    run_island(
        &mut isl,
        &data,
        &[PlayerCommand::default(), PlayerCommand::default()],
        30.0,
    );
    let w = &isl.stages[0];
    assert_eq!(w.sites.len(), 1);
    assert!(w.wave == 0);
}

#[test]
fn der_monarch_nimmt_alles_was_liegt() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let v = crate::world::values_room::values(w);
    w.players[0].x = w.hub_x + HEAP_OFFSET;
    for _ in 0..20 {
        take_from_heap(w, &v);
    }
    let got = w.players[0].gold;
    assert!(got > ALLOWANCE, "mehr als die alte Grenze");
    assert_eq!(got + w.gold_pile, 100);
}

#[test]
fn drei_muenzen_gruenden_die_burg() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    w.players[0].x = w.hub_x;
    w.players[0].gold = 5;
    let reserved = w.reserved.len();
    pay(&mut isl, 0, 2);
    assert!(isl.stages[0].unfounded);
    pay(&mut isl, 0, 1);
    let w = &isl.stages[0];
    assert!(!w.unfounded && w.hub_site.is_some());
    assert_eq!(w.sites.len(), reserved);
    assert!(w.drops.is_empty(), "keine Hämmer ohne Angabe der Welt (B-1510)");
    assert_eq!(w.players[0].gold, 2);
}

#[test]
fn handwerker_holen_holz_und_gold() {
    let (data, mut isl) = fresh();
    found(&mut isl.stages[0]);
    let w = &mut isl.stages[0];
    w.peace = true;
    for t in &mut w.troops {
        t.serve();
        t.hammer = true;
    }
    run_island(
        &mut isl,
        &data,
        &[PlayerCommand::default(), PlayerCommand::default()],
        240.0,
    );
    let w = &isl.stages[0];
    assert_eq!((w.gold_pile, w.wood_pile), (0, 0));
    assert!(w.stock.wood > 0);
    assert_eq!(w.castle_gold, 100);
    // liegt das Gold an der Burg, übersteht es Speichern und Laden
    let loaded = load_island(&data, &save_json(&isl, "2026-12-26T10:00:00Z"));
    assert_eq!(loaded.stages[0].castle_gold, 100);
}

#[test]
fn stand_behaelt_den_anfang() {
    let (data, mut isl) = fresh();
    let w = &mut isl.stages[0];
    w.players[0].x = w.hub_x;
    w.players[0].gold = 1;
    pay(&mut isl, 0, 1);
    let loaded = load_island(&data, &save_json(&isl, "2026-12-26T10:00:00Z"));
    let w = &loaded.stages[0];
    assert!(w.unfounded && w.hub_site.is_none());
    assert_eq!((w.sites.len(), w.sites[0].paid_gold), (1, 1));
    assert_eq!((w.gold_pile, w.wood_pile, w.heap_left), (100, 90, ALLOWANCE));
}

#[test]
fn ausgegebenes_gold_macht_keine_sackgasse() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let v = crate::world::values_room::values(w);
    (w.gold_pile, w.heap_left) = (0, 0); // alles ausgegeben, auch nach der Überfahrt ohne Haufen
    w.players[0].x = w.hub_x + HEAP_OFFSET;
    for _ in 0..10 {
        take_from_heap(w, &v);
    }
    assert_eq!(w.players[0].gold, 3);
}

#[test]
fn gold_eines_gegangenen_zaehlt_nicht_und_fallenlassen_vermehrt_nichts() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let v = crate::world::values_room::values(w);
    (w.gold_pile, w.heap_left) = (0, 0);
    (w.players[1].gold, w.players[1].free) = (6, true); // gegangen
    w.players[0].x = w.hub_x + HEAP_OFFSET;
    for _ in 0..10 {
        take_from_heap(w, &v);
    }
    assert_eq!(w.players[0].gold, 3);
    let x = w.players[0].x;
    w.players[0].gold = 0;
    w.coins.extend((0..3).map(|i| Coin {
        id: 9000 + i,
        x,
        ..Coin::default()
    }));
    take_from_heap(w, &v);
    assert_eq!((w.players[0].gold, w.gold_pile), (0, 0));
}

#[test]
fn jedes_lager_ist_voll_und_fuellt_sich_auch_vor_der_gruendung() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let camps: Vec<f64> = w.camps.iter().map(|c| c.x).collect();
    assert!(!camps.is_empty());
    let at = |w: &World, x: f64| w.troops.iter().filter(|t| t.is_wild() && t.anchor_x == x).count();
    assert!(camps.iter().all(|x| at(w, *x) == 2), "Lager voll");
    w.troops.retain(|t| !camps.contains(&t.anchor_x));
    let day = w.cycle.day;
    for _ in 0..20000 {
        w.time += 0.1;
        crate::world::cycle::step_cycle(w, None, 0.1);
        if w.cycle.day > day && w.cycle.phase == "day" {
            break;
        }
    }
    assert!(camps.iter().map(|x| at(w, *x)).sum::<usize>() >= 2, "Nachschub");
}

/// B-1473: die Münze fällt zu Boden, der Landstreicher holt sie und ist angeworben; außer Reichweite bleibt er.
#[test]
fn ein_landstreicher_holt_eine_muenze_am_boden() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let v = crate::world::values_room::values(w);
    let ti = w.troops.iter().position(|t| t.is_wild()).expect("Landstreicher");
    let (id, x) = (w.troops[ti].id, w.troops[ti].x);
    w.troops.retain(|t| t.id == id);
    let far = x + crate::unit::fetch::FETCH_UNITS + 5.0;
    w.coins = vec![Coin {
        id: 9000,
        x: far,
        ..Coin::default()
    }];
    assert!(!crate::unit::fetch::fetch_coin(w, &v, 0, 0.1));
    w.coins[0].x = x + 6.0;
    for _ in 0..200 {
        if w.troops[0].is_wild() {
            crate::unit::fetch::fetch_coin(w, &v, 0, 0.1);
        }
    }
    assert!(!w.troops[0].is_wild() && w.coins.is_empty());
}

/// B-1475: das Lager zählt, wen man heute geholt hat; das Morgengrauen zählt neu.
#[test]
fn das_lager_zaehlt_die_abgeholten_bis_zum_morgen() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let v = crate::world::values_room::values(w);
    let camp = w.camps[0].x;
    let ti = w.troops.iter().position(|t| t.anchor_x == camp).expect("Lager");
    crate::economy::pay::hire(w, &v, ti, None);
    assert_eq!(w.camps[0].taken, 1);
    crate::unit::arrivals::arrive_at_dawn(w, &v);
    assert_eq!(w.camps[0].taken, 0);
}

/// Review: neben einem Landstreicher fällt die Münze zu Boden statt in den Baum, der Mitspieler hebt sie nicht weg,
/// und vor der Gründung bleibt das Gold fürs Schild liegen.
#[test]
fn die_anwerbe_muenze_bleibt_fuer_den_landstreicher() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let v = crate::world::values_room::values(w);
    let ti = w.troops.iter().position(|t| t.is_wild()).expect("Landstreicher");
    let x = w.troops[ti].x;
    w.players[0].x = x;
    w.players[0].gold = 1;
    crate::economy::pay::pay_one_coin(w, &v, None, 0);
    assert_eq!(w.coins.iter().filter(|c| c.x == x).count(), 1);
    let coins = w.coins.len();
    let mut partner = w.players[0].clone();
    (partner.id, partner.index, partner.gold) = (99, 1, 0);
    w.players.push(partner);
    crate::economy::players::collect_coins(w, &v, None);
    assert_eq!(w.coins.len(), coins, "der Mitspieler lässt sie liegen");
    (w.heap_left, w.gold_pile) = (0, 0);
    w.players.iter_mut().for_each(|p| p.gold = 0);
    let dt = 0.1;
    assert!(!crate::unit::fetch::fetch_coin(w, &v, ti, dt), "sonst fehlt das Schild");
}

/// B-1510: Allein die Welten-Datei bestimmt die Start-Hämmer; die Burg legt keinen nach.
#[test]
fn start_haemmer_je_insel() {
    let mut w = crate::world::testutil::quiet_world();
    w.drops.clear();
    w.unfounded = true;
    w.start.hammers = Some(0);
    crate::island::founding::found(&mut w);
    assert!(w.drops.is_empty());
    let v = crate::world::vals(&w);
    w.troops.clear();
    crate::unit::hammer::spare_hammer(&mut w, &v);
    assert!(w.drops.is_empty(), "kein Ersatzhammer mit den nativen Regeln");
}

/// B-1510/AC-04: Ohne Start-Hammer liegt das Holz für den ersten im Vorrat; der Rest bleibt auf dem Stapel.
#[test]
fn holz_fuer_den_ersten_hammer_liegt_im_vorrat() {
    let (_, mut isl) = fresh();
    let w = &mut isl.stages[0];
    let pile = w.wood_pile;
    found(w);
    let need = crate::unit::hammer::belt_cost().wood;
    assert!(w.stock.wood >= need, "{} Holz im Vorrat", w.stock.wood);
    assert_eq!(w.wood_pile, pile - need);
}

/// B-1524, B-1525: Je Seite der Burg steht genau ein Lager, in jedem Spiel an derselben Stelle.
#[test]
fn lager_stehen_fest_je_seite() {
    let at = |isl: &crate::island::Island| {
        let w = &isl.stages[0];
        let mut xs: Vec<f64> = w.camps.iter().map(|c| c.x - w.hub_x).collect();
        xs.sort_by(f64::total_cmp);
        xs
    };
    let start = || {
        let mut data = test_data();
        let hub = serde_json::json!({ "campOffsetUnits": 135 }); // wie in den Welten-Dateien
        let overrides = data.standard_world.overrides.get_or_insert_with(Default::default);
        overrides.insert("hub".into(), hub);
        let mut isl = new_island(&data, "gruendung", &[0, 1]);
        begin_new(&mut isl);
        isl
    };
    let isl = start();
    assert_eq!(at(&isl), [-135.0, 135.0]);
    let w = &isl.stages[0];
    // gezeichnet wird je Level-Eintrag, und außerhalb der Mauern fällt kein Lager an eine Mauer
    for c in &w.camps {
        assert!(w.level.entities.iter().any(|e| e.kind == "recruitCamp" && e.x == c.x));
    }
    assert_eq!(at(&start()), at(&isl));
}

/// B-1479 AC-02: Ohne Start-Hammer führt der Weg von der Gründung bis zum ersten Hammer in der Werkstatt, gespielt
/// allein mit Eingaben.
#[test]
fn ohne_start_hammer_bis_zur_werkstatt_mit_hammer() {
    let (data, mut isl) = fresh();
    isl.stages[0].start.hammers = Some(0);
    let idle = [PlayerCommand::default(), PlayerCommand::default()];
    let mut press = idle.clone();
    press[0].pay = true;
    let hub = isl.stages[0].hub_x;
    isl.stages[0].players[0].x = hub + HEAP_OFFSET;
    run_island(&mut isl, &data, &idle, 5.0);
    let gold = isl.stages[0].players[0].gold;
    assert!(gold >= ALLOWANCE, "{gold} Gold vom Haufen");
    isl.stages[0].players[0].x = hub;
    for _ in 0..100 {
        if !isl.stages[0].unfounded {
            break;
        }
        run_island(&mut isl, &data, &press, 0.05);
    }
    run_island(&mut isl, &data, &idle, 1.0);
    let w = &mut isl.stages[0];
    assert!(!w.unfounded && w.drops.is_empty());
    let shop = w.sites.iter().position(|s| s.kind == "workshop" && s.state == "built");
    let shop = shop.expect("Werkstatt steht nach der Gründung");
    w.players[0].x = w.sites[shop].x;
    for _ in 0..200 {
        let s = &isl.stages[0].sites[shop];
        if s.craft_done > 0.0 || s.hammers > 0 {
            break;
        }
        run_island(&mut isl, &data, &press, 0.05);
    }
    run_island(&mut isl, &data, &idle, 60.0);
    let w = &isl.stages[0];
    let held = w.troops.iter().filter(|t| t.hammer).count() as i64;
    assert_eq!(w.sites[shop].hammers + held, 1, "kein Hammer hergestellt");
}
