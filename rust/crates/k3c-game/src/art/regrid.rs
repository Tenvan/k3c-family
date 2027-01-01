//! Legt die Bilder einer Bewegung beim Laden dichter: Der Maler füllt Zeilen von 4096 Punkten, die letzte bleibt oft fast leer
//! (18 Bilder in zwei Zeilen zu 15). Dasselbe Bild in zwei Zeilen zu 9 braucht nur den Platz seiner Bilder (B-1422).

use super::png::Rgba;

/// Größte Kante eines Blatts in Punkten; der Maler hält sie in der Breite ein.
const EDGE: i64 = 4096;

/// Bilder je Zeile, mit denen am wenigsten leer bleibt; bei gleichem Platz die breiteste Zeile. Nie mehr als `columns`.
pub(super) fn columns(frames: i64, columns: i64, frame_h: i64) -> i64 {
    let (frames, most) = (frames.max(1), columns.clamp(1, frames.max(1)));
    let rows = |c: i64| (frames + c - 1) / c;
    let fits = |c: &i64| *c == most || rows(*c) * frame_h <= EDGE;
    (1..=most)
        .rev()
        .filter(fits)
        .min_by_key(|c| c * rows(*c))
        .unwrap_or(most)
}

/// Dasselbe Blatt mit `to` statt `from` Bildern je Zeile, ohne Rand rechts und unten.
pub(super) fn regrid(img: Rgba, frames: i64, frame: (i64, i64), from: i64, to: i64) -> Rgba {
    let size = |v: i64| usize::try_from(v.max(1)).unwrap_or(1);
    let (n, w, h, from, to) = (size(frames), size(frame.0), size(frame.1), size(from), size(to));
    let (wide, high) = (w * to, h * n.div_ceil(to));
    let stride = img.width as usize;
    if from == to || stride < w * from.min(n) {
        return img;
    }
    let mut pix = vec![0; wide * high * 4];
    for i in 0..n {
        let (sx, sy) = (i % from * w, i / from * h);
        let (dx, dy) = (i % to * w, i / to * h);
        for y in 0..h {
            let (s, d) = (((sy + y) * stride + sx) * 4, ((dy + y) * wide + dx) * 4);
            pix[d..d + w * 4].copy_from_slice(&img.pix[s..s + w * 4]);
        }
    }
    let edge = |v: usize| u32::try_from(v).unwrap_or(u32::MAX);
    Rgba {
        width: edge(wide),
        height: edge(high),
        pix,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dichtestes_raster() {
        assert_eq!(columns(18, 15, 175), 9);
        assert_eq!(columns(18, 18, 175), 18, "eine volle Zeile bleibt");
        assert_eq!(
            columns(35, 17, 206),
            7,
            "fünf volle Zeilen statt drei mit sechzehn leeren"
        );
        assert_eq!(columns(13, 12, 2000), 7, "höher als 4096 wird kein Blatt");
        assert_eq!(columns(0, 0, 10), 1);
    }

    /// Jedes Bild behält seine Punkte, nur sein Platz ändert sich.
    #[test]
    fn bilder_bleiben_gleich() {
        // 5 Bilder zu 2 × 2, 4 je Zeile; jeder Punkt trägt die Nummer seines Bildes
        let mut img = Rgba {
            width: 8,
            height: 4,
            pix: vec![0; 8 * 4 * 4],
        };
        for i in 0..5 {
            for (x, y) in [(0, 0), (1, 0), (0, 1), (1, 1)] {
                let at = ((i / 4 * 2 + y) * 8 + i % 4 * 2 + x) * 4;
                img.pix[at..at + 4].fill(u8::try_from(i + 1).unwrap());
            }
        }
        let out = regrid(img, 5, (2, 2), 4, 3);
        assert_eq!((out.width, out.height), (6, 4));
        let first = |i: usize| out.pix[((i / 3 * 2) * 6 + i % 3 * 2) * 4];
        assert_eq!([0, 1, 2, 3, 4, 5].map(first), [1, 2, 3, 4, 5, 0]);
    }
}
