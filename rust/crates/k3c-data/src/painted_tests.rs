//! data/painted/<ebene>.json: Tafeln, Mischung, Bahnen von Sonne und Mond, Fehler mit Datei und Feld.

use serde_json::json;

use super::*;
use crate::painted_tones::ramp;
use crate::testutil::raw;

fn file() -> Painted {
    load(FOREST, &raw(&super::file(FOREST))).expect("forest.json")
}

#[test]
fn datei_laedt_und_mischt_weich() {
    let p = file();
    let (day, night) = (p.at(1.5), p.at(3.5));
    assert!(day.above[1] > night.above[1] * 1.5, "Tag heller als Nacht");
    // kein Sprung zwischen zwei nahen Zeiten, auch nicht über Mitternacht
    for i in 0..400 {
        let u = f64::from(i) / 100.0;
        let (a, b) = (p.at(u), p.at(u + 0.01));
        for r in 0..RAMPS {
            for (x, y) in a.ramps[r].iter().flatten().zip(b.ramps[r].iter().flatten()) {
                assert!((x - y).abs() < 0.05, "Reihe {r} springt bei u = {u}");
            }
        }
    }
    assert_eq!(p.at(0.0), p.at(4.0), "Nacht vor dem Morgengrauen gleich Nacht am Ende");
}

#[test]
fn sonne_und_mond_loesen_sich_ab() {
    let p = file();
    let up = |s: Option<(f64, f64)>| s.is_some_and(|(_, y)| y < 520.0);
    assert!(up(p.light.sun(1.5)) && !up(p.light.moon(1.5)), "mittags nur die Sonne");
    assert!(up(p.light.moon(3.5)) && !up(p.light.sun(3.5)), "nachts nur der Mond");
    assert!(up(p.light.moon(0.05)), "der Mond steht noch im ersten Morgengrauen");
    let (x, y) = p.light.sun(2.34).expect("Abend");
    assert!(
        (x - 1250.0).abs() < 1.0 && (y - 238.0).abs() < 1.0,
        "Abend wie im Vorbild: {x} {y}"
    );
    let (x, y) = p.light.moon(3.55).expect("Nacht");
    assert!(
        (x - 1180.0).abs() < 1.0 && (y - 178.0).abs() < 1.0,
        "Nacht wie im Vorbild: {x} {y}"
    );
}

#[test]
fn farbreihen_verteilen_sich_gleichmaessig() {
    let r = ramp("#000000 #ffffff").expect("Reihe");
    assert_eq!((r[0], r[5]), ([0.0; 3], [1.0; 3]));
    assert!((r[1][0] - 0.2).abs() < 1e-6);
    assert!(ramp("").is_err() && ramp("rot").is_err());
}

/// Der Wald mit einer Änderung im JSON; liefert den Fehler.
fn broken(change: impl FnOnce(&mut Value)) -> String {
    let mut v: Value = serde_json::from_str(&raw(&super::file(FOREST))).expect("forest.json");
    change(&mut v);
    load("cave", &v.to_string()).expect_err("kaputte Datei").to_string()
}

#[test]
fn fehler_nennen_datei_und_feld() {
    type Change = fn(&mut Value);
    let cases: [(Change, &[&str]); 18] = [
        (|v| v["light"]["from"] = json!("top"), &["light.from"]),
        (|v| v["rows"]["near"][1]["soft"] = json!(60), &["rows.near[1]", "soft"]),
        (|v| v["keys"][0][1] = json!("nacht"), &["keys", "nacht"]),
        (
            |v| v["tones"]["day"]["ramps"]["leaf"] = json!(""),
            &["tones.day", "leaf"],
        ),
        (|v| v["far"][4]["ramp"] = json!("berg"), &["far[4].ramp", "berg"]),
        (
            |v| v["rows"]["mid"][5]["art"] = json!("laub"),
            &["rows.mid[5].art", "laub"],
        ),
        (
            |v| v["rows"]["near"][1]["kind"] = json!("reihe"),
            &["rows.near[1].kind", "reihe"],
        ),
        (|v| v["ground"][0]["hoehe"] = json!(3), &["ground[0]", "hoehe"]),
        (|v| v["rows"]["path"][5]["step"] = json!(0), &["rows.path[5].step"]),
        (
            |v| v["rows"]["path"][5]["family"] = json!("farn"),
            &["rows.path[5]", "gruppe/name"],
        ),
        (|v| v["light"]["kind"] = json!("sonne"), &["light.kind", "sonne"]),
        (|v| v["light"]["kind"] = json!("loch"), &["light.sun"]),
        (|v| v["far"] = json!([]), &["far", "leer"]),
        (|v| v["rows"]["near"] = json!([]), &["rows.near", "leer"]),
        (|v| v["ground"] = json!([]), &["ground", "leer"]),
        (|v| v["trees"] = json!(false), &["rows.mid[1].kind"]),
        (|v| v["shade"]["from"] = json!("openings"), &["shade.from"]),
        (
            |v| v["waterLook"] = json!({ "calm": 0.5, "clear": 0.5 }),
            &["waterLook", "clear", "river.look"],
        ),
    ];
    for (i, (change, want)) in cases.into_iter().enumerate() {
        let e = broken(change);
        assert!(e.starts_with("data/painted/cave.json: "), "Fall {i}: {e}");
        for w in want {
            assert!(e.contains(w), "Fall {i}: {w:?} fehlt in {e}");
        }
    }
}

