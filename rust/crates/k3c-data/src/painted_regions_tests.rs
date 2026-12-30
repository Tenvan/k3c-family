//! Gegenden in den Tabellen: Fehler nennen ihr Feld, Stimmungen mischen sich ohne Sprung.

use super::*;

fn region(name: &str) -> Region {
    Region {
        name: name.into(),
        mood: Mood::default(),
        home: false,
    }
}

#[test]
fn fehler_nennen_das_feld() {
    assert!(check(&[]).is_ok() && check(&[region("a"), region("b")]).is_ok());
    assert!(check(&[region("a")]).is_err(), "eine Gegend allein ist keine");
    assert!(
        check(&[region("a"), region("a")])
            .unwrap_err()
            .contains("regions[1].name")
    );
    let home = |name: &str| Region {
        home: true,
        ..region(name)
    };
    assert!(check(&[region("a"), home("b")]).is_ok());
    assert!(check(&[home("a"), home("b")]).unwrap_err().contains("home"));
    let mut wild = region("b");
    wild.mood.far = [9.0; 3];
    assert!(check(&[region("a"), wild]).unwrap_err().contains("regions[1].mood"));
}

#[test]
fn zeilen_kennen_ihre_gegend() {
    let all = [region("a"), region("b")];
    let row = |names: &[&str], scroll: f32| Row {
        kind: Kind::Strip,
        scroll,
        regions: names.iter().map(|n| (*n).to_string()).collect(),
        ..Row::default()
    };
    let mut rows = [row(&[], 1.0), row(&["b"], 0.2), row(&["a", "b"], 0.2)];
    assign("far", &mut rows, &all).unwrap();
    assert_eq!(rows.each_ref().map(|r| r.mask), [0, 2, 3]);
    let lost = assign("far", &mut [row(&["c"], 0.2)], &all).unwrap_err();
    assert!(lost.contains("far[0].regions") && lost.contains("\"c\""), "{lost}");
    assert!(
        assign("far", &mut [row(&["a"], 0.9)], &all).is_err(),
        "schnelles Panorama blendet nicht über"
    );
}

#[test]
fn stimmung_mischt_und_laesst_neutral_alles_stehen() {
    let (one, mut dark) = (Mood::default(), Mood::default());
    dark.far = [0.5; 3];
    assert_eq!(one.mix(&dark, 0.0), one);
    assert_eq!(one.mix(&dark, 1.0), dark);
    assert!((one.mix(&dark, 0.5).far[0] - 0.75).abs() < 1e-6);
    let p = crate::painted_tables::table("cave").expect("Höhle").at(1.5);
    let mut same = p;
    one.grade(&mut same);
    assert_eq!(p, same, "eine neutrale Gegend ändert keine Farbe");
}

/// Nachts liegt das Laub jeder Gegend mindestens so dunkel im Bild wie das der Nachttafel, auch der Busch der Ninjas.
#[test]
fn laub_leuchtet_nachts_nirgends() {
    for name in ["forest", "nil", "sengoku", "britannien"] {
        let t = crate::painted_tables::table(name).expect(name);
        let night = t.at(3.5);
        for r in &t.regions {
            let mut p = night;
            r.mood.after_dark(1.0).grade(&mut p);
            for row in CROWN {
                let (was, is) = (night.ramps[row].iter().flatten(), p.ramps[row].iter().flatten());
                assert!(
                    was.zip(is).all(|(a, b)| *b <= a + 1e-6),
                    "{name}, {}: Reihe {row}",
                    r.name
                );
            }
            assert_eq!(r.mood.after_dark(0.0), r.mood, "am Tag bleibt die Farbe");
        }
    }
}
