//! Münzen am Beutel: Die Zahl stimmt am Ende immer, höchstens zwölf sind unterwegs, nichts springt.

use super::*;

const DT: f64 = 1.0 / 30.0;

fn run(c: &mut Coins, gold: i64, seconds: f64) {
    for _ in 0..(seconds / DT).round() as usize {
        c.step(gold, DT);
        assert!(c.flying().count() <= MOST);
        assert_eq!(c.text, c.shown().to_string());
    }
}

#[test]
fn erster_stand_steht_sofort() {
    let mut c = Coins::default();
    c.step(14, DT);
    assert_eq!((c.text.as_str(), c.flying().count()), ("14", 0));
}

#[test]
fn zahl_zaehlt_mit_jeder_muenze_hoch() {
    let mut c = Coins::default();
    c.step(10, DT);
    let mut seen = vec![c.shown()];
    for _ in 0..60 {
        c.step(14, DT);
        if seen.last() != Some(&c.shown()) {
            seen.push(c.shown());
        }
    }
    assert_eq!(seen, [10, 11, 12, 13, 14]);
    run(&mut c, 14, 1.0);
    assert!(c.flying().count() == 0 && c.glow() == 0.0);
}

/// Zuwachs und Ausgaben durcheinander, auch weit über zwölf Münzen: Am Ende steht der Stand der Simulation.
#[test]
fn zahl_stimmt_am_ende_immer() {
    let mut c = Coins::default();
    c.step(5, DT);
    for (i, gold) in [40, 39, 38, 260, 255, 7, 8, 9, 0, 3].into_iter().enumerate() {
        run(&mut c, gold, 0.1 * (i % 3) as f64 + DT);
        assert!(c.shown() >= 0);
    }
    run(&mut c, 3, 3.0);
    assert_eq!((c.text.as_str(), c.flying().count()), ("3", 0));
}

#[test]
fn grosse_betraege_mit_wenigen_muenzen() {
    assert_eq!([0, 1, 5, 6, 12, 30, 80, 900].map(pieces), [0, 1, 5, 6, 6, 7, 8, 9]);
    let mut c = Coins::default();
    c.step(0, DT);
    c.step(900, DT);
    assert_eq!(c.flying().count(), 9);
    run(&mut c, 900, 3.0);
    assert_eq!(c.shown(), 900);
}

/// Die Bahn hat keinen Sprung: Flug, Hüpfer und Versinken gehen ineinander über.
#[test]
fn bahn_ohne_sprung() {
    for out in [false, true] {
        for nr in 0..20 {
            let p = Piece {
                live: true,
                out,
                nr,
                ..Piece::default()
            };
            let mut last: Option<Pose> = None;
            for i in 0..400 {
                let Some(q) = p.pose(f64::from(i) / 400.0, (300.0, 160.0)) else {
                    continue;
                };
                if let Some(l) = last {
                    let way = (q.x - l.x).hypot(q.y - l.y);
                    assert!(way < 4.0, "{out} {nr}: {way} Pixel in 2,5 ms");
                    assert!((q.alpha - l.alpha).abs() < 0.05 && (q.size - l.size).abs() < 0.05);
                }
                last = Some(q);
            }
            assert!(last.is_some_and(|l| l.alpha < 0.1), "am Ende ist sie weg");
        }
    }
}

#[test]
fn feder_schwingt_aus() {
    let mut s = Spring::default();
    s.kick(-2.1);
    let (mut low, mut last) = (0.0_f64, 0.0);
    for i in 0..60 {
        if i == 6 {
            s.kick(-2.1); // zweite Münze mitten im Schwung
        }
        s.step(DT);
        assert!(
            (s.at(0.0) - last).abs() < 1e-12,
            "der Takt beginnt, wo der letzte endete"
        );
        last = s.at(1.0);
        low = low.min(last);
    }
    assert!((-0.2..-0.04).contains(&low), "federt sichtbar, aber nicht wild: {low}");
    assert!(last.abs() < 0.01);
}
