//! NW8.4: Im Gebiet des Endbosses stellt die gemalte Welt keine Deko (Türstöcke, Loren, Galgen), außerhalb bleibt alles.

use k3c_level::types::Entity;

use super::*;

fn world() -> SimWorld {
    let mut wd = SimWorld {
        seed: "gebiet".into(),
        width_units: 800.0,
        ..SimWorld::default()
    };
    wd.biome.id = "mine".into();
    wd.level.entities = vec![Entity {
        kind: "lair".to_string(),
        x: 750.0,
        ..Default::default()
    }];
    wd.portals = vec![100.0];
    wd
}

/// Die Mine reicht vom Förderturm im Levelinneren bis zum Einsturz am Rand; am linken Rand umgekehrt (AC-05).
#[test]
fn das_gebiet_liegt_richtig_herum() {
    let (_, list) = boss_ground::layout("mine").expect("Anordnung");
    let dx = |name: &str| list.iter().find(|p| p.asset.ends_with(name)).expect("Stück").dx;
    let (inside, edge) = (dx("mine-foerderturm"), dx("mine-einsturz"));
    assert!(inside < -10.0 && edge > 10.0, "{inside} {edge}");
    let mut wd = world();
    for (lair, want) in [
        (750.0, (750.0 + inside - 2.0, 750.0 + edge + 2.0)),
        (50.0, (50.0 - edge - 2.0, 50.0 - inside + 2.0)),
    ] {
        wd.level.entities[0].x = lair;
        let (from, to) = boss_ground::span(&wd).expect("Gebiet");
        assert!(
            (from - want.0).abs() < 1e-9 && (to - want.1).abs() < 1e-9,
            "{from} … {to}, {want:?}"
        );
    }
}

#[test]
fn das_gebiet_bleibt_frei_von_deko() {
    let wd = world();
    let (from, to) = boss_ground::span(&wd).expect("Gebiet");
    let (mut plain, mut kept) = (Keep::default(), Keep::default());
    kept.ground = true;
    plain.update(&wd);
    kept.update(&wd);
    let outside = |k: &Keep| -> Vec<f64> { k.places.iter().copied().filter(|x| *x < from || *x > to).collect() };
    assert_eq!(outside(&plain), outside(&kept), "außerhalb unverändert");
    let mut inside = kept.places.clone();
    inside.retain(|x| (from..=to).contains(x));
    assert!(inside.windows(2).all(|w| w[1] - w[0] <= 1.0), "lückenlos");
    assert!(to - inside[inside.len() - 1] <= 1.0);
    // Ein späteres Bild ohne Blätter räumt das Gebiet wieder ab
    kept.ground = false;
    kept.update(&wd);
    assert_eq!(kept.places, plain.places);
}
