//! Bürger holen das nächste Werkzeug oder die nächste Waffe, nur ohne Gegner in der Nähe (Go: `unit_fetch_test.go`,
//! B-929, docs/rules/kampf.md § 4). `weapon_to_fetch` rechnet mit `fighters`, `troop_limit` und `weapons_in_flight`
//! (Kasernen, RU18); bis dahin laufen beide Tests nicht.

use super::fetch::{FETCH_UNITS, fetch_coin};
use super::hammer::spawn_vagrant_with;
use super::walk_to;
use super::warrior::weapon_to_fetch;
use crate::enemies::testutil::*;
use crate::state::{Coin, ItemDrop, World};

/// Go: `fetchFixture`: Welt ohne Gegner mit Bogner (1 Bogen im Regal) und einem Bauern am Bogner (Go: `portalIsland`,
/// eine Insel mit 2 Spielern; hier die Stufe ohne Portale).
fn fetch_fixture() -> (World, usize, usize) {
    let mut w = bare_world();
    let hub = w.hub_x;
    let shop = built_site(&mut w, "bowyer", hub + 60.0);
    w.sites[shop].bows = 1;
    w.sites[shop].swords = 0;
    let x = w.sites[shop].x;
    let p = add_peasant(&mut w, x, "");
    (w, p, shop)
}

#[test]
fn buerger_holen_das_naechste_boden_vor_regal_bei_gleichstand() {
    let (mut w, p, shop) = fetch_fixture();
    let v = w.vals.clone().expect("Wertesatz");
    let sx = w.sites[shop].x;
    w.troops[p].x = sx - 10.0;
    let j = weapon_to_fetch(&w, &v, p).expect("nur das Regal");
    assert!(
        j.r#type == "fetchBow" && j.site_id == w.sites[shop].id,
        "nur das Regal: {j:?}"
    );
    let id = w.new_id();
    w.drops.push(ItemDrop {
        id,
        kind: "archer".into(),
        x: sx + 30.0,
        work_site: 0,
    });
    assert_eq!(
        weapon_to_fetch(&w, &v, p).expect("Regal").r#type,
        "fetchBow",
        "das Regal ist näher als der Boden"
    );
    w.drops[0].x = w.troops[p].x + 5.0;
    assert_eq!(
        weapon_to_fetch(&w, &v, p).expect("Boden").r#type,
        "pickup",
        "der Boden ist näher"
    );
    w.drops[0].x = sx; // gleiche Distanz
    assert_eq!(
        weapon_to_fetch(&w, &v, p).expect("Boden").r#type,
        "pickup",
        "Boden vor Regal bei Gleichstand"
    );
}

#[test]
fn buerger_warten_mit_gegner_in_der_naehe() {
    let (mut w, p, shop) = fetch_fixture();
    let v = w.vals.clone().expect("Wertesatz");
    let near = v.troops["peasant"].fetch_enemy_distance;
    assert_eq!(near, 8.0, "Distanz aus den Daten");
    let px = w.troops[p].x;
    let e = spawn(&mut w, "goblin", px + near - 0.5);
    assert!(
        weapon_to_fetch(&w, &v, p).is_none(),
        "Gegner innerhalb {near} Units, Bürger holt trotzdem"
    );
    w.enemies[e].x = px + near + 3.0; // außerhalb am Bürger, aber am Regal: das Ziel zählt auch
    w.sites[shop].x = w.enemies[e].x + 1.0;
    assert!(weapon_to_fetch(&w, &v, p).is_none(), "Gegner am Ziel");
    w.enemies[e].x = px + near + 40.0;
    assert!(
        weapon_to_fetch(&w, &v, p).is_some(),
        "kein Gegner in der Nähe: der Bürger soll holen"
    );
    // Auch nachts ohne Gegner in der Nähe wird geholt (ersetzt die globale Gefahr).
    w.cycle.phase = "night".into();
    assert!(
        weapon_to_fetch(&w, &v, p).is_some(),
        "nachts ohne Gegner in der Nähe wartet der Bürger"
    );
}

/// B-1509 AC-01/02: Nach einer wirklich durchlaufenen Nacht holen freie Bürger Bogen und Schwert.
#[test]
fn nach_der_nacht_werden_bogen_und_schwert_geholt() {
    for (bows, swords, kind) in [(1, 0, "archer"), (0, 1, "warrior")] {
        let mut w = quiet_world();
        let players = [add_player(&mut w), add_player(&mut w)];
        assert_eq!(players.len(), 2);
        w.sites.clear();
        w.hub_site = None;
        w.drops.clear();
        let hub = w.hub_x;
        let shop = built_site(&mut w, if bows > 0 { "bowyer" } else { "workshop" }, hub + 20.0);
        let ti = add_peasant(&mut w, hub, "");
        w.cycle_speed = 4.0;
        let phase = |p: &'static str| move |w: &World| w.cycle.phase == p;
        assert!(run_until(&mut w, 600.0, &phase("night")) >= 0.0, "keine Nacht");
        let foe = spawn(&mut w, "goblin", hub + 6.0);
        w.enemies[foe].stun = f64::INFINITY;
        (w.sites[shop].bows, w.sites[shop].swords) = (bows, swords);
        run(&mut w, 3.0);
        assert_eq!(w.troops[ti].kind, "citizen", "beim Feind wird nicht geholt");
        w.enemies.clear();
        assert!(run_until(&mut w, 600.0, &phase("day")) >= 0.0, "kein neuer Tag");
        w.cycle_speed = 1e-6;
        let armed = |w: &World| w.troops[ti].kind == kind;
        assert!(
            run_until(&mut w, 60.0, &armed) >= 0.0,
            "nach der Nacht nicht geholt: {kind}"
        );
    }
}

/// B-1503: Ein Landstreicher sieht eine Münze `FETCH_UNITS` weit und läuft doppelt so schnell hin, wie er geht.
#[test]
fn landstreicher_sieht_26_units_weit_und_laeuft_doppelt_so_schnell() {
    let mut w = quiet_world();
    let players = [add_player(&mut w), add_player(&mut w)];
    assert_eq!(players.len(), 2);
    let v = w.vals.clone().expect("Wertesatz");
    assert!(v.native_rules);
    assert_eq!(FETCH_UNITS, 26.0);
    w.coins.clear();
    let ti = spawn_vagrant_with(&mut w, &v, 100.0, 100.0);
    let id = w.new_id();
    w.coins.push(Coin {
        id,
        x: 100.0 + FETCH_UNITS + 0.5,
        ..Coin::default()
    });
    assert!(!fetch_coin(&mut w, &v, ti, 0.1), "zu weit");
    w.coins[0].x = 100.0 + FETCH_UNITS;
    assert!(fetch_coin(&mut w, &v, ti, 0.1));
    let run = w.troops[ti].x - 100.0;
    w.troops[ti].x = 100.0;
    walk_to(&mut w, &v, ti, 100.0 + FETCH_UNITS, 0.1);
    let walk = w.troops[ti].x - 100.0;
    assert!(walk > 0.0 && (run - 2.0 * walk).abs() < 1e-9, "{run} statt 2 x {walk}");
}
