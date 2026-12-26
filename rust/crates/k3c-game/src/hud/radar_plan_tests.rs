//! Plätze der Radar-Zeichen (B-1387): Bündelung der Gegner, Vorrang und Ruhe zwischen zwei Bildern.

use super::*;

const SPAN: f64 = 2180.0;
const DT: f64 = 1.0 / 60.0;

fn mark(kind: RadarKind, pos: f64) -> RadarMarker {
    RadarMarker {
        kind,
        pos,
        ..RadarMarker::default()
    }
}

fn king(index: i64, pos: f64, own: bool) -> RadarMarker {
    RadarMarker {
        kind: RadarKind::Player,
        pos,
        index,
        own,
        down: false,
    }
}

/// Lage, die auf der Bahn bei `x` Einheiten liegt.
fn at(x: f64) -> f64 {
    (x - EDGE) / (SPAN - 2.0 * EDGE)
}

fn once(marks: &[RadarMarker]) -> Vec<Spot> {
    let mut p = RadarPlan::default();
    p.lay(marks, SPAN, 0.0, 0);
    p.spots
}

fn of(spots: &[Spot], sign: Sign) -> Vec<f64> {
    spots.iter().filter(|s| s.sign == sign).map(|s| s.x).collect()
}

#[test]
fn gegner_dicht_beieinander_sind_eine_schar() {
    let foes = |xs: &[f64]| once(&xs.iter().map(|x| mark(RadarKind::Enemy, at(*x))).collect::<Vec<_>>());
    let apart = foes(&[300.0, 400.0]);
    assert_eq!((of(&apart, Sign::Enemy).len(), of(&apart, Sign::Horde).len()), (2, 0));
    let close = foes(&[300.0, 320.0, 340.0, 900.0]);
    assert_eq!(of(&close, Sign::Enemy).len(), 1, "der einzelne bleibt für sich");
    let horde = of(&close, Sign::Horde);
    assert!(horde.len() == 1 && (horde[0] - 320.0).abs() < 0.01, "{horde:?}");
}

/// Eine lange Kolonne wird zu mehreren Scharen, nicht zu einer in der Mitte; keine liegt auf der anderen.
#[test]
fn eine_kolonne_wird_mehrere_scharen() {
    let marks: Vec<_> = (0..60)
        .map(|i| mark(RadarKind::Enemy, at(400.0 + 10.0 * f64::from(i))))
        .collect();
    let spots = once(&marks);
    let hordes = of(&spots, Sign::Horde);
    assert!((5..=9).contains(&hordes.len()), "{hordes:?}");
    assert!(
        hordes.windows(2).all(|w| w[1] - w[0] > 0.7 * Sign::Horde.sheet().1),
        "{hordes:?}"
    );
    assert!(hordes[0] < 460.0 && hordes[hordes.len() - 1] > 930.0, "{hordes:?}");
}

/// Der Hafen liegt drei Units neben der Burg: Beide stehen da, nebeneinander. Die Ader macht Platz oder fällt weg.
#[test]
fn feste_orte_ruecken_nach_vorrang_nebeneinander() {
    let vein = RadarKind::Vein(Ore::Stone);
    let spots = once(&[
        mark(vein, at(600.0)),
        mark(RadarKind::Harbor, at(606.0)),
        mark(RadarKind::Castle, at(600.0)),
    ]);
    assert_eq!(of(&spots, Sign::Castle), [600.0], "die Burg weicht niemandem");
    let (harbor, stone) = (of(&spots, Sign::Harbor)[0], of(&spots, Sign::Stone)[0]);
    assert!(harbor > 640.0 && harbor < 660.0, "{harbor}");
    assert!(
        (stone - 600.0).abs() >= 50.0 && (stone - harbor).abs() >= 50.0,
        "{stone}"
    );
    let mut crowd: Vec<_> = (0..5)
        .map(|i| mark(RadarKind::Portal, at(520.0 + 40.0 * f64::from(i))))
        .collect();
    crowd.push(mark(vein, at(600.0)));
    let spots = once(&crowd);
    assert_eq!(of(&spots, Sign::Portal).len(), 5, "ein Portal fällt nie weg");
    assert!(of(&spots, Sign::Stone).is_empty(), "ohne Platz keine Ader");
}

