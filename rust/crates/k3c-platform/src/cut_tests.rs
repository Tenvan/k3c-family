use std::sync::Arc;

use super::*;
use crate::{Canvas, Frame, Pixels};

/// 3 Bilder zu 30 × 20, zwei je Zeile; `boxes` je Bild: links, oben, Breite, Höhe. Jeder Punkt trägt seine Stelle.
fn sheet(boxes: [(usize, usize, usize, usize); 3]) -> (Vec<u8>, Grid) {
    let (w, h) = (60, 40);
    let mut px = vec![0; w * h * 4];
    for (i, (bx, by, bw, bh)) in boxes.into_iter().enumerate() {
        for (x, y) in (0..bh).flat_map(|y| (0..bw).map(move |x| (x, y))) {
            let (sx, sy) = (i % 2 * 30 + bx + x, i / 2 * 20 + by + y);
            let at = (sy * w + sx) * 4;
            px[at..at + 4].copy_from_slice(&[sx as u8 + 1, sy as u8 + 1, i as u8, 255]);
        }
    }
    let grid = Grid {
        frames: 3,
        frame: (30, 20),
        columns: 2,
    };
    (px, grid)
}

const BOXES: [(usize, usize, usize, usize); 3] = [(10, 6, 5, 7), (0, 0, 30, 4), (20, 12, 3, 3)];

/// Jeder farbige Punkt steht nach der Umrechnung an derselben Stelle auf dem Schirm wie vorher, auch gedreht.
#[test]
fn jeder_punkt_bleibt_wo_er_war() {
    let (px, grid) = sheet(BOXES);
    let cut = Cut::new(&px, (60, 40), grid);
    let tight = cut.apply(&px, 60);
    assert!(cut.size().0 * cut.size().1 < 60 * 40, "{:?}", cut.size());
    let tf = Affine {
        a: 0.5,
        b: -2.0,
        c: 1.5,
        d: 0.25,
        tx: 7.0,
        ty: -3.0,
    };
    for (i, (bx, by, bw, bh)) in BOXES.into_iter().enumerate() {
        let src = Rect::new((i % 2 * 30) as f32, (i / 2 * 20) as f32, 30.0, 20.0);
        let (to, moved) = cut.place(src, tf).unwrap();
        for (x, y) in (0..bh).flat_map(|y| (0..bw).map(move |x| (bx + x, by + y))) {
            let old = ((src.y as usize + y) * 60 + src.x as usize + x) * 4;
            // gleiche Stelle auf dem Schirm: im neuen Ausschnitt um dessen Verschiebung früher
            let (dx, dy) = (moved.tx - tf.tx, moved.ty - tf.ty);
            let det = tf.a * tf.d - tf.b * tf.c;
            let (ox, oy) = ((tf.d * dx - tf.b * dy) / det, (tf.a * dy - tf.c * dx) / det);
            let (nx, ny) = (to.x + x as f32 - ox, to.y + y as f32 - oy);
            let new = (ny.round() as usize * cut.size().0 + nx.round() as usize) * 4;
            assert_eq!(tight[new..new + 4], px[old..old + 4], "Bild {i} Punkt {x},{y}");
        }
    }
}

/// Kleinere Stufen des dichten Blatts sind Punkt für Punkt die des ganzen: Lage und Größe sind Vielfache von vier.
#[test]
fn stufen_bleiben_gleich() {
    let (px, grid) = sheet(BOXES);
    let cut = Cut::new(&px, (60, 40), grid);
    let whole = Pixels::shrunk(px.clone(), 60, 40);
    let (w, h) = cut.size();
    let tight = Pixels::shrunk(cut.apply(&px, 60), w as u32, h as u32);
    for p in &cut.parts {
        for level in 0..3usize {
            let (a, b) = (&whole.levels()[level], &tight.levels()[level]);
            for (x, y) in (0..p.size.1 >> level).flat_map(|y| (0..p.size.0 >> level).map(move |x| (x, y))) {
                let (sx, sy) = ((p.from.0 >> level) + x, (p.from.1 >> level) + y);
                if sx < 60 >> level && sy < 40 >> level {
                    let old = (sy * (60 >> level) + sx) * 4;
                    let new = (((p.to.1 >> level) + y) * (w >> level) + (p.to.0 >> level) + x) * 4;
                    assert_eq!(a[old..old + 4], b[new..new + 4], "Stufe {level}");
                }
            }
        }
    }
}

#[test]
fn stuecke_liegen_nicht_uebereinander() {
    let (px, grid) = sheet(BOXES);
    let cut = Cut::new(&px, (60, 40), grid);
    for (i, p) in cut.parts.iter().enumerate() {
        assert!(p.to.0 + p.size.0 <= cut.size().0 && p.to.1 + p.size.1 <= cut.size().1);
        for q in &cut.parts[..i] {
            let apart = |a: usize, al: usize, b: usize, bl: usize| a + al <= b || b + bl <= a;
            assert!(
                apart(p.to.0, p.size.0, q.to.0, q.size.0) || apart(p.to.1, p.size.1, q.to.1, q.size.1),
                "{p:?} {q:?}"
            );
        }
    }
}

/// Die Zeichenfläche rechnet selbst um; ein leeres Bild zeichnet nichts, deckend schwarze Glut gilt als leer.
#[test]
fn zeichenflaeche_rechnet_um() {
    let (mut px, grid) = sheet([(10, 6, 5, 7), (0, 0, 0, 0), (20, 12, 3, 3)]);
    for p in px.as_chunks_mut::<4>().0 {
        p[3] = 255;
    }
    let cut = Arc::new(Cut::new(&px, (60, 40), grid));
    let (w, h) = cut.size();
    let pixels = Pixels::shrunk(cut.apply(&px, 60), w as u32, h as u32).with_cut(Arc::clone(&cut));
    let mut f = Frame::new();
    let t = f.texture_space(&pixels, None);
    f.sprite_tf(t, Rect::new(30.0, 0.0, 30.0, 20.0), Affine::IDENTITY, [1.0; 4]);
    f.sprite(
        t,
        Rect::new(0.0, 0.0, 30.0, 20.0),
        Rect::new(100.0, 50.0, 60.0, 40.0),
        [1.0; 4],
    );
    f.finish();
    let all: Vec<_> = f.instances().collect();
    let [q] = all[..] else {
        panic!("ein Bild erwartet: {all:?}");
    };
    // Kasten ab (10, 6): Rand 2, auf Vielfache von vier: ab (8, 4) bis (20, 16), doppelt so groß gezeichnet
    assert_eq!(q.t[..2], [116.0, 58.0]);
    assert_eq!([q.m[0], q.m[3]], [24.0, 24.0]);
}

#[test]
fn volles_blatt_waechst_nicht() {
    let grid = Grid {
        frames: 1,
        frame: (62, 40),
        columns: 1,
    };
    let cut = Cut::new(&[200; 62 * 40 * 4], (62, 40), grid);
    assert_eq!(cut.size(), (64, 40));
}
