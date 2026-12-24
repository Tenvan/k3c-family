//! Die eine Hinweiszeile: nie zwei Hinweise ineinander, die Anleitung hat ihre Frist, die Taste passt zum Text.

use super::*;

const DT: f64 = 1.0 / 30.0;

fn night(text: &str) -> (GuideHint, &str) {
    let at = GuideHint {
        id: GuideId::Dusk,
        x: 0.0,
        target: -1,
    };
    (at, text)
}

fn wish<'a>(action: &'a str, guide: &'a str) -> Wish<'a> {
    Wish {
        action: (HintKind::Train, action),
        guide: if guide.is_empty() {
            Default::default()
        } else {
            night(guide)
        },
        profile: "",
    }
}

fn run(t: &mut Tip, w: &Wish, seconds: f64) {
    for _ in 0..(seconds / DT).round() as usize {
        t.step("de", w, DT);
    }
}

/// Der neue Text steht erst da, wenn vom alten nichts mehr zu sehen war; keine Deckkraft springt.
#[test]
fn der_alte_geht_bevor_der_neue_kommt() {
    let mut t = Tip::default();
    run(&mut t, &wish("Baumeister ausbilden", ""), 1.0);
    assert_eq!((t.text.as_str(), t.fade.alpha()), ("Baumeister ausbilden", 1.0));
    let (mut old, mut low) = (1.0, 1.0_f64);
    for _ in 0..40 {
        let text = t.text.clone();
        t.step("de", &wish("", "Die Nacht naht!"), DT);
        let a = t.fade.alpha();
        assert!((a - old).abs() < 0.19, "springt von {old} auf {a}");
        if t.text != text {
            assert!(low < 1e-9, "Wechsel bei Deckkraft {low}");
        }
        (old, low) = (a, a);
    }
    assert_eq!((t.text.as_str(), t.fade.alpha()), ("Die Nacht naht!", 1.0));
    assert!(t.icon == GuideIcon::Moon && t.key.label.is_empty());
    // auch zwischen zwei Aktionen
    run(&mut t, &wish("Bogen kaufen", ""), DT);
    assert_eq!(t.text, "Die Nacht naht!");
    run(&mut t, &wish("Bogen kaufen", ""), 1.0);
    assert!(t.text == "Bogen kaufen" && !t.key.label.is_empty() && t.icon == GuideIcon::None);
}

#[test]
fn anleitung_hat_ihre_frist() {
    let mut t = Tip::default();
    run(&mut t, &wish("", "Die Nacht naht!"), GUIDE_SECONDS - 0.5);
    assert_eq!(t.fade.alpha(), 1.0);
    run(&mut t, &wish("", "Die Nacht naht!"), 1.0);
    assert!(t.fade.gone(), "danach Ruhe");
    run(&mut t, &wish("", "Die Nacht naht!"), 5.0);
    assert!(t.fade.gone(), "und sie kommt nicht wieder");
}

/// Solange der Aktions-Hinweis steht, verbraucht die Anleitung keine Zeit.
#[test]
fn aktion_haelt_die_frist_an() {
    let mut t = Tip::default();
    run(&mut t, &wish("Bogen kaufen", "Die Nacht naht!"), 20.0);
    assert_eq!(t.text, "Bogen kaufen");
    run(&mut t, &wish("", "Die Nacht naht!"), 2.0);
    assert_eq!((t.text.as_str(), t.fade.alpha()), ("Die Nacht naht!", 1.0));
}
