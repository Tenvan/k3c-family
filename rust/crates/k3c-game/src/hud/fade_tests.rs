//! Blenden ohne Sprung und Zeilen der Reihe nach.

use super::{FADE_SECONDS, Fade, Held, Line, Sign, Trail};

const DT: f64 = 1.0 / 30.0;

/// Größter Schritt der Deckkraft in einem Takt: Steigung der weichen Kurve höchstens 1,5.
pub const MAX_JUMP: f64 = 1.5 * DT / FADE_SECONDS + 1e-9;

#[test]
fn blende_laeuft_hin_und_zurueck_ohne_sprung() {
    let (mut f, mut last) = (Fade::default(), 0.0);
    // mitten in der Blende umkehren und wieder zurück
    for on in [[true; 7], [false; 7], [true; 7], [true; 7], [false; 7], [false; 7]].concat() {
        f.step(on, DT);
        assert!((f.alpha() - last).abs() <= MAX_JUMP, "{last} auf {}", f.alpha());
        last = f.alpha();
    }
    assert!(f.gone(), "am Ende ist sie weg");
    for _ in 0..12 {
        f.step(true, DT);
    }
    assert!((f.alpha() - 1.0).abs() < 1e-9, "nach 0,4 s ganz da");
}

#[test]
fn stehender_text_bleibt_beim_ausblenden() {
    let mut h = Held::default();
    for _ in 0..15 {
        h.step("Bogen kaufen", DT);
    }
    h.step("", DT);
    assert!(h.text == "Bogen kaufen" && !h.fade.gone());
}

#[test]
fn zeilen_kommen_nacheinander_und_nur_einmal() {
    let mut l = Line::default();
    l.say("Nacht".to_string(), 2.8);
    l.say("Welle 1".to_string(), 2.8);
    l.say("Welle 1".to_string(), 2.8);
    l.say(String::new(), 2.8);
    let (mut seen, mut last) = (Vec::new(), 0.0);
    for _ in 0..300 {
        l.step(DT);
        assert!((l.fade.alpha() - last).abs() <= MAX_JUMP);
        last = l.fade.alpha();
        if !l.text.is_empty() && seen.last() != Some(&l.text) {
            assert!(l.fade.gone(), "der Text wechselt nur unsichtbar");
            seen.push(l.text.clone());
        }
    }
    assert_eq!(seen, ["Nacht", "Welle 1"]);
    assert!(l.text.is_empty() && l.fade.gone());
}

#[test]
fn zeichen_bleibt_bei_seiner_zeile() {
    let mut l = Line::default();
    l.say_as("Nacht".to_string(), Sign::Night, 1.0);
    l.say_as("Welle 1".to_string(), Sign::Wave, 1.0);
    let mut seen = Vec::new();
    for _ in 0..120 {
        l.step(DT);
        if !l.text.is_empty() && seen.last() != Some(&(l.text.clone(), l.sign)) {
            seen.push((l.text.clone(), l.sign));
        }
    }
    assert_eq!(
        seen,
        [("Nacht".to_string(), Sign::Night), ("Welle 1".to_string(), Sign::Wave)]
    );
}

#[test]
fn verlust_bleibt_erst_stehen() {
    let mut t = Trail::default();
    t.reset(1.0);
    let mut last = 1.0;
    for i in 0..60 {
        t.step(if i < 5 { 1.0 } else { 0.6 }, DT);
        assert!(t.share() <= last && last - t.share() < 0.03 && t.share() >= 0.6);
        last = t.share();
    }
    assert_eq!(last, 0.6);
    t.step(0.9, DT);
    assert_eq!(t.share(), 0.9, "geheilt: kein Rest");
}
