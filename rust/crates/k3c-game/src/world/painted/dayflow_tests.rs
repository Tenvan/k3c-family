//! Das Licht läuft stetig durch den Tag und ist beim Wechsel der Tageszeit schon unterwegs (B-1581).

use super::super::heaven::night;
use super::{DAY, FLOW, day_hour, light_hour};

/// Abstand zweier Stunden auf dem Kreis des Tages.
fn apart(a: f64, b: f64) -> f64 {
    let d = (a - b).rem_euclid(DAY);
    d.min(DAY - d)
}

#[test]
fn das_licht_laeuft_stetig_und_nie_rueckwaerts() {
    assert_eq!(FLOW[9], (FLOW[0].0 + DAY, FLOW[0].1 + DAY), "der Kreis schließt sich");
    for i in 0..4000 {
        let u = f64::from(i) / 1000.0;
        let step = (light_hour(u + 0.001) - light_hour(u)).rem_euclid(DAY);
        assert!(step > 0.0 && step < 0.003, "Stunde {u}: Schritt {step}");
        assert!(
            apart(day_hour(light_hour(u)), u) < 1e-9,
            "Stunde {u} kommt nicht zurück"
        );
    }
}

/// Mittag bleibt Tag und Mitternacht bleibt Nacht; beim Wechsel zur Nacht und zum Morgen steht das Licht dazwischen.
#[test]
fn beim_wechsel_ist_das_licht_schon_unterwegs() {
    let dark = |u: f64| night(light_hour(u));
    assert_eq!((dark(1.5), dark(3.5)), (0.0, 1.0));
    assert!(light_hour(2.0) > 2.2, "am Ende des Tages steht die Sonne schon tief");
    for u in [3.0, 0.0] {
        assert!((0.3..0.9).contains(&dark(u)), "Wechsel bei {u}: {}", dark(u));
    }
}
