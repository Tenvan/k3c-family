//! Quellen lösen sich ohne Sprung ab, die Tageszeiten folgen dem Zyklus, unter Tage bleiben die Feuer gleich hell.

use k3c_data::painted::{FOREST, Shade, file, load};

use super::*;
use crate::view::cell::{Cell, new_camera, rect};

fn forest() -> Table {
    let raw = k3c_data::Source::from_env().read(&file(FOREST)).expect("forest.json");
    load(FOREST, &raw).expect("Tafeln")
}

/// Die Tafeln des Walds unter einem anderen Licht.
fn under(light: Light) -> Table {
    let mut t = forest();
    (t.light, t.shade) = (light, Shade::default());
    t
}

/// Platz mit der Kamera bei `x` Units, der Hub liegt bei 50.
fn seat(x: f64, clock: f64) -> Seat {
    let r = rect(0, 0, 1920, 1080);
    Seat {
        v: View::new(&Cell {
            rect: r,
            camera: new_camera(r, x, f64::from(UNIT)),
            ..Cell::default()
        }),
        hub: hub_points(50.0),
        clock,
    }
}

fn hole() -> Light {
    Light {
        kind: LightKind::Hole,
        x: 1192.0,
        y: 76.0,
        scroll: 0.25,
        every: 3000.0,
        daylight: Some(true),
        ..Light::default()
    }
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
        [0.5, 1.5, 2.5, 3.5].map(light_hour)
    );
    assert_eq!(
        hour(&c("day", 7.0), 0.0),
        light_hour(2.0),
        "Fortschritt bleibt in der Phase"
    );
    assert_eq!(
        (parse_hour("2.5"), parse_hour("1.5+0.1")),
        (Some((2.5, 0.0)), Some((1.5, 0.1)))
    );
    assert!(parse_hour("abends").is_none());
}

/// Die Strahlen fragen den Schleier bis 220 Punkte zur Quelle hin (`male_strahlen`). Stünde sie am Bildrand oder daneben,
/// läge die Probe außerhalb der Stellen, und der Rand flackerte beim Reiten.
#[test]
fn quelle_des_waldes_bleibt_weit_im_bild() {
    let (t, s) = (forest(), seat(50.0, 0.0));
    for i in 0..400 {
        let x = Heaven::at(&t, f64::from(i) / 100.0, &s).source.x;
        assert!(
            (220.0..=1700.0).contains(&x),
            "Stunde {}: x = {x}",
            f64::from(i) / 100.0
        );
    }
}

