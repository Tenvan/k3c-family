//! Port von `native/k3c-game/world/light_test.go`: Tageslicht und Plätze der Fackeln.

use std::collections::BTreeMap;
use std::path::Path;

use k3c_sim::state::{Site, World as SimWorld};
use serde::Deserialize;

use super::*;
use crate::world::testutil::cycle;

/// AC-03: Am Tag hell, die Dämmerung fällt und das Morgengrauen steigt linear, die Nacht und Unbekanntes sind dunkel.
#[test]
fn tageslicht_je_phase() {
    for (phase, at, want) in [
        ("day", 0.5, 1.0),
        ("dusk", 0.25, 0.75),
        ("dusk", 0.5, 0.5),
        ("night", 0.95, 0.0),
        ("dawn", 0.0, 0.0),
        ("dawn", 0.5, 0.5),
        ("eclipse", 0.5, 0.0),
    ] {
        let got = daylight(&cycle(phase, at));
        assert!((got - want).abs() < 1e-9, "{phase} {at}: {got}, erwartet {want}");
    }
}

#[derive(Deserialize)]
struct TorchCase {
    #[serde(rename = "hubX")]
    hub_x: f64,
    #[serde(rename = "offsets")]
    offsets: BTreeMap<String, Vec<f64>>,
    #[serde(rename = "sites")]
    sites: Vec<Site>,
    #[serde(rename = "torches")]
    torches: Vec<f64>,
}

/// Fackeln stehen wie in der Simulation (testdata/torches.json): Jeder Ort hat seine Fackel, gebaute Plätze ohne Fackel nicht.
#[test]
fn torches_like_sim() {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../testdata/torches.json");
    let raw = std::fs::read_to_string(path).unwrap();
    let tc: TorchCase = serde_json::from_str(&raw).unwrap();
    let d = LightData {
        torches: tc.offsets.clone(),
    };
    let w = SimWorld {
        hub_x: tc.hub_x,
        hub_level: 2,
        sites: tc.sites,
        ..SimWorld::default()
    };
    let got = torch_xs_of(&d, &w);
    assert_eq!(got, tc.torches, "Fackeln {got:?}, erwartet {:?}", tc.torches);
    let real = load_light();
    let got = torch_xs_of(&real, &w);
    let want = k3c_sim::state::torches::torch_xs_of(&w, &real.torches);
    assert_eq!(got, want, "mit data/light.json: {got:?}, Simulation {want:?}");
}

/// torchXsOf sammelt die Fackel-Orte wie drawTorches (nur für den Test).
fn torch_xs_of(d: &LightData, w: &SimWorld) -> Vec<f64> {
    let mut out = Vec::new();
    for s in &w.sites {
        if s.state != "built" {
            continue;
        }
        for o in d.torches.get(&s.kind).into_iter().flatten() {
            out.push(s.x + torch_side(s.x, w.hub_x) * o);
        }
    }
    out
}

/// LA1.8 (B-1161): Jedes gebaute Hub-Gebäude trägt seine Fackeln, ein zerstörtes keine.
#[test]
fn alle_hub_gebaeude_haben_fackelplaetze() {
    let light = load_light();
    // Hub-Gebäude mit Grafik (props::HUB_BUILDINGS; world importiert props nicht)
    for kind in [
        "workshop", "bowyer", "armory", "storage", "nursery", "barracks", "tavern", "healer", "smithy",
    ] {
        let torches = |state: &str| {
            let w = SimWorld {
                sites: vec![Site {
                    x: 36.0,
                    kind: kind.into(),
                    state: state.into(),
                    ..Site::default()
                }],
                ..SimWorld::default()
            };
            let mut n = 0;
            light.for_each_torch_at(&w, |_, _, of| n += usize::from(of == kind));
            n
        };
        let want = light.torches.get(kind).map_or(0, Vec::len);
        assert!(want > 0, "{kind}: keine Fackelplätze in data/light.json");
        assert_eq!(torches("built"), want, "{kind}: gebaut");
        assert_eq!(torches("ruin"), 0, "{kind}: zerstört");
    }
}
