//! B-1418: Jeder besondere Bau hat Bild, Baustelle und Schaden, und sein Zustand ist zu sehen, auch mit zwei Königen.

use k3c_sim::state::Troop;

use super::super::buildings::{scaffold_look, site_look};
use super::*;

const ALL: [&str; 8] = [
    SPHINX,
    NILE_GAUGE,
    SUN_TEMPLE,
    DRUM_TOWER,
    TEA_HOUSE,
    SWORD_STONE,
    ROUND_TABLE,
    WIZARD_TOWER,
];

fn at(phase: &str) -> World {
    let mut w = World::default();
    (w.cycle.phase, w.cycle.day) = (phase.into(), 3);
    w
}

fn anims(w: &World, kind: &str) -> Vec<&'static str> {
    parts(w, kind).iter().map(|(l, _)| l.anim).collect()
}

#[test]
fn jeder_bau_hat_haus_baustelle_und_schaden() {
    for kind in ALL {
        let s = sheets(kind).expect(kind);
        assert_eq!(site_look(kind, "built", 1), Look::new(s.house, "stand"), "{kind}");
        assert!(!site_look(kind, "unpaid", 1).ok(), "{kind}");
        assert_eq!(scaffold_look(kind).asset, s.scaffold, "{kind}");
        assert!(s.cracks[2].ends_with("-3"), "{kind}");
    }
    assert!(sheets("tavern").is_none());
}

#[test]
fn sphinx_wacht_nur_bis_sie_gebruellt_hat() {
    assert!(anims(&at("day"), SPHINX).is_empty());
    let mut w = at("night");
    assert_eq!(anims(&w, SPHINX), ["stand"]);
    w.special.sphinx_night = 3;
    assert!(anims(&w, SPHINX).is_empty());
}

#[test]
fn ladung_des_sonnentempels_ist_die_deckkraft() {
    let mut w = at("day");
    assert!(parts(&w, SUN_TEMPLE).is_empty(), "leer leuchtet nichts");
    w.special.sun = 0.5;
    assert!((parts(&w, SUN_TEMPLE)[0].1 - 0.5).abs() < 1e-6);
}

#[test]
fn pegel_steigt_mit_der_nahen_flut() {
    assert_eq!(
        [None, Some(0), Some(2), Some(40)].map(water),
        ["leer", "n0", "n2", "n6"]
    );
    let mut w = at("day");
    w.special.rich_harvest = true;
    assert_eq!(anims(&w, NILE_GAUGE), ["leer", "stand"]);
}

#[test]
fn trommel_zeigt_seite_und_pause() {
    let mut w = at("night");
    assert!(anims(&w, DRUM_TOWER).is_empty());
    (w.special.drum_side, w.special.drum_left) = (-1.0, 4.0);
    assert_eq!(anims(&w, DRUM_TOWER), ["stand", "links"]);
    w.special.drum_side = 1.0;
    assert_eq!(anims(&w, DRUM_TOWER), ["stand", "rechts"]);
    (w.special.drum_left, w.special.drum_wait) = (0.0, 9.0);
    assert_eq!(parts(&w, DRUM_TOWER)[0].0.asset, "objekte/trommelturm-ruhe");
}

#[test]
fn gast_ritter_und_fernrohr() {
    let mut w = at("dusk");
    assert!(anims(&w, TEA_HOUSE).is_empty());
    assert!(anims(&w, ROUND_TABLE).is_empty());
    assert_eq!(anims(&w, WIZARD_TOWER), ["stand"]);
    (w.special.guest, w.special.omen) = (true, Some(-1.0));
    let knight = Troop {
        hero: ROUND_TABLE.into(),
        ..Troop::default()
    };
    w.troops = vec![knight.clone(), knight];
    w.special.heroes_elsewhere = [5, 1];
    assert_eq!(anims(&w, TEA_HOUSE), ["stand"]);
    assert_eq!(anims(&w, ROUND_TABLE), ["n3"], "auch die Ritter anderer Stufen");
    assert_eq!(anims(&w, WIZARD_TOWER), ["links"]);
    w.special.omen = Some(1.0);
    assert_eq!(anims(&w, WIZARD_TOWER), ["rechts"]);
}

/// Der Wasserstand zählt wie die Tafel: In der Nacht ist die laufende Flut da oder die nächste frühestens morgen.
#[test]
fn nilpegel_steht_nachts_nur_bei_flut_ganz_oben() {
    use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase, WeatherState};
    let mut w = at("day");
    w.special.flood_in = Some(0);
    assert_eq!(anims(&w, NILE_GAUGE), ["n0"]);
    w.cycle.phase = "night".into();
    assert_eq!(anims(&w, NILE_GAUGE), ["n1"], "0 zählt nachts ab morgen");
    w.special.flood_in = Some(4);
    assert_eq!(anims(&w, NILE_GAUGE), ["n5"]);
    w.weather = Some(WeatherState {
        kind: WeatherKind::Flut,
        phase: WeatherPhase::Active,
    });
    assert_eq!(anims(&w, NILE_GAUGE), ["n0"]);
}