/// Der Puls einer Quelle blitzt nie öfter als dreimal je Sekunde und bleibt in seiner Tiefe.
#[test]
fn puls_ist_begrenzt() {
    let mut l = Light {
        kind: LightKind::Far,
        pulse: [0.4, 0.2],
        ..Light::default()
    };
    assert!(l.check().is_err_and(|e| e.contains("light.pulse")));
    l.pulse[1] = 2.5;
    assert_eq!(l.check(), Ok(()));
    let beats: Vec<f32> = (0..100).map(|i| l.beat(f64::from(i) * 0.1)).collect();
    assert!(beats.iter().all(|b| (0.599..=1.0).contains(b)));
    assert!(beats.iter().any(|b| *b < 0.61) && beats[0] > 0.99);
}

/// Die Welle hat dieselbe Dauer wie der Puls, kommt weiter rechts später an und springt nirgends.
#[test]
fn welle_wandert_nach_rechts() {
    let l = Light {
        pulse: [0.4, 3.0],
        ..Light::default()
    };
    for i in 0..60 {
        let t = f64::from(i) * 0.1;
        assert!((l.wave(t + 0.75, 0.25) - l.beat(t)).abs() < 1e-4, "ein Viertel später");
        assert!((l.wave(t, -2.0) - l.beat(t)).abs() < 1e-4, "ganze Längen gleich");
        assert!((l.wave(t, 0.3) - l.wave(t + 1.0 / 60.0, 0.3)).abs() < 0.02, "weich");
    }
}

/// Orte liegen auf der Spielebene hinter dem Weg, mit Chunk-Art und Schicht; außerhalb von `places` gibt es sie nicht.
#[test]
fn orte_kennen_ihre_chunk_art() {
    let with = |chunk: &str, row: Value| {
        let mut v: Value = serde_json::from_str(&raw(&super::file("cave"))).expect("cave.json");
        v["places"] = json!({ chunk: [row] });
        load("cave", &v.to_string()).map_err(|e| e.to_string())
    };
    let good = json!({ "kind": "place", "piece": "hoehle/abgrund", "art": "bank", "glow": "welle",
        "lamp": { "color": "#ffffff", "radius": 100, "k": 0.5 } });
    let p = with("chasm", good.clone()).expect("Ort");
    let r = &p.places["chasm"][0];
    assert_eq!(
        (r.chunk.as_str(), r.stage(), r.glow),
        ("chasm", Stage::Near, Glow::Wave)
    );
    let cases = [
        ("y", json!(700)),
        ("scroll", json!(0.5)),
        ("kind", json!("one")),
        ("from", json!("bottom")),
        ("list", json!("front")),
        ("open", json!([0, 200, 500])),
    ];
    for (field, value) in cases {
        let mut row = good.clone();
        row[field] = value;
        if matches!(field, "scroll" | "kind") {
            row.as_object_mut().expect("Zeile").remove("lamp");
        }
        let e = with("chasm", row).expect_err(field);
        assert!(e.contains("places.chasm[0]") && e.contains(field), "{field}: {e}");
    }
    let e = broken(|v| v["rows"]["near"][0]["list"] = json!("mid"));
    assert!(e.contains("rows.near[0]") && e.contains("list"), "{e}");
}

/// Ohne Angabe fließt das Wasser wie im Wald; Werte außerhalb der Spanne lehnt der Leser ab.
#[test]
fn wasser_hat_grenzen() {
    assert_eq!(
        file().water_look,
        WaterLook {
            calm: 0.0,
            sparkle: 1.0,
            path: 1.0,
            rings: 0.0,
            clear: 0.0,
        }
    );
    assert!(broken(|v| v["waterLook"] = json!({ "calm": 1.5 })).contains("waterLook"));
    assert!(broken(|v| v["waterLook"] = json!({ "ruhe": 1 })).contains("ruhe"));
}