/// König vor Boss vor Burg vor Portal, Treppe, Hafen vor Gegner vor Ader.
#[test]
fn vorrang_von_hinten_nach_vorn() {
    let kinds = [
        RadarKind::Boss,
        RadarKind::Castle,
        RadarKind::Portal,
        RadarKind::StairsDown,
        RadarKind::Harbor,
        RadarKind::Enemy,
        RadarKind::Vein(Ore::Iron),
    ];
    // Die Ader liegt etwas abseits: Zwischen vier Orten fände sie keinen Platz
    let pos = |k: &RadarKind| if matches!(k, RadarKind::Vein(_)) { 0.56 } else { 0.5 };
    let mut marks: Vec<_> = kinds.iter().map(|k| mark(*k, pos(k))).collect();
    marks.extend([king(0, 0.5, true), king(1, 0.5, false)]);
    let spots = once(&marks);
    let place = |s: Sign| spots.iter().position(|p| p.sign == s).expect("steht da");
    let order = [
        Sign::Iron,
        Sign::Enemy,
        Sign::Portal,
        Sign::Castle,
        Sign::Boss,
        Sign::Red,
        Sign::Own,
        Sign::Blue,
    ];
    let places = order.map(place);
    assert!(places.is_sorted(), "{places:?}");
    assert!(place(Sign::StairsDown) < place(Sign::Castle) && place(Sign::Harbor) < place(Sign::Castle));
    let (foe, castle) = (of(&spots, Sign::Enemy)[0], of(&spots, Sign::Castle)[0]);
    assert!(
        (foe - castle).abs() > 40.0,
        "Gegner stehen vor der Burg, nicht darunter"
    );
}

/// Zwei Gegner pendeln um die Grenze der Bündelung: Das Zeichen wechselt einmal, nicht in jedem Bild.
#[test]
fn an_der_grenze_flackert_nichts() {
    let mut p = RadarPlan::default();
    let (mut turns, mut many) = (0, false);
    for i in 0..600 {
        let wide = JOIN + 5.0 * (f64::from(i) * 0.4).sin();
        let marks = [500.0, 500.0 + wide].map(|x| mark(RadarKind::Enemy, at(x)));
        p.lay(&marks, SPAN, f64::from(i) * DT, 0);
        let now = !of(&p.spots, Sign::Horde).is_empty();
        turns += i32::from(now != many);
        many = now;
    }
    assert!(many && turns == 1, "{turns} Wechsel");
}

/// Eine Welle zieht über die ganze Ebene, an Portal und Burg vorbei: Kein Zeichen springt von Bild zu Bild.
#[test]
fn eine_ziehende_welle_springt_nicht() {
    let mut p = RadarPlan::default();
    let mut old: Vec<Spot> = Vec::new();
    for i in 0..2400 {
        let t = f64::from(i) * DT;
        let mut marks = vec![mark(RadarKind::Castle, 0.3), mark(RadarKind::Portal, 0.6)];
        // Verschieden schnelle Gegner, 5 bis 8 Units je Sekunde auf 1000
        marks.extend((0..12).map(|n| {
            let speed = 0.005 + 0.000_3 * f64::from(n);
            mark(RadarKind::Enemy, (0.75 - speed * t - 0.004 * f64::from(n)).max(0.0))
        }));
        p.lay(&marks, SPAN, t, 0);
        let foes = |s: &[Spot]| -> Vec<f64> {
            let foe = |s: &&Spot| matches!(s.sign, Sign::Enemy | Sign::Horde) && s.alpha > 0.99;
            s.iter().filter(foe).map(|s| s.x).collect()
        };
        for x in foes(&p.spots).into_iter().filter(|_| !old.is_empty()) {
            let step = old.iter().map(|o| (o.x - x).abs()).fold(f64::MAX, f64::min);
            assert!(step < 12.0, "Bild {i}: {x:.0} springt um {step:.1}");
        }
        old = p.spots.clone();
    }
}

/// Gegner ziehen über Portal, Treppe, Hafen, Burg und die Burg mit beiden Treppen hinweg: Ein einzelnes Zeichen gleitet
/// hinter dem Ort durch, ohne zu verschwinden; bei einem Trupp steht immer mindestens ein Zeichen voll da.
#[test]
fn gegner_gleiten_an_jedem_ort_vorbei() {
    let hub = [RadarKind::Castle, RadarKind::StairsDown, RadarKind::StairsUp];
    let alone = [
        RadarKind::Portal,
        RadarKind::StairsDown,
        RadarKind::Harbor,
        RadarKind::Castle,
    ];
    let places = alone.iter().map(std::slice::from_ref).chain([&hub[..]]);
    for (kinds, troop) in places.flat_map(|k| [(k, 1), (k, 4)]) {
        let mut p = RadarPlan::default();
        let mut old: Vec<Spot> = Vec::new();
        for i in 0..1800 {
            let mut marks: Vec<_> = kinds.iter().map(|k| mark(*k, 0.5)).collect();
            let lead = 1500.0 - 0.45 * f64::from(i);
            marks.extend((0..troop).map(|n| mark(RadarKind::Enemy, at(lead + 11.0 * f64::from(n)))));
            p.lay(&marks, SPAN, f64::from(i) * DT, 0);
            let foe = |s: &&Spot| matches!(s.sign, Sign::Enemy | Sign::Horde);
            let now: Vec<Spot> = p.spots.iter().filter(foe).copied().collect();
            assert!(
                now.iter().any(|s| s.alpha > 0.99),
                "{kinds:?}, Bild {i}: kein Zeichen ganz da"
            );
            if troop == 1 {
                assert_eq!(now.len(), 1, "{kinds:?}, Bild {i}");
                let step = old.first().map_or(0.0, |o| (o.x - now[0].x).abs());
                assert!(step < 12.0, "{kinds:?}, Bild {i}: springt um {step:.1}");
            }
            old = now;
        }
        let end = old.iter().map(|s| s.x).fold(f64::MAX, f64::min);
        assert!(
            (end - 690.0).abs() < 40.0,
            "{kinds:?}: am Ende vorbei, steht bei {end:.0}"
        );
    }
}

