//! Umhangfarbe auf einer echten Grafikkarte (ohne Karte übersprungen).

use super::gpu_tests::{H, W, scene};
use crate::{Affine, Art, Cloth, Offscreen, Paint, Rect};

/// B-1373: Die Maske in der Deckkraft der Normalen färbt nur den Stoff; ohne Farbe und ohne Maske bleibt er blau.
#[test]
fn maske_faerbt_nur_den_stoff() {
    let Ok(mut off) = Offscreen::open(W, H) else {
        return;
    };
    // Vier Spalten: Umhang, Fell, Schild, Rock; gerade Normalen, die Deckkraft trägt die Maske
    let color = [
        [29, 63, 148, 255],
        [138, 82, 48, 255],
        [39, 80, 180, 255],
        [51, 80, 138, 255],
    ]
    .concat();
    let masked = [179, 2, 255, 128].map(|m| [128, 128, 128, m]).concat();
    let plain = [128, 128, 128, 255].repeat(4);
    let mut shot = |normal: &[u8], cloth: Cloth| {
        let c = off.canvas();
        let img = c.texture_pair(&color, Some(normal), 4, 1);
        assert!(c.scene(&scene(0.0)));
        let whole = Affine {
            a: 480.0,
            d: 1080.0,
            ..Affine::IDENTITY
        };
        let body = Paint {
            cloth,
            ..Paint::new(Art::Body)
        };
        c.paint(Some(img), Rect::new(0.0, 0.0, 4.0, 1.0), whole, &body);
        let px = off.shoot().expect("Bild lesen");
        [240, 720, 1200, 1680].map(|x| {
            let i = ((H / 2) * W + x * W / 1920) as usize * 4;
            [px[i], px[i + 1], px[i + 2]].map(i32::from)
        })
    };
    let near = |a: [i32; 3], b: [i32; 3]| a.iter().zip(b).all(|(a, b)| (a - b).abs() <= 2);
    let blue = shot(&plain, Cloth::None);
    let same = shot(&masked, Cloth::Plain);
    assert!(blue.iter().zip(same).all(|(a, b)| near(*a, b)), "{blue:?} {same:?}");
    let red = shot(&masked, Cloth::Dyed([0.651, 0.157, 0.235]));
    assert!(near(red[1], blue[1]), "das Fell bleibt: {red:?} {blue:?}");
    for i in [0, 2, 3] {
        assert!(
            blue[i][2] > blue[i][0] && red[i][0] > red[i][2],
            "Spalte {i}: {red:?} {blue:?}"
        );
    }
    let green = shot(&masked, Cloth::Dyed([0.2, 0.6, 0.25]));
    assert!(
        green[0][1] > green[0][0] && green[0][1] > green[0][2],
        "eine Farbangabe genügt: {green:?}"
    );
}