#[test]
fn sonne_und_mond_wechseln_nur_im_dunkeln() {
    let (t, s) = (forest(), seat(50.0, 0.0));
    let mut last = Heaven::at(&t, 0.0, &s);
    for i in 1..=2000 {
        let u = f64::from(i) / 500.0;
        let now = Heaven::at(&t, u, &s);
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

/// Auf dem Weg durch die ganze Höhle springt die Quelle nur dort zum nächsten Loch, wo keine scheint.
#[test]
fn loecher_wechseln_nur_im_dunkeln() {
    let t = under(hole());
    let mut jumps = 0;
    let mut last = Heaven::at(&t, 1.5, &seat(0.0, 0.0));
    for i in 1..=6000 {
        let now = Heaven::at(&t, 1.5, &seat(f64::from(i) * 0.1, 0.0));
        if (now.source.x - last.source.x).abs() > 100.0 {
            jumps += 1;
            assert!(
                now.source.strength < 0.02 && last.source.strength < 0.02,
                "Sprung bei {i}: {} auf {}",
                last.source.strength,
                now.source.strength
            );
        }
        assert!(
            (now.source.strength - last.source.strength).abs() < 0.02,
            "Flackern bei {i}"
        );
        last = now;
    }
    assert!(jumps >= 2, "der Weg führt an mehreren Löchern vorbei");
    let near = Heaven::at(&t, 1.5, &seat(50.0, 0.0));
    assert!((near.source.x - 1192.0).abs() < 0.01 && near.source.strength > 0.99 && near.source.disc == 0.0);
}

/// In jeder ausgelieferten Ebene: Wo die Hauptquelle wechselt, zählt ihre Lage nicht, und auf dem Weg dorthin blendet sie
/// ohne Sprung aus. Im Wald zählt sie immer voll.
#[test]
fn lichtseite_blendet_vor_jedem_wechsel_aus() {
    let mut jumps = 0;
    for level in ["forest", "cave", "mine", "ironhold", "crystal"] {
        let t = k3c_data::painted_tables::table(level).expect(level);
        let at = |i: i32| Heaven::at(&t, 1.5, &seat(f64::from(i) * 0.1, 0.0)).source;
        let mut last = at(-4000);
        for i in -3999..4000 {
            let now = at(i);
            assert!(
                (now.side - last.side).abs() < 0.03,
                "{level}: Lichtseite springt bei {i}"
            );
            if (now.x - last.x).abs() > 100.0 {
                jumps += 1;
                assert!(now.side < 0.001 && last.side < 0.001, "{level}: {} bei {i}", last.side);
            }
            assert!(level != "forest" || now.side == 1.0, "Wald unverändert");
            last = now;
        }
        assert!(at(500).side > 0.999, "{level}: am Hub zählt die Lage voll");
    }
    assert!(
        jumps >= 6,
        "der Weg führt durch Höhle, Mine und Stollen an Wechseln vorbei: {jumps}"
    );
}

#[test]
fn alle_loecher_im_bild_werden_genannt() {
    let l = Light {
        every: 2000.0,
        ..hole()
    };
    let mut xs = Vec::new();
    each_source(&l, &seat(80.0, 0.0), 1400.0, |x, k, _| xs.push((x, k)));
    assert!(
        xs.len() >= 2 && xs.windows(2).all(|w| (w[1].0 - w[0].0 - 2000.0).abs() < 0.01),
        "{xs:?}"
    );
    let once = Light {
        every: 0.0,
        kind: LightKind::Far,
        ..hole()
    };
    let mut n = 0;
    each_source(&once, &seat(80.0, 0.0), 1400.0, |_, k, _| {
        n += 1;
        assert!(k > 0.99, "ferne Glut scheint überall gleich");
    });
    assert_eq!(n, 1);
}

/// Hängt die Quelle an der Oberkante, sinkt sie im geteilten Bild, und das Bündel endet weiter an der Gehlinie.
#[test]
fn quelle_an_der_oberkante_schrumpft_im_geteilten_bild() {
    let top = Light {
        from: From::Top,
        ..hole()
    };
    let whole = seat(50.0, 0.0);
    assert!((hang(&top, &whole).1 - 1.0).abs() < 1e-3, "ganze Ansicht wie gemalt");
    let r = rect(0, 0, 1920, 540);
    let half = Seat {
        v: View::new(&Cell {
            rect: r,
            camera: new_camera(r, 50.0, f64::from(UNIT) * 0.7),
            ..Cell::default()
        }),
        ..whole
    };
    assert_eq!(hang(&hole(), &half), (76.0, 1.0), "ohne from bleibt alles");
    let (y, k) = hang(&top, &half);
    assert!(half.v.top > 50.0 && (y - half.v.top - 76.0).abs() < 1e-3);
    assert!(
        k < 1.0 && (y + (WALK - 76.0) * k - WALK).abs() < 1e-2,
        "endet am Boden: {y} {k}"
    );
    assert_eq!(Heaven::at(&under(top), 1.5, &half).source.y, y);
}

/// Die Nummer der Quelle hängt an der Welt: 0 am Hub, links davon negativ, bei jeder Kamera dieselbe.
#[test]
fn quellen_haben_feste_nummern() {
    let l = hole();
    let at = |x: f64| {
        let mut out = Vec::new();
        each_source(&l, &seat(x, 0.0), 1400.0, |sx, _, n| {
            out.push((n, (sx + (x as f32 - 50.0) * UNIT * l.scroll).round()))
        });
        out
    };
    assert!(at(50.0).contains(&(0, 1192.0)));
    let step = 3000.0 / f64::from(UNIT * l.scroll);
    assert!(at(50.0 + step).contains(&(1, 4192.0)) && at(50.0 - step).contains(&(-1, -1808.0)));
}

#[test]
fn mittag_hell_mitternacht_dunkel() {
    let (t, s) = (forest(), seat(50.0, 0.0));
    let (day, night) = (Heaven::at(&t, 1.5, &s), Heaven::at(&t, 3.5, &s));
    assert!(!day.moon && day.source.strength > 0.99 && day.night < 0.01);
    assert!(night.moon && night.source.strength > 0.99 && night.night > 0.99);
    assert!(night.fire > day.fire && (day.dark, night.dark) == (day.night, night.night));
}

/// Unter Tage leuchten Feuer und Fenster zu jeder Stunde gleich, auch wenn die Höhle dem Tag folgt.
#[test]
fn unter_tage_brennen_die_lichter_immer_gleich() {
    let rest = |kind| Light {
        kind,
        y: 470.0,
        ..Light::default()
    };
    for light in [hole(), rest(LightKind::Far), rest(LightKind::None)] {
        let t = under(light);
        for i in 0..=40 {
            let h = Heaven::at(&t, f64::from(i) / 10.0, &seat(50.0, 0.0));
            assert_eq!((h.dark, h.fire), (1.0, 1.5), "{:?} zur Stunde {i}", t.light.kind);
        }
    }
    let t = under(hole());
    let at = |u| Heaven::at(&t, u, &seat(50.0, 0.0));
    assert!(at(1.5).night < 0.01 && at(3.5).night > 0.99, "Tag und Nacht im Loch");
    assert!(at(1.5).palette != at(3.5).palette, "die Farben folgen der Stunde");
    let t = under(rest(LightKind::Far));
    let at = |u| Heaven::at(&t, u, &seat(50.0, 0.0)).palette;
    assert!(at(1.5) == at(3.5), "ohne Tageslicht gilt immer dieselbe Tafel");
}

/// Ein Blutmond färbt durch das Loch nur Himmel, Quelle und Strahlen, nicht Fels und Figuren.
#[test]
fn ereignis_toent_nur_das_lichtloch() {
    let t = under(hole());
    let plain = Heaven::at(&t, 3.5, &seat(50.0, 0.0));
    let mut red = plain;
    red.stain([1.0, 0.3, 0.3]);
    let (a, b) = (&plain.palette, &red.palette);
    assert!(b.ray[1] < a.ray[1] * 0.4 && b.key[2] < a.key[2] * 0.4 && b.ramps[CLOUD][3][1] < a.ramps[CLOUD][3][1]);
    assert_eq!((a.above, a.below, a.haze, a.water), (b.above, b.below, b.haze, b.water));
    assert_eq!(a.ramps[1..], b.ramps[1..], "alle Reihen außer dem Himmel bleiben");
}

/// Vor der Quelle bleibt frei, daneben steht alles, und beim Reiten blendet es ohne Sprung.
#[test]
fn sichtlinie_zur_quelle_bleibt_frei() {
    let l = Light {
        kind: LightKind::Far,
        x: 1200.0,
        y: 250.0,
        pulse: [0.5, 2.0],
        ..Light::default()
    };
    let open = [-100.0, 200.0, 400.0];
    // Mitten im Puls, wenn die Quelle am schwächsten ist
    let s = Seat {
        v: View {
            right: 1920.0,
            bottom: 1080.0,
            s: 1.0,
            ..View::default()
        },
        hub: 0.0,
        clock: 1.0,
    };
    let at = |x: f32| aside(&l, &s, open, x);
    assert!(at(1100.0) < 1e-6 && at(1290.0) < 1e-6 && at(910.0) < 1e-6);
    assert!(at(1500.0) > 0.999 && at(600.0) > 0.999);
    let steps: Vec<f32> = (0..200_u8).map(|i| at(600.0 + 5.0 * f32::from(i))).collect();
    assert!(steps.windows(2).all(|w| (w[0] - w[1]).abs() < 0.05));
    let none = Light {
        kind: LightKind::None,
        ..l.clone()
    };
    assert_eq!(aside(&none, &s, open, 1100.0), 1.0, "ohne Quelle nichts frei zu halten");
}
