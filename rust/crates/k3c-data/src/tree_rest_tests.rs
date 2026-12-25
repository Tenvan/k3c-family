//! RU3/AC-04 (Teil 2): Bäume der übrigen Dateien und der Standard-Welt wie in Go; jede Datei aus Go ist geprüft.

use std::collections::BTreeSet;

use crate::testutil::{go_tree, raw, same_as_go, same_as_go_ohne, same_as_go_zahlen_aus_daten};
use crate::{
    Fehler, buildings, island_sizes, light, monarch, native, paper, render, ruins, ship, sizes, sounds, story,
    stresstests, troops, waves, world,
};

#[test]
fn rest_wie_go() {
    let b = buildings::load(&raw(buildings::FILE)).expect("buildings.json");
    same_as_go(
        island_sizes::FILE,
        &island_sizes::load(&raw(island_sizes::FILE)).expect("laden"),
    );
    // light.json: Fackeln der Hub-Gebäude (LA1.8) sind neue Schlüssel unter torches; Go ist eingefroren.
    // Der Hinweis beschreibt nur noch, was das Spiel liest (NW14.3).
    let mut licht = light::load(&raw(light::FILE)).expect("laden");
    licht.notes = go_tree()[light::FILE]["notes"].as_str().expect("Hinweis").into();
    same_as_go_zahlen_aus_daten(light::FILE, &licht);
    same_as_go(monarch::FILE, &monarch::load(&raw(monarch::FILE)).expect("laden"));
    same_as_go(native::FILE, &native::load(&raw(native::FILE)).expect("laden"));
    // paper.json: Maße ändern die Asset-Sprints weiter (BB1, #772); Schlüssel aus Go und Texte bleiben wie Go, neue Einträge sind erlaubt.
    same_as_go_zahlen_aus_daten(paper::FILE, &paper::load(&raw(paper::FILE)).expect("laden"));
    // sizes.json: Die gemalten Endbosse der Tiefen (B-1349) sind neu, Go ist eingefroren; alles andere bleibt wie in Go.
    let mut groessen = sizes::load(&raw(sizes::FILE)).expect("laden");
    for id in ["bosse/gruben-fuerst", "bosse/hoehlen-koloss", "bosse/schmelz-titan"] {
        assert!(groessen.assets.remove(id).is_some(), "{id} fehlt");
    }
    assert!(groessen.stages.remove("endboss").is_some(), "Stufe endboss fehlt");
    // Der Kristallherz-Wächter wechselt gemalt in diese Stufe
    let warden = groessen.assets.get_mut("bosse/kristallherz-waechter").expect("Wächter");
    assert_eq!(warden.stage, "endboss");
    (warden.stage, warden.visible) = ("boss".into(), 0.924);
    same_as_go(sizes::FILE, &groessen);
    same_as_go(render::FILE, &render::load(&raw(render::FILE)).expect("laden"));
    same_as_go(ruins::FILE, &ruins::load(&raw(ruins::FILE), &b).expect("laden"));
    same_as_go_zahlen_aus_daten(ship::FILE, &ship::load(&raw(ship::FILE)).expect("laden"));
    klang_wie_go_ohne_gemalte_welt();
    same_as_go(story::FILE, &story::load(&raw(story::FILE)).expect("laden"));
    same_as_go(
        stresstests::FILE,
        &stresstests::load(&raw(stresstests::FILE)).expect("laden"),
    );
    // B-1420: `fleeSpeedFactor` ist neu, Go kennt es nicht.
    let mut t = troops::load(&raw(troops::FILE)).expect("laden");
    t.values_mut().for_each(|d| d.flee_speed_factor = 0.0);
    same_as_go(troops::FILE, &t);
    same_as_go(waves::FILE, &waves::load(&raw(waves::FILE)).expect("laden"));
}

