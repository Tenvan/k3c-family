//! Brennender Boden: Verlöschen erst nach dem letzten Schaden. Dass der Riss den Schadensbereich deckt, prüft
//! `painted_hazards_tests.rs`.

use super::*;

fn patch(x: f64, seconds_left: f64) -> Hazard {
    Hazard {
        x,
        radius: 1.5,
        damage_per_second: 10.0,
        seconds_left,
        cause: "lavaGolem".into(),
        ..Hazard::default()
    }
}

/// Schaden fällt sofort und dann jede Sekunde, zuletzt eine Sekunde vor dem Ende: So lange brennt die Fläche ganz.
#[test]
fn brennt_solange_sie_schadet_und_verloescht_dann() {
    let at = |left: f64| blaze(&patch(0.0, left));
    let first = at(5.0 - 1.0 / 30.0);
    assert!(
        first.ground == 1.0 && first.glow >= 0.7 && first.fire >= 0.35,
        "{first:?}"
    );
    for left in [4.5, 2.0, 1.0] {
        assert_eq!(
            at(left),
            Blaze {
                glow: 1.0,
                fire: 1.0,
                ground: 1.0
            },
            "{left}"
        );
    }
    let (late, last) = (at(0.4), at(0.02));
    assert!(
        late.fire < 0.6 && late.ground > late.fire,
        "Flammen vergehen vor der Kruste"
    );
    assert!(last.fire < 0.01 && last.ground < 0.01, "{last:?}");
    let unknown = Hazard {
        cause: String::new(),
        ..patch(0.0, 4.9)
    };
    assert_eq!(blaze(&unknown).fire, 1.0, "geladener Spielstand");
}
