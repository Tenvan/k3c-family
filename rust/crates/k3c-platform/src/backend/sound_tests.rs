//! Gerät ohne Soundkarte: Quellen, Lautstärke, Ausgang mit Begrenzer.

use super::*;

#[test]
fn nur_echte_geraetefehler_schalten_stumm() {
    assert!(fatal(CpalErrorKind::DeviceNotAvailable));
    assert!(!fatal(CpalErrorKind::Xrun) && !fatal(CpalErrorKind::DeviceChanged));
    assert!(!fatal(CpalErrorKind::StreamInvalidated) && !fatal(CpalErrorKind::RealtimeDenied));
}

#[test]
fn lautstaerke_bleibt_in_null_bis_eins() {
    assert_eq!(
        [vol(-1.0), vol(0.5), vol(3.0), vol(f32::NAN), vol(f32::INFINITY)],
        [0.0, 0.5, 1.0, 0.0, 1.0]
    );
}

fn pcm(samples: &[i16], channels: u16, rate: u32) -> Pcm {
    Pcm {
        samples: Arc::from(samples),
        channels,
        rate,
    }
}

fn near(a: f32, b: f32) -> bool {
    (a - b).abs() < 1e-4
}

#[test]
fn schleife_beginnt_von_vorn_ohne_zweite_kopie() {
    let p = pcm(&[3277, 6553, 9830, 13107], 2, 4);
    let samples = Arc::clone(&p.samples);
    let once = Play::new(p.clone(), false, Knob::new(1.0));
    assert_eq!(once.total_duration(), Some(Duration::from_millis(500)));
    assert_eq!(once.count(), 4, "einmal: endet nach dem Klang");
    let got: Vec<f32> = Play::new(p, true, Knob::new(1.0)).take(4000).collect();
    for (i, v) in got.iter().enumerate() {
        assert!(near(*v, [0.1, 0.2, 0.3, 0.4][i % 4]), "Wert {i}: {v}");
    }
    assert_eq!(
        Arc::strong_count(&samples),
        1,
        "nach dem Spielen hält niemand mehr eine Kopie"
    );
}

#[test]
fn lautstaerke_gleitet_und_stopp_klingt_aus() {
    let knob = Knob::new(0.0);
    let mut p = Play::new(pcm(&[i16::MAX; 8], 2, 48_000), true, Arc::clone(&knob));
    assert_eq!(p.next(), Some(0.0), "beginnt mit der verlangten Lautstärke");
    p.next();
    knob.set(1.0);
    let up: Vec<f32> = p.by_ref().take(9600).collect();
    let step = up.windows(2).map(|w| (w[1] - w[0]).abs()).fold(0.0, f32::max);
    assert!(step < 0.002, "Sprung beim Anheben: {step}");
    assert!(up[9599] > 0.99, "nach 100 ms am Ziel: {}", up[9599]);
    assert!(near(up[2], up[3]), "beide Kanäle gleich laut");
    knob.stop.store(true, Ordering::Relaxed);
    let down: Vec<f32> = p.by_ref().collect();
    assert!(down.len() < 48_000 / 5 * 2, "verklingt in 0,2 s: {}", down.len());
    assert!(down[0] > 0.99 && down[down.len() - 1] < 0.001, "kein Abbruch");
    assert!(knob.done.load(Ordering::Relaxed), "meldet das Ende");
}

#[test]
fn ausgang_begrenzt_und_laeuft_ohne_stimmen_weiter() {
    let (input, output) = mixer(NonZero::new(2).unwrap(), NonZero::new(48_000).unwrap());
    let mut out = Master::new(output);
    assert!(out.by_ref().take(1000).all(|v| v == 0.0), "Stille statt Ende");
    for _ in 0..3 {
        input.add(Play::new(pcm(&[20_000, -10_000], 2, 48_000), true, Knob::new(1.0)));
    }
    let got: Vec<f32> = out.take(20_000).collect();
    let most = got.iter().fold(0.0f32, |m, v| m.max(v.abs()));
    assert!((0.79..=0.8001).contains(&most), "drei Stimmen zu 0,61: {most}");
    assert!(near(got[19_998], -2.0 * got[19_999]), "die Seiten bleiben, wo sie sind");
}

#[test]
fn verworfene_quelle_meldet_ihr_ende() {
    let knob = Knob::new(1.0);
    drop(Play::new(pcm(&[0; 4], 1, 8), true, Arc::clone(&knob)));
    assert!(knob.done.load(Ordering::Relaxed));
    assert_eq!([pcm16(1.0), pcm16(-2.0), pcm16(0.0)], [i16::MAX, -i16::MAX, 0]);
}