/// sounds.json: gewollte Abweichung mit B-1338 (Musik nach Tageszeit, Umgebungsklänge, Entscheidung 015); der Go-Stand ist
/// eingefroren. Ausgenommen sind nur die ersetzten Stücke, die neuen Slots, die drei Schleifen, die jetzt zur Umgebung
/// gehören, die alte Musik der Tiefe und die Mischpegel von Musik und Umgebung samt Kommentar. Jeder andere Slot und Pegel bleibt wie in Go.
fn klang_wie_go_ohne_gemalte_welt() {
    const ERSETZT: [&str; 12] = [
        "music:tag",
        "music:abend",
        "music:nacht",
        "music:kampf",
        "music:lobby",
        "music:boss",
        // B-1386: weiche Klänge für Menü, Münze, Bau und Pfeil
        "sfx:uiSelect",
        "sfx:uiConfirm",
        "sfx:coin",
        "sfx:coinGive",
        "sfx:build",
        "sfx:arrow",
    ];
    // B-1352: Die eine Musik der Tiefe weicht je Ebene einem eigenen Stück (`music:tiefe:<biom>`),
    // die Ankunft einem eigenen Klang (`sfx:arrived:<biom>`)
    const ENTFALLEN: [&str; 5] = [
        "sfx:ride",
        "sfx:wetter-wind",
        "sfx:wetter-wasser",
        "music:tiefe",
        "sfx:portal",
    ];
    let bleibt = |s: &sounds::SoundSlot| !ERSETZT.contains(&s.id.as_str()) && !ENTFALLEN.contains(&s.id.as_str());
    let go: sounds::Sounds = serde_json::from_value(go_tree()[sounds::FILE].clone()).expect("Go-Baum");
    let jetzt = sounds::load(&raw(sounds::FILE)).expect("laden");
    let alt: Vec<_> = go.slots.iter().filter(|s| bleibt(s)).collect();
    let ids: BTreeSet<&str> = go.slots.iter().map(|s| s.id.as_str()).collect();
    let neu: Vec<_> = jetzt
        .slots
        .iter()
        .filter(|s| bleibt(s) && ids.contains(s.id.as_str()))
        .collect();
    assert_eq!(neu, alt, "Slot weicht von Go ab");
    for id in ERSETZT {
        assert!(jetzt.slots.iter().any(|s| s.id == id), "{id} fehlt");
    }
    let (a, b) = (&go.mischung, &jetzt.mischung);
    assert_eq!(
        [b.effekte, b.duck_pegel, b.duck_anstieg, b.duck_halten, b.duck_abklingen],
        [a.effekte, a.duck_pegel, a.duck_anstieg, a.duck_halten, a.duck_abklingen],
        "Mischpegel weichen von Go ab"
    );
}

#[test]
fn standard_welt_wie_go() {
    let mut w = world::parse(&raw("worlds/standard.json"), "standard").expect("laden");
    // B-1246: gewollte Abweichung, Go kennt den Nachwuchs je Tag nicht. Ausgenommen ist nur `recruitCamp.perDay`; jeder
    // andere Override der Standard-Welt bleibt ein Befund.
    if let Some(files) = &w.overrides {
        let n = &files["economy"]["recruitCamp"]["perDay"];
        let only_per_day = serde_json::json!({ "economy": { "recruitCamp": { "perDay": n } } });
        if n.is_i64() && serde_json::to_value(files).expect("JSON") == only_per_day {
            w.overrides = None;
        }
    }
    // B-1389: Die Flaschenpost gibt es nicht mehr, die eingefrorenen Daten nennen ihre Texte noch.
    same_as_go_ohne("worlds/standard.json", &w, "/story/bottles");
}

/// Jede Datei im Baum aus Go hat hier einen Vergleich (die Namen der Tests decken alle Schlüssel ab).
#[test]
fn jede_datei_aus_go_ist_geprueft() {
    let checked: BTreeSet<&str> = [
        "balance-hints.json",
        "balance-targets.json",
        "bosses.json",
        "buildings.json",
        "difficulty.json",
        "economy.json",
        "enemies.json",
        "events.json",
        "goals.json",
        "guards.json",
        "hub.json",
        "island-sizes.json",
        "light.json",
        "monarch.json",
        "native.json",
        "paper.json",
        "render.json",
        "ruins.json",
        "ship.json",
        "sizes.json",
        "sounds.json",
        "story.json",
        "stresstests.json",
        "troops.json",
        "waves.json",
        "worlds/standard.json",
    ]
    .into_iter()
    .collect();
    for name in go_tree().keys() {
        assert!(
            checked.contains(name.as_str()) || name.starts_with("biomes/"),
            "{name} aus data-tree.json.gz hat keinen Rust-Vergleich"
        );
    }
}