#[test]
fn stuecke_stehen_mit_vollem_namen_in_der_liste() {
    let l = file().pieces();
    for want in [
        "landschaft/burg",
        "landschaft/krone-",
        "landschaft/fussgras-",
        "landschaft/blumen-blueten",
        "landschaft/wasser-striche",
    ] {
        assert!(l.iter().any(|n| n == want), "{want} fehlt in {l:?}");
    }
    assert!(l.is_sorted());
}

/// Jede Ebene und Welt, die es als Datei gibt, lädt, ist eingebettet und steht in ihrer Liste; die Oberwelt ist die erste.
#[test]
fn alle_ebenen_laden() {
    let mut found = Vec::new();
    for e in std::fs::read_dir(crate::testutil::data_dir().join("painted")).expect("data/painted") {
        let name = e.expect("Eintrag").file_name().into_string().expect("Name");
        let level = name.strip_suffix(".json").expect("nur JSON");
        load(level, &raw(&super::file(level))).unwrap_or_else(|e| panic!("{e}"));
        let inside = crate::Source::Embedded.read(&super::file(level));
        assert_eq!(inside.expect("eingebettet"), raw(&super::file(level)));
        found.push(level.to_string());
    }
    let mut listed: Vec<String> = PAINTED_LEVELS
        .iter()
        .chain(&WORLD_SURFACES)
        .map(|l| (*l).to_string())
        .collect();
    found.sort();
    listed.sort();
    assert_eq!(
        found, listed,
        "Dateien unter data/painted, PAINTED_LEVELS und WORLD_SURFACES"
    );
    assert_eq!(PAINTED_LEVELS[0], FOREST);
    assert!(is_level("cave") && !is_level("mond") && !is_level("nil"));
}

/// B-1417: Nur die Oberwelt einer Welt mit eigener Landschaft hat ihre Tabelle; darunter und im Königswald gilt die der Ebene.
#[test]
fn eigene_oberwelt_gilt_nur_oben() {
    for w in WORLD_SURFACES {
        assert_eq!([sheet_of(FOREST, w), sheet_of("cave", w)], [w, "cave"]);
        let own = load(w, &raw(&super::file(w))).unwrap_or_else(|e| panic!("{e}"));
        assert!(
            own.trees && own.light == file().light,
            "{w}: gleiche Sonne, eigene Farben"
        );
        assert_ne!(own.at(1.5), file().at(1.5), "{w}");
    }
    assert_eq!([sheet_of(FOREST, "standard"), sheet_of(FOREST, "")], [FOREST; 2]);
}

/// Die Farbtafeln und Bahnen des Walds sind seit der Teilung in Ebenen unverändert (B-1346): Prüfsumme vom Stand davor.
#[test]
fn tafeln_des_walds_sind_unveraendert() {
    let p = file();
    let mut sum = 0xcbf2_9ce4_8422_2325_u64;
    let mut add = |s: String| {
        for b in s.bytes() {
            sum = (sum ^ u64::from(b)).wrapping_mul(0x100_0000_01b3);
        }
    };
    for i in 0..=400 {
        let u = f64::from(i) / 100.0;
        add(format!("{:?} {:.6?} {:.6?}", p.at(u), p.light.sun(u), p.light.moon(u)));
    }
    assert_eq!(sum, 9_817_614_986_869_012_415);
}

/// Braunes Fell und weinrote Mäntel leben vom Rot im Umgebungslicht. Ist es fast nur blau, stehen die Figuren schwarz im
/// Bild (Kristallhöhle, S388); die blaueste Stunde des Walds bleibt gerade darüber.
#[test]
fn figurenlicht_laesst_fell_und_mantel_lesen() {
    for level in PAINTED_LEVELS.into_iter().chain(WORLD_SURFACES) {
        let p = load(level, &raw(&super::file(level))).unwrap_or_else(|e| panic!("{e}"));
        for i in 0..=100 {
            let c = p.at(f64::from(i) / 25.0);
            let (red, blue) = (c.above[0] + c.below[0], c.above[2] + c.below[2]);
            assert!(red > 0.5 * blue, "{level} zur Zeit {i}/25: Rot {red} gegen Blau {blue}");
        }
    }
}
