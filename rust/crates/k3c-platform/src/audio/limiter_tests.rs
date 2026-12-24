use super::*;

const RATE: u32 = 48_000;
/// Vorschau in Zeitpunkten
const LOOK: usize = 192;

/// Schickt Stereo durch den Begrenzer; liefert die Ausgabe und die Pegel.
fn run(samples: &[[f32; 2]]) -> (Vec<[f32; 2]>, Vec<f32>) {
    let mut l = Limiter::new(2, RATE);
    samples
        .iter()
        .map(|s| {
            let mut f = *s;
            let g = l.frame(&mut f);
            (f, g)
        })
        .unzip()
}

/// Ton mit 220 Hz und Ausschlag `loud`; links voll, rechts halb.
fn tone(n: usize, loud: f32) -> Vec<[f32; 2]> {
    let v = |i: usize| (i as f32 * 220.0 * std::f32::consts::TAU / RATE as f32).sin() * loud;
    (0..n).map(|i| [v(i), v(i) * 0.5]).collect()
}

#[test]
fn unter_der_decke_bleibt_alles_wie_es_ist() {
    let input = tone(5000, CEILING);
    let (out, gains) = run(&input);
    assert!(gains.iter().all(|g| *g == 1.0));
    assert!(out[..LOOK].iter().all(|f| *f == [0.0, 0.0]), "4 ms Vorschau");
    assert_eq!(out[LOOK..], input[..5000 - LOOK], "Wert für Wert gleich");
}

#[test]
fn nichts_kommt_ueber_die_decke() {
    // Rauschen mit Spitzen bis zum Dreifachen, fester Startwert
    let mut seed = 7u32;
    let mut noise = || {
        seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        (seed >> 8) as f32 / (1u32 << 23) as f32 - 1.0
    };
    let input: Vec<[f32; 2]> = (0..200_000)
        .map(|i| {
            let loud = if i / 7000 % 2 == 0 { 3.0 } else { 0.3 };
            [noise() * loud, noise() * loud]
        })
        .collect();
    let (out, _) = run(&input);
    let most = out.iter().flatten().fold(0.0f32, |m, v| m.max(v.abs()));
    assert!(most <= CEILING + 1e-4, "höchster Ausschlag {most}");
    assert!(most > 0.7, "und nicht mehr gesenkt als nötig: {most}");
}

#[test]
fn senkt_weich_vor_der_spitze_und_kehrt_zurueck() {
    let mut input = tone(96_000, 0.4);
    input[10_000] = [-1.6, 0.0];
    let (out, gains) = run(&input);
    assert!(
        (out[10_000 + LOOK][0] + CEILING).abs() < 1e-3,
        "die Spitze liegt an der Decke"
    );
    let (before, at) = (gains[9_999], gains[10_000 + LOOK]);
    assert!((before - 1.0).abs() < 1e-6 && (at - 0.5).abs() < 0.01, "{before} {at}");
    let step = gains.windows(2).map(|w| (w[1] - w[0]).abs()).fold(0.0, f32::max);
    assert!(step < 0.004, "kein Sprung: {step}");
    assert!(gains[10_000 + LOOK + 5_760] > 0.8, "nach 0,12 s fast zurück");
    assert_eq!(gains[95_999], 1.0, "danach unberührt");
    let ratio = out[10_100 + LOOK][0] / out[10_100 + LOOK][1];
    assert!((ratio - 2.0).abs() < 1e-3, "beide Seiten gleich gesenkt");
}

#[test]
fn andere_geraete_haben_dieselbe_decke() {
    for (channels, rate) in [(1u16, 44_100), (6, 96_000), (2, 0), (0, 8)] {
        let mut l = Limiter::new(channels, rate);
        let mut f = vec![0.0f32; usize::from(channels.max(1))];
        for i in 0..2000 {
            f.fill(if i % 100 == 0 { 2.0 } else { 0.1 });
            l.frame(&mut f);
            assert!(
                f.iter().all(|v| v.abs() <= CEILING + 1e-4),
                "{channels} Kanäle, {rate} Hz: {f:?}"
            );
        }
    }
}
