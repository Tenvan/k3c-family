//! Goldschrift bleibt in der Bildhälfte ihres Spielers und lässt deren Ausschnitt stehen.

use super::*;

#[test]
fn streifen_bleiben_im_ausschnitt() {
    let half = Rect::new(0.0, 0.0, 1920.0, 540.0);
    let r = |y: f32, h: f32| Rect::new(100.0, y, 50.0, h);
    assert_eq!(within(r(500.0, 80.0), None), Some(r(500.0, 80.0)));
    assert_eq!(within(r(500.0, 80.0), Some(half)), Some(r(500.0, 40.0)));
    assert_eq!(within(r(540.0, 80.0), Some(half)), None, "ganz in der anderen Hälfte");
}

/// Nach dem Schreiben gilt wieder der Ausschnitt von vorher; sonst fehlte dem oberen Spieler alles, was danach kommt.
#[test]
fn ausschnitt_steht_danach_wieder() {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../..")
        .join(crate::art::TITLE_FONT_PATH);
    let mut font = crate::art::load_font(&path, true).expect("Titelschrift");
    let mut c = k3c_platform::Frame::new();
    c.set_scene_support(false);
    c.begin();
    let half = Some(Rect::new(0.0, 0.0, 1920.0, 540.0));
    c.clip(half);
    draw(&mut c, &mut font, GILT, "Mauer", (900.0, 80.0), 40.0, 1.0);
    assert_eq!(c.clip_area(), half);
    c.clip(None);
    draw(&mut c, &mut font, GILT, "Mauer", (900.0, 80.0), 40.0, 1.0);
    assert_eq!(c.clip_area(), None);
}

/// Kleine und mittlere Schrift kostet so viel wie vorher und behält ihre Töne; große verläuft in feinen Stufen.
#[test]
fn verlauf_grob_bei_kleiner_fein_bei_grosser_schrift() {
    for size in [24.0, 32.0, 42.0, 48.0, PLAIN_PX] {
        assert_eq!(strips(size, 0.9 * size), GILT.len());
    }
    let n = strips(70.0, 62.0);
    assert!(62.0 / n as f64 <= STRIP && n as f64 <= MOST_STRIPS);
    for (i, c) in GILT.iter().enumerate() {
        assert_eq!(tone(&GILT, i, GILT.len()), rgb(*c));
    }
    let steps = |n: usize| {
        let all: Vec<Color> = (0..n).map(|i| tone(&GILT, i, n)).collect();
        all.windows(2)
            .flat_map(|w| (0..3).map(|c| w[0][c].abs_diff(w[1][c])).collect::<Vec<_>>())
            .max()
    };
    assert!(steps(n) < steps(GILT.len()), "feiner als vorher");
}

/// Die weiche Kante liegt um die wahre: außen etwas größer, innen etwas kleiner.
#[test]
fn ecken_ruecken_mit_ihren_kanten() {
    let q = |d| shifted([0.0, 0.0], [10.0, 0.0], [10.0, 10.0], d);
    assert_eq!((q(1.0), q(0.0), q(-1.0)), ([11.0, -1.0], [10.0, 0.0], [9.0, 1.0]));
}
