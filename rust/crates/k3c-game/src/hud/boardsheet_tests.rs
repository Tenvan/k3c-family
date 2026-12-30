//! Aufteilung der Tafel: Nichts ragt über den Rand, nichts liegt übereinander, nichts ist kleiner als erlaubt.

use std::path::Path;

use super::*;
use crate::art::{DEFAULT_FONT_PATH, Font, TITLE_FONT_PATH, load_font};
use crate::hud::boardsteed::{FLAT_RIM, FLAT_TWIG, RIM};
use crate::view::board::Next;

fn face(path: &str) -> Font {
    load_font(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..").join(path), true).expect("Schrift")
}

/// Was an der Tafel `b` nicht passt, allein und zu zweit; leer = alles gut.
pub(crate) fn faults(b: &Board) -> Vec<String> {
    thread_local! {
        static FACES: (Font, Font) = (face(DEFAULT_FONT_PATH), face(TITLE_FONT_PATH));
    }
    let measure = |f: Face, s: &str, px: f64| {
        FACES.with(|(plain, title)| match f {
            Face::Title => title.measure(s, px).0,
            Face::Plain => plain.measure(s, px).0,
        })
    };
    let mut out = Vec::new();
    for flat in [false, true] {
        let (s, g) = (sheet_of(b, flat, &measure), Grid::of(flat));
        // Text: links, rechts, Grundlinie
        let mut lines: Vec<(f64, f64, f64, &str)> = Vec::new();
        for w in &s.words {
            let end = w.at.0 + measure(w.face, &w.text, w.px);
            let (twig, right) = match (&b.steed, flat) {
                (None, _) => (g.twig, g.right),
                (Some(_), true) => (FLAT_TWIG, size(true).0 / 2.0 - FLAT_RIM),
                (Some(_), false) => (f64::MIN, size(false).0 / 2.0 - RIM),
            };
            let rim = if w.at.0 < twig { twig - 8.0 } else { right + 8.0 };
            if end > rim {
                out.push(format!("flach {flat}: „{}“ ragt {:.0} px über", w.text, end - rim));
            }
            let least = if w.face == Face::Title { MUST } else { ASIDE };
            if w.px < least - 1e-9 {
                out.push(format!("flach {flat}: „{}“ nur {:.0} px", w.text, w.px));
            }
            lines.push((w.at.0, end, w.at.1, &w.text));
        }
        for (i, a) in lines.iter().enumerate() {
            for b in &lines[i + 1..] {
                if (a.2 - b.2).abs() < 20.0 && a.0 < b.1 && b.0 < a.1 {
                    out.push(format!("flach {flat}: „{}“ liegt auf „{}“", a.3, b.3));
                }
            }
        }
        let shown: Vec<&str> = s.words.iter().map(|w| w.text.as_str()).collect();
        let must = [&b.title, &b.level, &b.next.title, &b.next.note];
        let own = b
            .steed
            .iter()
            .flat_map(|s| [&s.owned, &s.gauges[0].label, &s.gauges[1].label]);
        let lost = must.into_iter().chain(own).chain(b.next.price.iter().map(|p| &p.text));
        for t in lost.filter(|t| !t.is_empty() && !shown.contains(&t.as_str())) {
            out.push(format!("flach {flat}: „{t}“ fehlt"));
        }
    }
    out
}

fn price(res: &'static str, text: &str, lacks: bool) -> Price {
    Price {
        res,
        text: text.to_string(),
        lacks,
    }
}

/// Der Turm aus der Vorlage B659.
pub(crate) fn tower() -> Board {
    Board {
        title: "Turm".into(),
        level: "Stufe 1".into(),
        steps: (1, 5),
        purpose: "Platz für zwei Bogenschützen mit mehr Reichweite".into(),
        next: Next {
            title: "Stufe 2".into(),
            effect: "hält doppelt so viel aus".into(),
            price: vec![price("stone", "75", true), price("gold", "6", false)],
            note: "Erst ab Burg Stufe 2".into(),
            ..Next::default()
        },
        steed: None,
    }
}

#[test]
fn die_vorlage_passt_ohne_kleinere_schrift() {
    let b = tower();
    assert_eq!(faults(&b), Vec::<String>::new());
    let plain = face(DEFAULT_FONT_PATH);
    let measure = |_: Face, s: &str, px: f64| plain.measure(s, px).0;
    for flat in [false, true] {
        let s = sheet_of(&b, flat, &measure);
        assert!(s.words.iter().all(|w| w.px >= MUST), "Pflichtangaben mindestens 28 px");
        let mut lacking: Vec<&str> = s
            .words
            .iter()
            .filter(|w| w.tones == LACKING)
            .map(|w| w.text.as_str())
            .collect();
        lacking.sort_unstable();
        assert_eq!(lacking, ["75", "Erst ab Burg Stufe 2"], "rot ist genau, was fehlt");
        assert_eq!(
            s.stamps
                .iter()
                .filter(|s| matches!(s.mark, Mark::Merlon(_, true)))
                .count(),
            1
        );
        assert_eq!(
            s.stamps
                .iter()
                .filter(|s| matches!(s.mark, Mark::Merlon(_, false)))
                .count(),
            4
        );
    }
}

#[test]
fn langer_preis_verdraengt_die_wirkung_nicht_den_grund() {
    let mut b = tower();
    b.next.price = ["stone", "copper", "gold"].map(|r| price(r, "125", true)).to_vec();
    assert_eq!(faults(&b), Vec::<String>::new());
}
