//! LA1.7 (B-1160, B-1175): Burgbereich geschlossen, jede Platzart mit Bild; Höhe der Mauer je Stufe.

use std::path::Path;

use k3c_data::look::{GO, K2C, with_profile};
use k3c_sim::state::Site;

use super::buildings::{BackWall, back_walls, site_look};

fn wall(id: i64, x: f64, level: i64, state: &str) -> Site {
    Site {
        id,
        kind: "wall".to_string(),
        x,
        level,
        state: state.to_string(),
        ..Default::default()
    }
}

fn run(sites: &[Site]) -> Vec<BackWall> {
    back_walls(Vec::new(), &mut Vec::new(), sites, 500.0)
}

/// B-1175: Zwischen den innersten Mauern beider Seiten steht im Burgbereich eine Mauer (nur Profil k2c, beide gebaut).
#[test]
fn burgbereich_ist_geschlossen() {
    let both = [wall(1, 460.0, 2, "built"), wall(2, 540.0, 1, "built")];
    let center = BackWall {
        id: 2,
        from: 460.0,
        to: 540.0,
        stage: 1,
    };
    with_profile(K2C, || {
        assert_eq!(run(&both), vec![center], "innere Mauern links und rechts verbunden");
        let more = [
            both[0].clone(),
            both[1].clone(),
            wall(3, 420.0, 2, "built"),
            wall(4, 580.0, 2, "built"),
        ];
        let got = run(&more);
        assert!(
            got.contains(&center) && got.len() == 3,
            "{got:?}: Burgbereich plus beide Außenabschnitte"
        );
        assert!(
            run(&[wall(1, 460.0, 1, "built"), wall(2, 540.0, 1, "unpaid")]).is_empty(),
            "rechts nicht gebaut"
        );
        assert!(run(&[wall(1, 460.0, 1, "built")]).is_empty(), "nur eine Seite");
    });
    with_profile(GO, || assert!(run(&both).is_empty(), "Profil go wie Go"));
}

/// B-1160: Jede Platzart des Hubs hat im gebauten Zustand ein Bild.
#[test]
fn jede_platzart_im_hub_hat_ein_bild() {
    let hub: serde_json::Value = serde_json::from_slice(
        &std::fs::read(Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/hub.json")).unwrap(),
    )
    .unwrap();
    let mut kinds: Vec<String> = ["wall", "tower", "nursery", "ship"]
        .iter()
        .map(|s| (*s).to_string())
        .collect();
    for key in ["sites", "islandSites"] {
        for s in hub[key].as_array().unwrap() {
            kinds.push(s["kind"].as_str().unwrap().to_string());
        }
    }
    for k in kinds {
        assert!(site_look(&k, "built", 1).ok(), "{k}: gebaut ohne Bild");
    }
}

/// WL1.4 (B-1213) AC-03: Höhe der Mauer je Ausbaustufe von halb (Zaun) bis voll (Kristall), gleichmäßig aufgeteilt.
#[test]
fn mauerhoehe_waechst_mit_der_stufe() {
    use super::buildings::wall_height;
    let got: Vec<f64> = (1..=5).map(wall_height).collect();
    assert_eq!(got, [0.5, 0.625, 0.75, 0.875, 1.0]);
    assert_eq!(wall_height(0), 1.0, "ohne Stufe volle Höhe");
    assert_eq!(wall_height(9), 1.0, "über Stufe 5 volle Höhe");
}
