//! B-1320 (KN1.2): Die Dämmerungs-Warnung nennt die Gegner-Namen der Welt, je Bildhälfte.

use std::rc::Rc;
use std::sync::Arc;

use super::testutil::{hud, set_world, two_players};
use crate::view::frame::{Frame, Stage};
use crate::view::settings::{LANGUAGE_ENGLISH, default_settings};
use k3c_data::Source;
use k3c_sim::island::WorldDef;
use k3c_sim::state::{ActiveEvent, World, WorldValues};
use k3c_sim::world::vals;
use k3c_sim::world::values::resolve_world_values;

/// Wald-Stufe in der Dämmerung mit den Gegner-Pools aus data/biomes/forest.json und einem Portal.
pub(super) fn dusk_forest() -> (World, Frame) {
    let (mut w, mut f) = two_players(0);
    f.settings = default_settings();
    w.cycle.phase = "dusk".to_string();
    w.cycle_speed = 1.0;
    w.portals = vec![50.0];
    w.biome.enemies.portal = ["greed", "goblin", "goblinArcher"].map(String::from).to_vec();
    w.biome.enemies.night = vec!["wolf".to_string()];
    set_world(&mut f, &w);
    (w, f)
}

/// Gibt der Welt eigene Namen (Art, Name) in ihrem Wertesatz.
pub(super) fn rename(w: &mut World, names: &[(&str, &str)]) {
    let mut v: WorldValues = (*vals(w)).clone();
    for (kind, name) in names {
        v.enemies.get_mut(*kind).expect("Gegnerart").name = (*name).to_string();
    }
    w.vals = Some(Arc::new(v));
}

fn first_banner(w: &World, f: &mut Frame) -> String {
    set_world(f, w);
    let mut h = hud();
    h.listen(f);
    h.seats[0].lean.tonight.text.clone()
}

/// B-1320/AC-02: Der angezeigte Name kommt aus dem Wertesatz der Welt; ohne Umbenennung keine Zeile.
#[test]
fn name_aus_dem_wertesatz_der_welt() {
    let (mut w, mut f) = dusk_forest();
    assert_eq!(first_banner(&w, &mut f), "", "Basis-Namen ohne Zeile");
    rename(&mut w, &[("wolf", "Ninja")]);
    assert_eq!(first_banner(&w, &mut f), "Gegner der Nacht: Ninja");
    rename(&mut w, &[("wolf", "Schatten"), ("goblin", "Räuber")]);
    assert_eq!(first_banner(&w, &mut f), "Gegner der Nacht: Räuber, Schatten");
    f.settings.language = LANGUAGE_ENGLISH.to_string();
    assert_eq!(first_banner(&w, &mut f), "Night foes: Räuber, Schatten");
}

/// Die Zeile kommt nach den angekündigten Events.
#[test]
fn zeile_nach_den_events() {
    let (mut w, mut f) = dusk_forest();
    rename(&mut w, &[("wolf", "Ninja")]);
    w.dusk_events = vec![ActiveEvent {
        id: "fog".to_string(),
        seconds_left: 30.0,
    }];
    set_world(&mut f, &w);
    let mut h = hud();
    let mut lines: Vec<String> = Vec::new();
    for _ in 0..120 {
        h.listen(&f);
        f.clock += 0.1;
        let text = &h.seats[0].lean.tonight.text;
        if !text.is_empty() && lines.last() != Some(text) {
            lines.push(text.clone());
        }
    }
    assert_eq!(lines, ["Heute Nacht: Nebel", "Gegner der Nacht: Ninja"]);
}

type Change = fn(&mut World);

/// Außerhalb der Dämmerung, im Frieden und ohne Portal kommt keine Welle, also keine Zeile.
#[test]
fn ohne_kommende_welle_keine_zeile() {
    let (mut base, mut f) = dusk_forest();
    rename(&mut base, &[("wolf", "Ninja")]);
    let cases: [(&str, Change); 4] = [
        ("Tag", |w| w.cycle.phase = "day".to_string()),
        ("Nacht", |w| w.cycle.phase = "night".to_string()),
        ("Frieden", |w| w.peace = true),
        ("ohne Portal", |w| w.portals.clear()),
    ];
    for (name, change) in cases {
        let mut w = base.clone();
        change(&mut w);
        assert_eq!(first_banner(&w, &mut f), "", "{name}");
    }
}

/// Elite-Arten stehen erst in der Zeile, wenn die nächste Welle laut waves.json Elite bringt (ab Welle 6).
#[test]
fn elite_erst_mit_der_passenden_welle() {
    let (mut w, mut f) = dusk_forest();
    rename(&mut w, &[("goblinArcher", "Bogenschütze")]);
    w.wave = 4;
    assert_eq!(first_banner(&w, &mut f), "", "Welle 5 ohne Elite");
    w.wave = 5;
    assert_eq!(first_banner(&w, &mut f), "Gegner der Nacht: Bogenschütze");
}

/// Wertesatz aus den Overrides von data/worlds/sengoku.json.
fn sengoku_values() -> Arc<WorldValues> {
    let raw = include_str!("../../../../../data/worlds/sengoku.json");
    let json: serde_json::Value = serde_json::from_str(raw).expect("JSON");
    let mut def = WorldDef {
        id: "sengoku".to_string(),
        ..WorldDef::default()
    };
    def.overrides = serde_json::from_value(json["overrides"].clone()).expect("overrides");
    let lookup = |id: &str| {
        if id == def.id {
            Ok(def.clone())
        } else {
            Err(format!("unbekannte Welt {id}"))
        }
    };
    Arc::new(resolve_world_values(&|name| Source::Embedded.read(name), &lookup, "sengoku").expect("Werte"))
}

/// Zwei Spieler in Sengoku: Jede Bildhälfte nennt die Gegner ihrer eigenen Stufe (Wald: Kappa …, Höhle: Oni …).
#[test]
fn sengoku_je_bildhaelfte_die_eigene_stufe() {
    let (mut w, mut f) = dusk_forest();
    w.vals = Some(sengoku_values());
    w.wave = 5;
    let mut cave = w.clone();
    cave.biome.id = "cave".to_string();
    cave.biome.depth = 1;
    cave.biome.enemies.portal = ["bat", "caveTroll"].map(String::from).to_vec();
    cave.biome.enemies.night = vec!["skeleton".to_string()];
    set_world(&mut f, &w);
    f.stages.push(Stage {
        index: 1,
        level: "cave".to_string(),
        world: Some(Rc::new(cave)),
        ..Stage::default()
    });
    f.seats[1].stage = 1;
    let mut h = hud();
    h.listen(&f);
    assert_eq!(
        h.seats[0].lean.tonight.text,
        "Gegner der Nacht: Kappa, Ronin, Tengu, Schattenkrieger"
    );
    assert_eq!(
        h.seats[1].lean.tonight.text,
        "Gegner der Nacht: Laternengeist, Oni, Knochensamurai"
    );
}
