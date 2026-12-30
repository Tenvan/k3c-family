//! WK2.3: leere Hände ohne Werkzeug (AC-04, B-1245) und Symbol je Tätigkeit (AC-05, B-1254).

use k3c_sim::state::{Job, ResourceNode, Troop, World as SimWorld};

use super::*;
use crate::actors::new;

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

/// AC-04: Der Bürger ohne Werkzeug und der Handwerker haben je eine eigene gemalte Figur: Dem einen fehlt, was der andere in
/// der Hand hält.
#[test]
fn buerger_und_handwerker_haben_ihr_blatt() {
    let d = new(None);
    let cat = d.cat.as_ref().expect("Katalog");
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik/gemalt");
    for (kind, asset) in [("peasant", "truppen/bauer"), ("craftsman", "truppen/handwerker")] {
        assert_eq!(cat.troops[kind].asset, asset);
        assert!(root.join(asset).join("manifest.json").is_file(), "{asset}");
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

/// B-1431: Der Krieger, der ein Katana holt, trägt das Schwert über dem Kopf; ohne Auftrag trägt er nichts.
#[test]
fn krieger_zum_dojo_zeigt_das_schwert() {
    let w = SimWorld::default();
    let warrior = |job: Option<Job>| Troop {
        kind: "warrior".into(),
        job,
        ..Troop::default()
    };
    assert_eq!(job_sign(&w, &warrior(job(FETCH_KATANA))), Some(Sign::Icon(SWORD_ICON)));
    assert_eq!(job_sign(&w, &warrior(None)), None);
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

/// B-1548: Unterwegs zum Bau trägt der Handwerker den Gürtel, am Platz nichts mehr davon.
#[test]
fn auf_dem_weg_zum_bau_steht_ein_zeichen() {
    let mut w = SimWorld::default();
    w.castle.id = 7;
    w.castle.x = 20.0;
    let build = Job {
        site_id: 7,
        ..job("build").unwrap_or_default()
    };
    let mut t = citizen(true, Some(build));
    t.x = 4.0;
    assert_eq!(job_sign(&w, &t), Some(Sign::Icon(BELT_ICON)));
    t.x = 19.0;
    assert_eq!(job_sign(&w, &t), Some(Sign::Build));
}