/// Beide Könige am selben Ort: Der eigene steht genau, der andere sichtbar daneben; beim Überholen gleitet er vorbei.
#[test]
fn zwei_koenige_am_selben_ort() {
    let same = once(&[king(0, 0.4, true), king(1, 0.4, false)]);
    let (blue, red) = (of(&same, Sign::Blue)[0], of(&same, Sign::Red)[0]);
    assert!((blue - track_x(0.4, SPAN)).abs() < 0.01 && (red - blue).abs() >= KINGS - 0.01);
    let mut p = RadarPlan::default();
    let (mut last, mut sides) = (None, Vec::new());
    for i in 0..600 {
        let red = 0.35 + 0.000_2 * f64::from(i);
        p.lay(&[king(0, 0.4, true), king(1, red, false)], SPAN, f64::from(i) * DT, 0);
        let (own, x) = (of(&p.spots, Sign::Blue)[0], of(&p.spots, Sign::Red)[0]);
        if let Some(last) = last {
            assert!(
                f64::abs(x - last) < 0.25 * KINGS,
                "Bild {i}: springt von {last:.0} auf {x:.0}"
            );
        }
        last = Some(x);
        sides.push(x > own);
    }
    assert!(!sides[0] && sides[599], "am Ende ist er vorbei");
    // Am Rand der Ebene bleibt er im Bild
    let edge = once(&[king(0, 0.0, false), king(1, 0.0, true)]);
    assert!(of(&edge, Sign::Blue)[0] > of(&edge, Sign::Red)[0]);
}

/// Reitet der König am Hafen vorbei, verblasst der Anker hinter ihm und kommt wieder; die Burg bleibt stehen.
#[test]
fn hinter_dem_koenig_schauen_keine_zipfel_hervor() {
    let alpha = |kind: RadarKind, sign: Sign, off: f64| {
        let spots = once(&[mark(kind, at(700.0)), king(0, at(700.0 + off), true)]);
        spots.iter().find(|s| s.sign == sign).map_or(0.0, |s| s.alpha)
    };
    let harbor = |off| alpha(RadarKind::Harbor, Sign::Harbor, off);
    assert_eq!((harbor(0.0), harbor(60.0)), (0.0, 1.0));
    assert!((0..120).all(|i| (harbor(f64::from(i) * 0.5) - harbor(f64::from(i) * 0.5 + 0.5)).abs() < 0.05));
    assert_eq!(alpha(RadarKind::Castle, Sign::Castle, 0.0), 1.0);
}

/// Jede Marke, die es gibt, hat ihr Zeichen, und kein Zeichen steht doppelt für zwei Dinge.
#[test]
fn jede_marke_hat_ihr_zeichen() {
    let ores = [Ore::Stone, Ore::Copper, Ore::Iron, Ore::Crystal].map(RadarKind::Vein);
    let mut kinds = vec![
        RadarKind::Castle,
        RadarKind::Portal,
        RadarKind::Exit,
        RadarKind::Harbor,
        RadarKind::StairsUp,
        RadarKind::StairsDown,
        RadarKind::Enemy,
        RadarKind::Boss,
    ];
    kinds.extend(ores);
    kinds.push(RadarKind::Camp);
    let mut signs: Vec<_> = kinds.iter().map(|k| sign_of(&mark(*k, 0.5))).collect();
    for (index, down) in [(0, false), (0, true), (1, false), (1, true)] {
        signs.push(sign_of(&RadarMarker {
            down,
            ..king(index, 0.5, true)
        }));
    }
    for s in &signs {
        assert_eq!(signs.iter().filter(|o| *o == s).count(), 1, "{s:?} doppelt");
    }
    // Es fehlen nur Schar und Lichtring: Sie entstehen erst beim Setzen
    let rest = Sign::ALL.iter().filter(|s| !signs.contains(s)).collect::<Vec<_>>();
    assert_eq!(rest, [&Sign::Horde, &Sign::Own]);
}

/// Auf einer anderen Ebene steht alles sofort an seinem Platz, nichts gleitet herüber.
#[test]
fn neue_ebene_beginnt_neu() {
    let mut p = RadarPlan::default();
    p.lay(&[mark(RadarKind::Enemy, 0.2)], SPAN, 1.0, 0);
    p.lay(&[mark(RadarKind::Enemy, 0.21)], SPAN, 1.0 + DT, 1);
    assert_eq!(of(&p.spots, Sign::Enemy), [track_x(0.21, SPAN)]);
    assert!(p.spots.iter().all(|s| s.alpha == 1.0));
}
