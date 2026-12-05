//! WK2.3: leere Hände ohne Werkzeug (AC-04, B-1245) und Symbol je Tätigkeit (AC-05, B-1254).

use k3c_sim::state::{Job, ResourceNode, Troop, World as SimWorld};
use serde_json::Value;

use super::*;
use crate::actors::new;

const CITIZEN_SPEC: &str = include_str!("../../../../../public/grafik/truppen/bauer.paper.json");
const CITIZEN_RIG: &str = include_str!("../../../../../public/rig/truppen/bauer/rig.json");

fn citizen(hammer: bool, job: Option<Job>) -> Troop {
    Troop {
        kind: "citizen".into(),
        hammer,
        job,
        ..Troop::default()
    }
}

fn job(kind: &str) -> Option<Job> {
    Some(Job {
        r#type: kind.into(),
        ..Job::default()
    })
}

/// AC-04: Der Bürger ohne Werkzeug nutzt die Figur `bauer`; an deren Armen hängt weder in der Spec noch im Rig-Export,
/// den das Spiel zeichnet, etwas außer den Unterarmen.
#[test]
fn buerger_ohne_werkzeug_hat_leere_haende() {
    let d = new(None);
    let cat = d.cat.as_ref().expect("Katalog");
    assert_eq!(cat.troops["peasant"].asset, "truppen/bauer");
    for (name, raw) in [("Spec", CITIZEN_SPEC), ("Rig", CITIZEN_RIG)] {
        let doc: Value = serde_json::from_str(raw).expect("JSON");
        let parts = doc["teile"].as_array().expect("teile");
        let held: Vec<&str> = parts
            .iter()
            .filter(|p| p["eltern"].as_str().is_some_and(|e| e.starts_with("unterarm")))
            .filter_map(|p| p["id"].as_str())
            .collect();
        assert!(held.is_empty(), "{name}: in der Hand: {held:?}");
    }
}

/// Ohne Rig-Export bleibt eine Figur samt ihrer Anzeigen unsichtbar: Bürger und Handwerker haben ihren.
#[test]
fn buerger_und_handwerker_haben_ein_rig() {
    let d = new(None);
    let cat = d.cat.as_ref().expect("Katalog");
    let rigs = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/rig");
    for kind in ["peasant", "craftsman"] {
        let rig = rigs.join(&cat.troops[kind].asset).join("rig.json");
        assert!(rig.is_file(), "{}", rig.display());
    }
}

/// AC-05: Jede Tätigkeit des Handwerkers hat ihr Symbol.
#[test]
fn jede_taetigkeit_hat_ihr_symbol() {
    let w = SimWorld::default();
    let sign = |j: Option<Job>| job_sign(&w, &citizen(true, j));
    assert_eq!(sign(None), Some(Sign::Wait));
    assert_eq!(sign(job("build")), Some(Sign::Build));
    assert_eq!(sign(job("repair")), Some(Sign::Repair));
    assert_eq!(sign(job("fetchBow")), Some(Sign::Icon(BOW_ICON)));
    assert_eq!(sign(job("fetchSword")), Some(Sign::Icon(SWORD_ICON)));
    assert_eq!(sign(job(FETCH_ARMOR)), Some(Sign::Icon(ARMOR_ICON)));
    let carry = Job {
        resource: "stone".into(),
        ..job("carry").unwrap_or_default()
    };
    assert_eq!(sign(Some(carry)), Some(Sign::Icon("icons/icon-stein")));
}

/// AC-05: Beim Sammeln zeigt das Symbol den Rohstoff des Knotens (Holz fällen, Stein, Kupferader).
#[test]
fn sammeln_zeigt_den_rohstoff() {
    let mut w = SimWorld::default();
    for (id, kind) in [(1, "tree"), (2, "rock"), (3, "copperVein")] {
        w.nodes.push(ResourceNode {
            id,
            kind: kind.into(),
            ..ResourceNode::default()
        });
    }
    for (node_id, icon) in [
        (1, "icons/icon-holz"),
        (2, "icons/icon-stein"),
        (3, "icons/icon-kupfer"),
    ] {
        let j = Job {
            node_id,
            ..job("gather").unwrap_or_default()
        };
        let got = job_sign(&w, &citizen(true, Some(j)));
        assert_eq!(got, Some(Sign::Icon(icon)));
        assert!(SIGN_ASSETS.contains(&icon), "{icon} wird nicht geladen");
    }
}

/// Bürger ohne Werkzeug zeigen nur, dass sie eines holen; Landstreicher und Kämpfer nie etwas.
#[test]
fn nur_handwerker_und_werkzeug_holer_haben_ein_symbol() {
    let w = SimWorld::default();
    assert_eq!(job_sign(&w, &citizen(false, None)), None);
    assert_eq!(job_sign(&w, &citizen(false, job("carry"))), None);
    assert_eq!(
        job_sign(&w, &citizen(false, job("fetchHammer"))),
        Some(Sign::Icon(BELT_ICON))
    );
    assert_eq!(job_sign(&w, &citizen(false, job("pickup"))), Some(Sign::Pickup));
    let miner = Troop {
        profession: "miner".into(),
        ..citizen(false, None)
    };
    assert_eq!(job_sign(&w, &miner), Some(Sign::Wait));
    let wild = Troop {
        wild: true,
        ..citizen(true, None)
    };
    assert_eq!(job_sign(&w, &wild), None);
    let archer = Troop {
        kind: "archer".into(),
        ..citizen(true, None)
    };
    assert_eq!(job_sign(&w, &archer), None);
}

/// Gezeichnete Zeichen passen in die Blase, Icons brauchen keine.
#[test]
fn zeichen_passen_in_die_blase() {
    for sign in [Sign::Wait, Sign::Build, Sign::Repair, Sign::Pickup] {
        assert!(!glyph(sign).is_empty(), "{sign:?}");
        for b in glyph(sign) {
            assert!(b.cx.abs() + b.w / 2.0 <= SIGN_SIZE / 2.0, "{sign:?}");
            assert!(b.cy.abs() + b.h / 2.0 <= SIGN_SIZE / 2.0, "{sign:?}");
        }
    }
    assert!(glyph(Sign::Icon(BOW_ICON)).is_empty());
}
