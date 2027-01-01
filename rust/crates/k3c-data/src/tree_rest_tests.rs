//! RU3/AC-04 (Teil 2): Bäume der übrigen Dateien und der Standard-Welt wie in Go; jede Datei aus Go ist geprüft.

use std::collections::BTreeSet;

use crate::testutil::{go_tree, raw, same_as_go, same_as_go_ohne, same_as_go_zahlen_aus_daten};
use crate::{
    Fehler, buildings, island_sizes, light, monarch, native, paper, ruins, ship, sizes, sounds, story, stresstests,
    troops, waves, world,
};

/// NW14.8: Schlüssel des alten Zeichenwegs, die das Spiel nicht mehr liest; Go ist eingefroren.
const LICHT_WEG: [&str; 4] = ["/nightBrightness", "/backgroundBrightness", "/glowColor", "/sources"];
/// Die Fahrt hat ihr Diorama verloren, geblieben ist die Dauer.
const FAHRT_WEG: [&str; 7] = [
    "/voyage/arcPx",
    "/voyage/bobPx",
    "/voyage/bobHz",
    "/voyage/wavePx",
    "/voyage/waveHz",
    "/voyage/flagAt",
    "/voyage/scale",
];
/// Zuordnung der Papierschnitt-Bilder für Bau, Natur, Himmel und die alte Seekarte.
const PAPIER_WEG: [&str; 12] = [
    "/beritten",
    "/gebaeude",
    "/einsiedler",
    "/kachelung",
    "/hintergruende",
    "/wetter",
    "/waldwand",
    "/objekte",
    "/seekarte/meer",
    "/seekarte/schiff",
    "/seekarte/aufsaetze",
    "/seekarte/zeichen",
];

/// Maßstäbe der Papierschnitt-Bilder; geblieben ist der Faktor des Ersatz-Bosses.
fn papier_weg() -> Vec<String> {
    let go = go_tree()[paper::FILE]["skalierung"].as_object().expect("skalierung");
    let massstab = go.keys().filter(|k| k.contains('/'));
    let massstab = massstab.map(|k| format!("/skalierung/{}", k.replace('/', "~1")));
    PAPIER_WEG.map(String::from).into_iter().chain(massstab).collect()
}

/// Der Hinweistext der Datei, wie Go ihn kennt: Die Hinweise beschreiben nur noch, was das Spiel liest.
fn go_hinweis(name: &str, key: &str) -> String {
    go_tree()[name][key].as_str().expect("Hinweis").into()
}

#[test]
fn rest_wie_go() {
    let b = buildings::load(&raw(buildings::FILE)).expect("buildings.json");
    same_as_go(
        island_sizes::FILE,
        &island_sizes::load(&raw(island_sizes::FILE)).expect("laden"),
    );
    // light.json: Fackeln der Hub-Gebäude (LA1.8) sind neue Schlüssel unter torches; Go ist eingefroren.
    let mut licht = light::load(&raw(light::FILE)).expect("laden");
    licht.notes = go_hinweis(light::FILE, "notes");
    same_as_go_zahlen_aus_daten(light::FILE, &licht, &LICHT_WEG);
    let mut m = monarch::load(&raw(monarch::FILE)).expect("laden");
    m.arrival_shield_seconds = 0.0; // gibt es erst in Rust (B-1447)
    same_as_go(monarch::FILE, &m);
    let mut werte = native::load(&raw(native::FILE)).expect("laden");
    werte.hinweis = go_hinweis(native::FILE, "_hinweis");
    same_as_go_ohne(native::FILE, &werte, &FAHRT_WEG);
    // paper.json: Maße ändern die Asset-Sprints weiter (BB1, #772); Schlüssel aus Go und Texte bleiben wie Go, neue Einträge sind erlaubt.
    let mut papier = paper::load(&raw(paper::FILE)).expect("laden");
    papier.hinweis = go_hinweis(paper::FILE, "_hinweis");
    let weg = papier_weg();
    let weg: Vec<&str> = weg.iter().map(String::as_str).collect();
    same_as_go_zahlen_aus_daten(paper::FILE, &papier, &weg);
    // sizes.json: Die gemalten Endbosse der Tiefen (B-1349) sind neu, Go ist eingefroren; alles andere bleibt wie in Go.
    let mut groessen = sizes::load(&raw(sizes::FILE)).expect("laden");
    for id in ["bosse/gruben-fuerst", "bosse/hoehlen-koloss", "bosse/schmelz-titan"] {
        assert!(groessen.assets.remove(id).is_some(), "{id} fehlt");
    }
    // Ninja (B-1431) und Schildkrieger (B-1536) kennt Go nicht. Die Breite des Dojos steht im Abschnitt `gemalteHaeuser` unten.
    for id in ["truppen/ninja", "truppen/schildkrieger", "truppen/elite-schildkrieger"] {
        assert!(groessen.assets.remove(id).is_some(), "{id} fehlt");
    }
    assert!(groessen.stages.remove("endboss").is_some(), "Stufe endboss fehlt");
    // Der Kristallherz-Wächter wechselt gemalt in diese Stufe
    let warden = groessen.assets.get_mut("bosse/kristallherz-waechter").expect("Wächter");
    assert_eq!(warden.stage, "endboss");
    (warden.stage, warden.visible) = ("boss".into(), 0.924);
    // Die Breiten der gemalten Häuser (B-1437) sind ein neuer Abschnitt, Go ist eingefroren.
    let mut baum = serde_json::to_value(&groessen).expect("Baum");
    assert!(
        baum.as_object_mut().and_then(|o| o.remove("gemalteHaeuser")).is_some(),
        "gemalteHaeuser fehlt"
    );
    // B-1417: Pagode und Rundhaus sind kein eigener Bau mehr, sie liegen als Turm und Farm ihrer Welt bei `dress`.
    let weg = ["/assets/gebaeude-paper~1pagode", "/assets/gebaeude-paper~1rundhaus"];
    same_as_go_ohne(sizes::FILE, &baum, &weg);
    same_as_go(ruins::FILE, &ruins::load(&raw(ruins::FILE), &b).expect("laden"));
    same_as_go_zahlen_aus_daten(ship::FILE, &ship::load(&raw(ship::FILE)).expect("laden"), &[]);
    klang_wie_go_ohne_gemalte_welt();
    same_as_go(story::FILE, &story::load(&raw(story::FILE)).expect("laden"));
    same_as_go(
        stresstests::FILE,
        &stresstests::load(&raw(stresstests::FILE)).expect("laden"),
    );
    // B-1420: `fleeSpeedFactor` ist neu, Go kennt es nicht.
    let mut t = troops::load(&raw(troops::FILE)).expect("laden");
    t.values_mut().for_each(|d| d.flee_speed_factor = 0.0);
    assert!(t.remove("ninja").is_some(), "B-1431: der Ninja fehlt"); // kennt Go nicht
    same_as_go(troops::FILE, &t);
    same_as_go(waves::FILE, &waves::load(&raw(waves::FILE)).expect("laden"));
}

