//! Ruinen im Spielstand (Go: `building_ruin_save_test.go`, WZ14.3, B-468/AC-03, B-489): Kennung aus dem Level, Planung im
//! Stand, Welt ohne Planung beim Laden, Vorrang der Mauerlinie beim Bezahlen.

use super::testutil::*;
use crate::economy::pay::pay_one_coin;
use crate::economy::{PayTarget, find_pay_target};
use crate::state::World;
use crate::state::common::destroy_site;
use crate::world::testutil::clear_nodes;
use crate::world::{empty_site, vals};
use k3c_level::types::{PlannedChunk, WallSite};

/// Go: `ruinWorld`: Test-Welt (Insel „a“, Planung in Tiefe 0) mit der Planung der Fixture; ohne Planung, wenn `planned` falsch ist.
fn ruin_world(planned: bool) -> crate::island::WorldDef {
    let mut fields = String::new();
    if planned {
        let plan = serde_json::to_string(&ruin_fixture_plan()).expect("Planung als JSON");
        fields = format!(r#","plannedChunks":{{"0":{plan}}}"#);
    }
    let world = crate::island::testutil::parse_test_world(&fields).expect("Welt");
    crate::island::testutil::without_native(world) // mit ihnen sind Häuser aus Ruinen Kulisse (B-1448)
}

/// Go: `CreateIslandIn(world, "ruine-1", …)` mit zwei Spielern in Stufe 0.
fn ruin_island_in(world: &crate::island::WorldDef) -> (crate::island::Island, k3c_data::Data) {
    use crate::island::testutil::{ISLAND_SPEED, test_data};
    let data = test_data();
    let mut isl = crate::island::create_island_in(&data, world, "ruine-1", &[0], ISLAND_SPEED, Default::default())
        .expect("Insel");
    crate::island::add_island_player(&mut isl, 0);
    crate::island::add_island_player(&mut isl, 0);
    (isl, data)
}

/// Go: `ParseIslandSave` und `FromIslandSaveIn` der Welt `world` aus dem Spielstand-Text.
fn load_in(data: &k3c_data::Data, raw: &str, world: &crate::island::WorldDef) -> crate::island::Island {
    use crate::island::testutil::{ISLAND_SPEED, standard_world};
    use crate::island::{SaveTables, from_island_save_in, parse_island_save};
    let std_world = standard_world(data);
    let defaults = crate::state::links::values_of(&std_world).expect("Basis-Wertesatz");
    let t = SaveTables {
        data,
        defaults: &defaults,
        standard_world: &std_world,
    };
    let s = parse_island_save(raw, &t).expect("Spielstand lesen");
    from_island_save_in(&t, &s, ISLAND_SPEED, world).expect("Insel laden")
}

/// Ruinen im Spielstand (kind@x, keine neue Version) und Vorrang der Mauerlinien beim Bezahlen (WZ14.3, B-468/AC-03).
#[test]
fn ruine_im_spielstand() {
    use crate::island::testutil::save_json;
    let world = ruin_world(true);
    let (mut isl, data) = ruin_island_in(&world);
    let w = &mut isl.stages[0];
    let st = ruin_of(w, "storage");
    w.sites[st].hp = 20.0;
    let (sm, sid) = (ruin_of(w, "smithy"), w.sites[ruin_of(w, "smithy")].id);
    let _ = sm;
    destroy_site(w, sid);
    let at = "2026-10-21T10:00:00Z";
    assert_eq!(crate::island::ISLAND_SAVE_VERSION, 14, "Version");
    let first = save_json(&isl, at);
    assert!(
        !first.contains("\"ruin\":"),
        "die Kennung gehört nicht in den Spielstand (Herkunft aus dem Level)"
    );
    let loaded = load_in(&data, &first, &world);
    let lw = &loaded.stages[0];
    let s = &lw.sites[ruin_of(lw, "storage")];
    assert!(
        s.state == "built" && s.hp == 20.0,
        "beschädigte Ruine nach Laden: {s:?}"
    );
    let s = &lw.sites[ruin_of(lw, "smithy")];
    assert!(s.state == "unpaid" && s.hp == 0.0, "zerstörte Ruine nach Laden: {s:?}");
    let s = &lw.sites[ruin_of(lw, "barracks")];
    assert!(
        s.state == "built" && s.hp == ruin_start_hp(lw, "barracks"),
        "unberührte Ruine nach Laden: {s:?}"
    );
    assert_eq!(lw.players.len(), 2, "Spieler nach Laden");
    assert_eq!(
        save_json(&loaded, at),
        first,
        "Speichern, Laden, Speichern ergibt etwas anderes"
    );
}

/// Die Planung steht im Stand (B-489): Ändert sich die Planung der Welt danach, lädt der Stand seine Stufe so, wie er sie
/// gebaut hat; die Ruinen und ihre Plätze bleiben (vorher verlor der Stand sie, WZ24.2).
#[test]
fn ruine_im_spielstand_bleibt_bei_geaenderter_welt_planung() {
    use crate::island::testutil::save_json;
    let (isl, data) = ruin_island_in(&ruin_world(true));
    let raw = save_json(&isl, "2026-10-21T10:00:00Z");
    let loaded = load_in(&data, &raw, &ruin_world(false)); // die Welt hat die Planung inzwischen verloren
    for r in &isl.stages[0].level.ruins {
        let found = site_at(&loaded.stages[0], &r.kind, r.x);
        assert!(
            found.is_some_and(|i| loaded.stages[0].sites[i].ruin),
            "Ruine {}@{} nach dem Laden verloren",
            r.kind,
            r.x
        );
    }
    assert_eq!(
        loaded.stages[0].sites.len(),
        isl.stages[0].sites.len(),
        "Plätze nach Laden"
    );
}

/// Vorrang beim Bezahlen: Liegt eine Ruine in Zahl-Reichweite eines unbezahlten Bauplatzes der Mauerlinien, gehen die Münzen
/// an den Linien-Platz, nicht an Produkt oder Ausbau der Ruine; genau auf wall.x und knapp daneben.
#[test]
fn linien_platz_vor_ruine_beim_bezahlen() {
    let (isl, _) = ruin_island(Vec::new());
    for offset in [0.0, 1.5] {
        line_precedence(&isl.stages[0], offset);
    }
}

/// Go: `plannedRuinAt`: eine Planung, deren Ruine `kind` in der Welt `w` bei `x` steht (rechts der Burg).
fn planned_ruin_at(w: &World, kind: &str, x: f64) -> PlannedChunk {
    let chunks = &w.level.chunks;
    let width = chunks[1].start_units - chunks[0].start_units;
    let hub = chunks.iter().find(|c| c.kind == "hub").expect("Burg-Chunk");
    let past = x - w.hub_x - (w.hub_x - hub.start_units);
    let before = (past / width).trunc();
    let plan = serde_json::json!({"slot": 1 + before as i64, "kind": "forest",
        "buildings": [{"kind": kind, "at": past - before * width}]});
    serde_json::from_value(plan).expect("Planung")
}

/// Go: `linePrecedence`: Eine Werkstatt-Ruine steht `offset` Units rechts eines Mauer-Platzes der Zone 2. Bei Hub-Stufe 1 ist
/// die Zone gesperrt und die Ruine das Ziel, ab Stufe 2 die Mauer. Beide Spieler stehen dort.
fn line_precedence(w0: &World, offset: f64) {
    let right = |l: &&WallSite| l.side == 1 && l.zone == 2 && l.kind == "wall";
    let line_x = w0.level.sites.iter().find(right).expect("Mauer der Zone 2").x;
    let (mut isl, _) = ruin_island(vec![planned_ruin_at(w0, "workshop", line_x + offset)]);
    let w = &mut isl.stages[0];
    let ruin = ruin_of(w, "workshop");
    assert!((w.sites[ruin].x - line_x - offset).abs() < 1e-9, "Versatz {offset}");
    // Die Planung verschiebt die verteilten Plätze; fehlt die Mauer dort, legt der Test sie an.
    let wall = site_at(w, "wall", line_x).unwrap_or_else(|| {
        let s = empty_site(w, "wall", line_x);
        w.sites.push(s);
        w.level.sites.push(WallSite {
            side: 1,
            kind: "wall".into(),
            x: line_x,
            zone: 2,
        });
        w.sites.len() - 1
    });
    clear_nodes(w);
    let v = vals(w);
    let (ruin_id, wall_id, x) = (w.sites[ruin].id, w.sites[wall].id, w.sites[ruin].x);
    for (level, want) in [(1, ruin_id), (2, wall_id)] {
        w.hub_level = level;
        for pi in 0..2 {
            (w.players[pi].x, w.players[pi].gold) = (x, 10);
            let got = find_pay_target(w, &v, None, &w.players[pi]);
            assert!(
                matches!(got, Some(PayTarget::Site(id)) if id == want),
                "Versatz {offset}, Hub-Stufe {level}: {got:?}"
            );
        }
    }
    pay_one_coin(w, &v, None, 0);
    pay_one_coin(w, &v, None, 1);
    let (wall, ruin) = (&w.sites[wall], &w.sites[ruin]);
    assert_eq!(
        (wall.paid_gold, ruin.bow_paid_gold, ruin.upgrade_paid),
        (2, 0, 0),
        "Versatz {offset}"
    );
    assert_eq!((w.players[0].gold, w.players[1].gold), (9, 9));
}
