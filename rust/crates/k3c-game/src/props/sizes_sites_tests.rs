//! B-1147: Schiff-Gerüst und Überdeckung der Bauplätze im Hub (Größenstufen aus data/sizes.json).

use k3c_data::Source;
use k3c_data::look::{GO, K2C, with_profile};
use k3c_data::sizes::{self, Sizes};

use super::buildings::{HUB_SCAFFOLD, Look, hub_look_of, scaffold_look, site_look};
use super::plan::Sheets;

fn table() -> Sizes {
    sizes::from_source(&Source::Embedded).unwrap()
}

#[test]
fn schiff_hat_eigenes_geruest_die_anderen_geruest_6() {
    with_profile(K2C, || {
        assert_eq!(scaffold_look("ship").asset, "gebaeude-paper/geruest-schiff");
        for k in [
            "workshop", "bowyer", "storage", "barracks", "tavern", "healer", "smithy", "armory",
        ] {
            assert_eq!(scaffold_look(k).asset, "gebaeude-paper/geruest-6", "{k}");
        }
    });
    with_profile(GO, || {
        assert_eq!(scaffold_look("ship").asset, "gebaeude-paper/geruest-6")
    });
}

#[test]
fn geruest_schiff_zwischen_2_5_und_3_2_m() {
    let t = table();
    let m = t
        .target_px("gebaeude-paper/geruest-schiff")
        .expect("geruest-schiff in sizes.json")
        / t.reference_px;
    assert!((2.5..=3.2).contains(&m), "{m} M");
}

/// Die Burg jeder Hub-Stufe und ihr Gerüst überdecken kein Nachbargebäude; Treppen stehen fest und zählen nicht
/// (`k3c_data::hub_layout`).
#[test]
fn burg_ueberdeckt_kein_nachbargebaeude() {
    let hub = k3c_data::load_game(&Source::Embedded).unwrap().hub;
    let sites: Vec<_> = hub.sites.iter().filter(|s| !s.kind.starts_with("stairs")).collect();
    let mut looks: Vec<Look> = (1..=5)
        .map(|lv| hub_look_of(lv, 3, "").main)
        .chain([HUB_SCAFFOLD])
        .collect();
    let castles = looks.len();
    looks.extend(sites.iter().map(|s| site_look(&s.kind, "built", 5)));
    let ids: Vec<&str> = looks.iter().map(|l| l.asset).collect();
    let Some(art) = crate::art::dry::sheets(&ids) else {
        return;
    };
    let half = |l: &Look| art.size_of(l.asset, l.anim).expect(l.asset).0 / 2.0;
    for castle in &looks[..castles] {
        for (s, l) in sites.iter().zip(&looks[castles..]) {
            let gap = s.offset_units.abs() - half(l) - half(castle);
            assert!(gap >= 0.0, "{castle:?} überdeckt {} um {:.2} Units", s.kind, -gap);
        }
    }
}