/// sounds.json: gewollte Abweichung mit B-1338 (Musik nach Tageszeit, Umgebungsklänge, Entscheidung 015); der Go-Stand ist
/// eingefroren. Ausgenommen sind nur die ersetzten Stücke, die neuen Slots, die drei Schleifen, die jetzt zur Umgebung
/// gehören, die alte Musik der Tiefe und die Mischpegel von Musik und Umgebung samt Kommentar. Jeder andere Slot und Pegel bleibt wie in Go.
fn klang_wie_go_ohne_gemalte_welt() {
    const ERSETZT: [&str; 16] = [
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
        // B-936: eigene ruhige Musik für Sieg und Fest
        "music:ende",
        "music:fest",
        "music:fest:sengoku",
        "music:fest:nil",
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
    // B-1246: gewollte Abweichung, Go kennt den Nachwuchs je Tag nicht. Ausgenommen sind `recruitCamp.perDay` und `campOffsetUnits` (B-1525); jeder
    // andere Override der Standard-Welt bleibt ein Befund.
    if let Some(files) = &w.overrides {
        let n = &files["economy"]["recruitCamp"]["perDay"];
        let only_per_day =
            serde_json::json!({ "economy": { "recruitCamp": { "perDay": n } }, "hub": { "campOffsetUnits": 135 } });
        if n.is_i64() && serde_json::to_value(files).expect("JSON") == only_per_day {
            w.overrides = None;
        }
    }
    (w.features.mounts, w.features.mount) = (Vec::new(), None); // B-1423: Reittiere der Standard-Welt gibt es erst in Rust
    // B-1510: Startholz jeder Insel und Startgold der ersten stehen erst in Rust in der Welt-Datei
    for (i, island) in w.islands.iter_mut().flatten().enumerate() {
        let island = island.as_object_mut().expect("Insel");
        let new: &[&str] = if i == 0 {
            &["startGold", "startWood"]
        } else {
            &["startWood"]
        };
        for key in new {
            assert!(
                island.remove(*key).is_some_and(|n| n.is_i64()),
                "Insel {}: {key}",
                i + 1
            );
        }
        // B-1584: Der Hafen steht in Rust auf jeder Insel am festen Platz -1, Go kannte -6 und -7
        if let Some(slot) = island.get_mut("plannedChunks").and_then(|c| c.pointer_mut("/0/0/slot")) {
            assert_eq!(*slot, -1, "Insel {}", i + 1);
            *slot = if i == 0 { (-6).into() } else { (-7).into() };
        }
    }
    // B-1389: Die Flaschenpost gibt es nicht mehr, die eingefrorenen Daten nennen ihre Texte noch.
    same_as_go_ohne("worlds/standard.json", &w, &["/story/bottles"]);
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
        "render.json", // Budget der Xbox, mit B-1442 entfernt; der eingefrorene Baum enthält die Datei noch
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
