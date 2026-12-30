//! Stellwerte aus data/sounds.json › mischung: gültig, vollständig, und jeder Unsinn nennt seinen Schlüssel.

use serde_json::{Value, json};

use super::super::register::{Register, parse_register};
use super::super::testutil::{data_dir, real_register};

/// Das echte Register mit `value` an der Stelle `path` unter `mischung` (`null` = Schlüssel entfernt).
fn with(path: &str, value: Value) -> Result<Register, String> {
    let raw = std::fs::read(data_dir().join("sounds.json")).expect("sounds.json");
    let mut file: Value = serde_json::from_slice(&raw).expect("sounds.json lesbar");
    let (parent, key) = path.rsplit_once('/').unwrap_or(("", path));
    let at = if parent.is_empty() {
        "/mischung".into()
    } else {
        format!("/mischung/{parent}")
    };
    let map = file.pointer_mut(&at).and_then(Value::as_object_mut).expect("Abschnitt");
    assert!(map.contains_key(key), "{path}: gibt es nicht");
    if value.is_null() {
        map.remove(key);
    } else {
        map.insert(key.to_string(), value);
    }
    parse_register(file.to_string().as_bytes(), br#"{"skills":{}}"#)
}

#[test]
fn wrong_values_name_their_key() {
    let cases = [
        ("effekte", json!(0), "effekte"),
        ("musik", json!(1.2), "musik"),
        ("umgebung", json!(1.5), "umgebung"),
        ("duckPegel", json!(1), "duckPegel"),
        ("duckAnstieg", json!(0), "Ducking-Zeiten"),
        ("landschaft/wind", json!(-0.1), "wind"),
        ("landschaft/fluss/abend", json!(7.5), "fluss.abend"),
        ("landschaft/galopp/pegel", json!(2), "galopp.pegel"),
        ("landschaft/waldDicht", json!(0), "waldDicht"),
        ("landschaft/fackelReichweite", json!(-1), "fackelReichweite"),
        ("landschaft/gleitenHufe", json!(0), "gleitenHufe"),
        ("landschaft/trab/ab", json!(9), "Gangarten"),
        ("landschaft/schritt/ab", json!(1), "Gangarten"),
        ("uebergaenge/tageszeit/aus", json!(-1), "tageszeit"),
        ("uebergaenge/kampf/ein", json!(-2.7), "kampf"),
        ("uebergaenge/kampfNach", json!(25), "kampfNach"),
        ("uebergaenge/rueckkehrNach", json!(0), "rueckkehrNach"),
        ("uebergaenge/hornHoerbarAb", json!(3), "hornHoerbarAb"),
        ("kampf/pegel", json!(1.1), "pegel"),
        ("kampf/erholung", json!(0), "erholung"),
        ("landschaft/tiefe/teppich", json!(1.5), "tiefe.teppich"),
        ("landschaft/tiefe/gleiten", json!(0), "tiefe.gleiten"),
        ("uebergaenge/ebene/ein", json!(-1), "ebene"),
        ("raeume/mine/anteil", json!(2), "mine: anteil"),
        ("raeume/cave/hufe", json!(1.5), "cave: hufe"),
        ("raeume/crystal/nachhall", json!(0), "crystal: nachhall"),
        // fehlende Schlüssel und Abschnitte
        ("kampf/folge", Value::Null, "folge"),
        ("landschaft", Value::Null, "landschaft"),
        ("uebergaenge", Value::Null, "uebergaenge"),
        ("landschaft/kauz", Value::Null, "kauz"),
        ("raeume/cave", Value::Null, "cave fehlt"),
        ("raeume/mine/hufe", Value::Null, "hufe"),
        ("uebergaenge/menue/pause", Value::Null, "pause"),
    ];
    for (path, value, want) in cases {
        let e = with(path, value.clone()).expect_err(path);
        assert!(
            e.starts_with("❌ data/sounds.json") && e.contains(want),
            "{path} = {value}: {e}"
        );
    }
}

// Fehlt `aus`, klingt das alte Stück von selbst zu Ende (Rückkehr nach der Entwarnung).
#[test]
fn missing_fade_out_means_to_the_end() {
    let t = real_register().times;
    assert_eq!(t.back.out, f64::INFINITY);
    assert!(
        t.daytime.out.is_finite() && t.daytime.wait < t.daytime.out,
        "kein Loch in der Musik"
    );
}

// Die Hufe wechseln die Gangart, wenn es das gemalte Pferd tut.
#[test]
fn gaits_match_the_painted_horse() {
    let l = real_register().landscape.expect("Abschnitt landschaft");
    let painted = concat!(include_str!("../actors/painted.rs"), include_str!("../art/arms.rs"));
    for (name, from) in [("TROT_FROM", l.trot.from), ("GALLOP_FROM", l.gallop.from)] {
        let line = format!("const {name}: f64 = {from:?};");
        assert!(
            painted.contains(&line),
            "actors/painted.rs und art/arms.rs ohne `{line}`"
        );
    }
}
