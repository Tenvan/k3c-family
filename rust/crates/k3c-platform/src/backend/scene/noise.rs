//! Rauschbild der gemalten Szene: 256 × 256 Punkte, läuft in beide Richtungen ohne Naht um. Vier Lagen in den Kanälen,
//! rot grob (8 Zellen) bis Deckkraft fein (64 Zellen). Fest gerechnet, kein Zufall zur Laufzeit.

pub const SIZE: u32 = 256;

fn hash(x: u32, y: u32, seed: u32) -> f32 {
    let mut h = x
        .wrapping_mul(374_761_393)
        .wrapping_add(y.wrapping_mul(668_265_263))
        .wrapping_add(seed.wrapping_mul(1_274_126_177));
    h = (h ^ (h >> 13)).wrapping_mul(1_274_126_177);
    h ^= h >> 16;
    h as f32 / u32::MAX as f32
}

/// Wertrauschen mit `cells` Zellen je Kachel an der Stelle (x, y) in Punkten.
fn value(x: u32, y: u32, cells: u32) -> f32 {
    let step = SIZE / cells;
    let (cx, cy) = (x / step, y / step);
    let smooth = |v: u32| {
        let f = ((v % step) as f32 + 0.5) / step as f32;
        f * f * (3.0 - 2.0 * f)
    };
    let (u, v) = (smooth(x), smooth(y));
    let at = |i: u32, j: u32| hash((cx + i) % cells, (cy + j) % cells, cells);
    let top = at(0, 0) + (at(1, 0) - at(0, 0)) * u;
    let low = at(0, 1) + (at(1, 1) - at(0, 1)) * u;
    top + (low - top) * v
}

/// Die Bildpunkte als RGBA8.
pub fn pixels() -> Vec<u8> {
    let mut out = Vec::with_capacity((SIZE * SIZE * 4) as usize);
    for y in 0..SIZE {
        for x in 0..SIZE {
            out.extend([8, 16, 32, 64].map(|c| (value(x, y, c) * 255.0) as u8));
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn laeuft_ohne_naht_um() {
        let px = pixels();
        let at = |x: u32, y: u32, c: usize| i32::from(px[((y * SIZE + x) * 4) as usize + c]);
        for i in 0..SIZE {
            assert!((at(0, i, 0) - at(SIZE - 1, i, 0)).abs() < 24, "Zeile {i}");
            assert!((at(i, 0, 0) - at(i, SIZE - 1, 0)).abs() < 24, "Spalte {i}");
        }
        let (lo, hi) = px.iter().fold((255, 0), |(a, b), v| (a.min(*v), b.max(*v)));
        assert!(lo < 20 && hi > 235, "{lo} {hi}");
    }
}
