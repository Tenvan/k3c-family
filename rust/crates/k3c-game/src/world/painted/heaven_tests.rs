//! Sonne und Mond lösen sich ohne Sprung ab, die Tageszeiten folgen dem Zyklus.

use super::*;

fn tables() -> Painted {
    let raw = k3c_data::Source::from_env()
        .read(k3c_data::painted::FILE)
        .expect("painted.json");
    k3c_data::painted::load(&raw).expect("Tafeln")
}

#[test]
fn stunde_folgt_der_phase() {
    let c = |p: &str, t: f64| CycleInfo {
        phase: p.into(),
        progress: t,
        ..CycleInfo::default()
    };
    assert_eq!(
        ["dawn", "day", "dusk", "night"].map(|p| hour(&c(p, 0.5), 0.0)),
        [0.5, 1.5, 2.5, 3.5]
    );
    assert_eq!(hour(&c("day", 7.0), 0.0), 2.0, "Fortschritt bleibt in der Phase");
    assert_eq!(
        (parse_hour("2.5"), parse_hour("1.5+0.1")),
        (Some((2.5, 0.0)), Some((1.5, 0.1)))
    );
    assert!(parse_hour("abends").is_none());
}

#[test]
fn quelle_wechselt_nur_im_dunkeln() {
    let t = tables();
    let mut last = Heaven::at(&t, 0.0);
    for i in 1..=2000 {
        let u = f64::from(i) / 500.0;
        let now = Heaven::at(&t, u);
        if now.moon != last.moon {
            assert!(
                now.source.strength < 0.02 && last.source.strength < 0.02,
                "Sprung bei u = {u}"
            );
        }
        let d = (now.source.strength - last.source.strength).abs();
        assert!(d < 0.12, "Stärke springt bei u = {u}: {d}");
        last = now;
    }
}

#[test]
fn mittag_hell_mitternacht_dunkel() {
    let t = tables();
    let (day, night) = (Heaven::at(&t, 1.5), Heaven::at(&t, 3.5));
    assert!(!day.moon && day.source.strength > 0.99 && day.night < 0.01);
    assert!(night.moon && night.source.strength > 0.99 && night.night > 0.99);
}
