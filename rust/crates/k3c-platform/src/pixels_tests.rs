//! Verkleinerungsstufen und Streifen.

use super::*;
use crate::{Canvas, Frame};

#[test]
fn halbieren_mittelt_vier_punkte() {
    let px = [[0u8; 4], [4; 4], [8; 4], [12; 4]].concat();
    assert_eq!(halve(&px, 2, 2), vec![6; 4]);
    assert_eq!(halve(&px, 4, 1), vec![2, 2, 2, 2, 10, 10, 10, 10]);
}

#[test]
fn stufen_enden_beim_kleinsten_mass() {
    let sizes = |w, h| {
        let p = Pixels::shrunk(vec![9; (w * h * 4) as usize], w, h);
        let n = u32::try_from(p.levels().len()).unwrap();
        for l in 0..n {
            let (lw, lh) = p.level_size(l);
            assert_eq!(
                p.levels()[l as usize].len(),
                (lw * lh * 4) as usize,
                "{w}x{h} Stufe {l}"
            );
        }
        n
    };
    assert_eq!([sizes(16, 8), sizes(7, 3), sizes(5, 1)], [3, 2, 1]);
    assert_eq!(
        Pixels::shrunk(vec![0; 16 * 16 * 4], 16, 16).bytes(),
        16 * 16 * 4 * 21 / 16
    );
}

#[test]
fn streifen_liefern_ihre_zeilen_und_ausserhalb_nichts() {
    let rows: Vec<u8> = (0..4u8).flat_map(|y| [y; 8]).collect();
    let pixels = Arc::new(Pixels::flat(rows, 2, 4));
    let strip = |level, rows| Strip {
        pixels: Arc::clone(&pixels),
        normal: false,
        level,
        rows,
    };
    assert_eq!(strip(0, 1..3).data(), (2, &[[1u8; 8], [2; 8]].concat()[..]));
    assert_eq!(strip(0, 3..5).bytes(), 0, "über das Bild hinaus");
    assert_eq!(strip(1, 0..1).bytes(), 0, "Stufe fehlt");
}

/// Der Platz zählt mit allen Stufen und Normalen, bevor der erste Streifen da ist; Freigeben nimmt auch wartende mit.
#[test]
fn platz_streifen_und_freigeben() {
    let mut f = Frame::new();
    let pixels = Arc::new(Pixels::shrunk(vec![1; 16 * 16 * 4], 16, 16));
    let (a, b) = (f.texture_space(&pixels, true), f.texture_space(&pixels, false));
    assert_eq!(f.memory(), 3 * pixels.bytes());
    for t in [a, b] {
        f.texture_rows(
            t,
            Strip {
                pixels: Arc::clone(&pixels),
                normal: false,
                level: 0,
                rows: 0..8,
            },
        );
    }
    f.free_texture(b);
    assert_eq!(f.memory(), 2 * pixels.bytes());
    assert_eq!(
        f.take_spaces().map(|s| (s.id, s.levels, s.normal)).collect::<Vec<_>>(),
        [(a, 3, true)]
    );
    assert_eq!(
        f.take_strips().map(|(t, s)| (t, s.bytes())).collect::<Vec<_>>(),
        [(a, 512)]
    );
}
