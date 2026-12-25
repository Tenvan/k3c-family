//! NW6.7: Fracht, Koop, Fest, Einsiedler, Reittier und Wetter je Welt aus dem Kopf-Feld `features` der Welt-Datei.

use std::path::PathBuf;

use k3c_data::{Data, Source, load_game};
use k3c_level::rules::Rules;

use super::super::{Island, add_island_player, create_island_in};
use super::{WorldDef, load_world, parse_world};

/// Fracht, Koop, Fest, Einsiedler, Reittier, Wetter.
type Row = (
    bool,
    bool,
    Option<&'static str>,
    Option<&'static str>,
    Option<&'static str>,
    Option<&'static str>,
);

const NONE: Row = (false, false, None, None, None, None);
const WORLDS: [(&str, Row); 4] = [
    ("standard", NONE),
    ("britannien", NONE),
    (
        "sengoku",
        (
            true,
            true,
            Some("lanterns"),
            Some("swordsmith"),
            Some("sengokuHorse"),
            Some("Taifun"),
        ),
    ),
    (
        "nil",
        (
            true,
            true,
            Some("torches"),
            Some("priestess"),
            Some("camel"),
            Some("Flut"),
        ),
    ),
];

fn game() -> (Source, Data, Rules) {
    let src = Source::Dir(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../data"));
    let data = load_game(&src).expect("Daten");
    let rules = Rules::from_data(&data, &src.read("hub.json").expect("hub.json")).expect("Regeln");
    (src, data, rules)
}

fn build(data: &Data, world: &WorldDef, players: usize) -> Island {
    let first = &world.islands[0];
    let opts = first.create_options(&data.biomes);
    let mut isl = create_island_in(data, world, "features", &first.depths, 1.0, opts).expect("Insel");
    for _ in 0..players {
        add_island_player(&mut isl, 0);
    }
    isl
}

/// AC-03: Jede Welt hat genau ihre Funktionen, in allen Stufen, mit einem und zwei Spielern.
#[test]
fn jede_welt_hat_ihre_funktionen() {
    let (src, data, rules) = game();
    for (id, (cargo, coop, festival, hermit, mount, weather)) in WORLDS {
        let world = load_world(&src, id, &data, &rules).expect(id);
        for players in [1, 2] {
            let isl = build(&data, &world, players);
            assert_eq!(isl.cargo.cfg.is_some(), cargo, "{id}: Fracht");
            assert_eq!(
                isl.festival.rule.as_ref().map(|r| r.effect.as_str()),
                festival,
                "{id}: Fest"
            );
            assert_eq!(isl.hermit.cfg.is_some(), hermit.is_some(), "{id}: Einsiedler");
            let gate = isl.stages[0].mount_gate.as_ref().map(|g| g.mount.as_str());
            assert_eq!(gate, mount, "{id}: Gatter");
            for w in &isl.stages {
                assert_eq!(w.cargo_hold, cargo, "{id}: Laderaum");
                assert_eq!(w.coop_cfg.is_some(), coop, "{id}: Koop");
                assert_eq!(w.hermit.as_ref().map(|h| h.hermit.as_str()), hermit, "{id}: Einsiedler");
                assert_eq!(w.mounts_cfg.is_some(), mount.is_some(), "{id}: Reittier");
                let kind = w.weather_cfg.as_ref().map(|p| format!("{:?}", p.kind));
                assert_eq!(kind.as_deref(), weather, "{id}: Wetter");
            }
        }
    }
}

/// AC-03: Ein unbekannter Wert oder ein unbekanntes Feld wird mit Welt, Feld und Wert abgelehnt.
#[test]
fn unbekannte_funktion_wird_abgelehnt() {
    let (src, data, rules) = game();
    let raw = src.read("worlds/nil.json").expect("nil.json");
    for (old, new, want) in [
        ("torches", "feuerwerk", "features.festival: \"feuerwerk\""),
        ("priestess", "druide", "features.hermit: \"druide\""),
        ("camel", "drache", "features.mount: \"drache\""),
        ("flut", "hagel", "features.weather: \"hagel\""),
        ("hermit", "eremit", "eremit"),
    ] {
        let bad = raw.replacen(&format!("\"{old}\""), &format!("\"{new}\""), 1);
        assert_ne!(bad, raw, "{old} steht nicht in nil.json");
        let e = parse_world(&bad, "nil", &data, &rules).expect_err(new);
        assert!(e.contains("data/worlds/nil.json") && e.contains(want), "{e}");
    }
}

/// Die Standard-Welt bleibt ohne besondere Funktionen.
#[test]
fn standard_welt_lehnt_funktionen_ab() {
    let (src, data, rules) = game();
    let raw = src.read("worlds/standard.json").expect("standard.json");
    let bad = raw.replacen('{', "{ \"features\": { \"mount\": \"camel\" },", 1);
    let e = parse_world(&bad, "standard", &data, &rules).expect_err("standard");
    assert!(e.contains("data/worlds/standard.json: features"), "{e}");
}

/// Übergang bis NW6.8: Die alten Listen `worlds` der sechs Dateien sagen dasselbe wie `features`.
#[test]
fn alte_listen_und_features_sind_gleich() {
    let (src, data, rules) = game();
    for (id, _) in WORLDS {
        let f = load_world(&src, id, &data, &rules).expect(id).features;
        assert_eq!(data.cargo.worlds.iter().any(|w| w == id), f.cargo, "{id}: Fracht");
        assert_eq!(data.coop.worlds.iter().any(|w| w == id), f.coop, "{id}: Koop");
        assert_eq!(data.festival.worlds.get(id), f.festival.as_ref(), "{id}: Fest");
        assert_eq!(data.hermits.worlds.get(id), f.hermit.as_ref(), "{id}: Einsiedler");
        assert_eq!(data.mounts.worlds.get(id), f.mount.as_ref(), "{id}: Reittier");
        assert_eq!(data.weather.worlds.get(id), f.weather.as_ref(), "{id}: Wetter");
    }
}
