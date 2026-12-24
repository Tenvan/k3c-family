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

// Pause: Die Stimme blendet kurz aus, steht und klingt an derselben Stelle weiter; die Seiten tauschen nicht.
#[test]
fn angehaltene_stimme_klingt_an_ihrer_stelle_weiter() {
    let ramp: Vec<i16> = (0..20_000i16).flat_map(|i| [i, -i]).collect();
    let knob = Knob::new(1.0);
    let mut p = Play::new(pcm(&ramp, 2, 48_000), false, Arc::clone(&knob));
    p.by_ref().take(2000).for_each(drop);
    knob.hold.store(true, Ordering::Relaxed);
    let out: Vec<f32> = p.by_ref().take(48_000).collect();
    let last = out.iter().rposition(|v| *v != 0.0).expect("blendet aus");
    assert!(last < 16_000, "steht nach höchstens 0,17 s: {last}");
    assert!(!knob.done.load(Ordering::Relaxed), "gilt weiter als klingend");
    knob.hold.store(false, Ordering::Relaxed);
    let on: Vec<f32> = p.by_ref().collect();
    assert_eq!(on.len(), 40_000 - 2000 - (last + 1), "nichts übersprungen");
    assert!(
        on.chunks(2).all(|f| f[0] >= 0.0 && near(f[0], -f[1])),
        "Seiten getauscht"
    );
    knob.hold.store(true, Ordering::Relaxed);
    knob.stop.store(true, Ordering::Relaxed);
    let mut q = Play::new(pcm(&ramp, 2, 48_000), true, knob);
    assert_eq!(q.next(), None, "beendet, auch wenn sie angehalten war");
}

#[test]
fn raum_klingt_nach_und_der_direkte_klang_bleibt_wie_er_ist() {
    let format = (NonZero::new(2).unwrap(), NonZero::new(48_000).unwrap());
    let click = || {
        let mut s = vec![0i16; 9600];
        s[..200].fill(16_000);
        pcm(&s, 2, 48_000)
    };
    let room = Room {
        seconds: 1.0,
        before: 0.01,
        tone: 4000.0,
    };
    let (input, output) = mixer(format.0, format.1);
    let mut plain = Vec::new();
    input.add(Play::new(click(), false, Knob::new(1.0)));
    plain.extend(Master::new(output).take(9600));
    let (input, output) = mixer(format.0, format.1);
    let (send, sent) = mixer(format.0, format.1);
    input.add(Chamber::new(sent, &room));
    let knob = Knob::new(1.0);
    let mut echo = Play::new(click(), false, Arc::clone(&knob));
    echo.share = 0.5;
    send.add(echo);
    input.add(Play::new(click(), false, knob));
    let wet: Vec<f32> = Master::new(output).take(9600).collect();
    assert_eq!(wet[..900], plain[..900], "der Vorlauf verzögert nur den Hall");
    let tail = wet[1600..].iter().fold(0.0f32, |m, v| m.max(v.abs()));
    assert!((0.001..0.4).contains(&tail), "Nachklang: {tail}");
    assert!(plain[1600..].iter().all(|v| *v == 0.0), "ohne Raum Ruhe");
}

/// Die ersten 0,2 s Nachklang eines Klicks an einem Gerät mit `channels` Kanälen, je Zeitpunkt ein Wert pro Kanal.
fn echo_at(channels: u16, source: u16) -> Vec<Vec<f32>> {
    let format = (NonZero::new(channels).unwrap(), NonZero::new(48_000).unwrap());
    let (send, sent) = mixer(format.0, format.1);
    let room = Room {
        seconds: 1.0,
        before: 0.01,
        tone: 4000.0,
    };
    let mut click = vec![0i16; 9600];
    click[..200].fill(16_000);
    send.add(Play::new(pcm(&click, source, 48_000), false, Knob::new(1.0)));
    let out: Vec<f32> = Chamber::new(sent, &room).take(9600 * usize::from(channels)).collect();
    out.chunks(usize::from(channels)).map(<[f32]>::to_vec).collect()
}

// Fernseher und Receiver: rodio legt Mono und Stereo auf die ersten beiden Kanäle, die übrigen bleiben still.
#[test]
fn hall_ist_an_mehrkanal_geraeten_so_laut_wie_an_zweien() {
    for source in [1, 2] {
        let two = echo_at(2, source);
        assert!(two.iter().any(|f| f[0].abs() > 0.001), "Nachklang");
        for channels in [4, 6, 8] {
            for (i, (many, two)) in echo_at(channels, source).iter().zip(&two).enumerate() {
                assert_eq!(many[..2], two[..], "{channels} Kanäle, Zeitpunkt {i}");
                assert!(many[2..].iter().all(|v| *v == 0.0), "nur vorn");
            }
        }
    }
}