#[test]
fn pruefungen_rest_wie_go() {
    let b = buildings::load(&raw(buildings::FILE)).expect("buildings.json");
    let cases: [(Result<(), Fehler>, &str); 7] = [
        (
            island_sizes::load(r#"{"sizes": []}"#).map(drop),
            "data/island-sizes.json: keine Inselgröße",
        ),
        (
            island_sizes::load(r#"{"sizes": [{"name": "a", "chunkCount": 3}]}"#).map(drop),
            "data/island-sizes.json: a: Chunk-Anzahl 3 ist nicht gerade und größer 0",
        ),
        (
            waves::load("{}").map(drop),
            "data/waves.json: bossHpPerExtraPlayer fehlt",
        ),
        (
            ruins::load(r#"{"hpShare": 0.5, "kinds": ["wall"]}"#, &b).map(drop),
            "ruins.json: \"wall\" gehört dem Hub und ist keine Ruine",
        ),
        (
            monarch::load(r#"{"presets": {"p": {"activeSkills": ["x"]}}}"#).map(drop),
            "data/monarch.json: preset p nennt unbekannten Skill x",
        ),
        (
            world::parse(r#"{"id": "w", "name": "W", "islands": [{}], "foo": 1}"#, "w").map(drop),
            "data/worlds/w.json: unbekanntes Feld \"foo\"",
        ),
        (
            world::parse(
                r#"{"id": "w", "name": "W", "islands": [{}], "overrides": {"x": {}}}"#,
                "w",
            )
            .map(drop),
            "data/worlds/w.json: overrides: unbekannte Datei \"x\" (erlaubt: buildings, economy, enemies, events, \
             goals, hub, monarch, ship, troops, waves, welt-events)",
        ),
    ];
    for (got, want) in cases {
        assert_eq!(got.expect_err(want).to_string(), want);
    }
    let e = world::parse("{}", "W!").expect_err("ID");
    assert_eq!(
        e.to_string(),
        "Welt-ID \"W!\" ungültig (a-z, 0-9, -, höchstens 32 Zeichen)"
    );
    let e = world::parse(r#"{"name": "W", "islands": [{}]}"#, "w").expect_err("Pflicht");
    assert_eq!(e.to_string(), "data/worlds/w.json: id fehlt (Pflichtfeld)");
}

/// B-1217: Art der Welt (`kind`) wie Go `worldKind`.
#[test]
fn art_der_welt() {
    let w = |extra: &str| {
        let raw = format!(r#"{{"id": "w", "name": "W", {extra}"islands": [{{}}]}}"#);
        world::parse(&raw, "w").map(drop)
    };
    assert!(w("").is_ok());
    assert!(w(r#""extends": "standard", "#).is_ok());
    assert!(w(r#""kind": "new", "#).is_ok());
    assert!(w(r#""extends": "standard", "kind": "spinoff", "#).is_ok());
    let e = w(r#""kind": "spinoff", "#)
        .expect_err("spinoff ohne extends")
        .to_string();
    assert!(e.contains("kind: spinoff braucht extends"), "{e}");
    let e = w(r#""kind": "episode", "#).expect_err("unbekannt").to_string();
    assert!(e.contains(r#"kind: "episode" unbekannt"#), "{e}");
}

/// B-1244: Das Schiff hat mindestens drei Zahlungsstufen und kostet deutlich mehr als die Startwerte (60 Gold, 80 Holz,
/// 60 Stein, 40 Kupfer, 40 Eisen, 20 Kristall).
#[test]
fn schiff_hat_drei_stufen_und_kostet_deutlich_mehr() {
    let f = ship::load(&raw(ship::FILE)).expect("laden");
    assert!(f.stages.len() >= 3);
    let sum = |pick: fn(&crate::buildings::Cost) -> i64| -> i64 { f.stages.iter().map(|s| pick(&s.cost)).sum() };
    let totals = [
        (sum(|c| c.gold), 30), // Gold bleibt auf der Münzskala (höchstens 30 je Stufe), das Material trägt den Rest
        (sum(|c| c.wood), 80),
        (sum(|c| c.stone), 60),
        (sum(|c| c.copper), 40),
        (sum(|c| c.iron), 40),
        (sum(|c| c.crystal), 20),
    ];
    for (now, old) in totals {
        assert!(now >= old * 2, "{now} nicht deutlich über {old}");
    }
    assert!(sum(|c| c.gold) > 60);
}
