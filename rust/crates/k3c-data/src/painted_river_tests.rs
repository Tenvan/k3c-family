//! Eigener Fluss je Tiefe (B-1413): Jede hat Ufer und Wasserwerte für sich, der Wald keinen, und Fehler nennen ihre Stelle.

use serde_json::{Value, json};

use super::super::{FOREST, Painted, file, load};
use crate::testutil::raw;

const DEPTHS: [&str; 4] = ["cave", "mine", "ironhold", "crystal"];

fn level(name: &str) -> Painted {
    load(name, &raw(&file(name))).unwrap_or_else(|e| panic!("{e}"))
}

/// B-1413/AC-01: eigenes Ufer und eigene Wasserwerte, von allen anderen Tiefen und vom Wald verschieden.
#[test]
fn jede_tiefe_hat_ihr_eigenes_ufer_und_wasser() {
    let forest = level(FOREST);
    assert!(
        forest.river.is_none() && forest.flowing().is_none(),
        "der Wald behält seinen Fluss"
    );
    let mut seen = vec![(forest.rows.ground[0].names(), forest.at(1.5).water, forest.water_look)];
    for name in DEPTHS {
        let base = level(name);
        let own = base.flowing().unwrap_or_else(|| panic!("{name} ohne eigenen Fluss"));
        let shore = own.rows.ground[0].names();
        for (s, w, l) in &seen {
            assert!(*s != shore && *w != own.at(1.5).water && *l != own.water_look, "{name}");
        }
        assert!(own.water_look.calm > 0.0, "{name}: unter Tage steht das Wasser ruhiger");
        assert_ne!(own.rows.ground, base.rows.ground, "{name}: Ufer getauscht");
        seen.push((shore, own.at(1.5).water, own.water_look));
    }
}

/// Der Fluss tauscht nur Wasser und Ufer, alles andere bleibt; der Lader bekommt entweder seine Stücke oder die alten.
#[test]
fn fluss_tauscht_nur_wasser_und_ufer() {
    for name in DEPTHS {
        let (base, own) = (level(name), level(name).flowing().expect(name));
        assert_eq!(own.rows.front, base.rows.front, "{name}");
        assert_eq!((&own.places, &own.light), (&base.places, &base.light), "{name}");
        for u in [0.5, 1.5, 2.5, 3.5] {
            let (mut a, b) = (own.at(u), base.at(u));
            (a.water, a.k.water_k, a.glint) = (b.water, b.k.water_k, b.glint);
            assert_eq!(a, b, "{name} bei {u}");
        }
        let (list, without) = (own.pieces(), base.pieces());
        for n in own.rows.under.iter().chain(&own.rows.ground).flat_map(|r| r.names()) {
            assert!(list.contains(&n), "{name}: {n}");
        }
        // Die Kristallhöhle behält ihr Ufer und legt nur Grund und Lichtnetz darunter
        let old = base.rows.ground[0].names();
        assert!(old.iter().all(|n| without.contains(n)), "{name}: {old:?}");
        assert_eq!(
            old.iter().any(|n| list.contains(n)),
            name == "crystal",
            "{name}: {old:?}"
        );
        assert!(
            !without.iter().any(|n| n.starts_with("fluss-")),
            "{name}: nur mit dem Fluss"
        );
    }
}

/// Die Kristallhöhle mit einer Änderung am Fluss; liefert den Fehler.
fn broken(change: impl FnOnce(&mut Value)) -> String {
    let mut v: Value = serde_json::from_str(&raw(&file("crystal"))).expect("crystal.json");
    change(&mut v["river"]);
    load("crystal", &v.to_string()).expect_err("kaputter Fluss").to_string()
}

#[test]
fn fehler_nennen_die_stelle_im_fluss() {
    type Change = fn(&mut Value);
    let cases: [(&str, Change); 11] = [
        ("Tafel mittag gibt es", |r| {
            r["tones"]["mittag"] = r["tones"]["fest"].clone()
        }),
        ("Tafel fest fehlt", |r| r["tones"] = json!({})),
        ("river.look: waterLook: rings", |r| r["look"]["rings"] = json!(1.5)),
        ("brauchen calm", |r| r["look"]["calm"] = json!(0.0)),
        ("river.ground: die Liste", |r| r["ground"] = json!([])),
        ("gehören zusammen", |r| r["under"] = json!([])),
        ("gehören zusammen", |r| r["look"]["clear"] = json!(0.0)),
        ("river.ground[0].kind: Moon passt nicht", |r| {
            r["ground"][0] = json!({ "kind": "moon", "piece": "landschaft/mond" })
        }),
        ("river.under[0].kind: Crown passt nicht", |r| {
            r["under"][0] = json!({ "kind": "crown", "family": "landschaft/krone" })
        }),
        ("river.under[0].kind: Place passt nicht", |r| {
            r["under"][0] = json!({ "kind": "place", "piece": "kristall/ader" })
        }),
        ("river.under[0].lamp", |r| {
            let lamp = json!({ "color": "#ffffff", "radius": 90, "k": 0.4 });
            r["under"][0] = json!({ "kind": "scatter", "family": "a/b", "step": 90, "lamp": lamp })
        }),
    ];
    for (want, change) in cases {
        let e = broken(change);
        assert!(e.contains(want) && e.contains("crystal"), "{want}: {e}");
    }
}
