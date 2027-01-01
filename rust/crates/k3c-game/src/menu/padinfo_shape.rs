//! Maße der Seite Controller-Info: Felder der Controller, Umriss und Lage der Tasten (`padinfo_draw.rs` zeichnet sie).

use k3c_platform::{PadButton, PadKind};

/// Feld eines Controllers (px bei 1080p) und der Platz aller Felder auf der Seite: links, oben, Breite, Höhe.
pub(super) const FIELD: (f64, f64) = (760.0, 622.0);
pub(super) const AREA: (f64, f64, f64, f64) = (170.0, 262.0, 1580.0, 738.0);
/// Rechte Hälfte des Umrisses, von oben Mitte bis unten Mitte; Mitte des Controllers bei (0, 0).
const HALF: [(f64, f64); 11] = [
    (0.0, -128.0),
    (120.0, -132.0),
    (212.0, -140.0),
    (276.0, -96.0),
    (318.0, 10.0),
    (342.0, 130.0),
    (316.0, 206.0),
    (252.0, 204.0),
    (186.0, 138.0),
    (96.0, 120.0),
    (0.0, 120.0),
];

/// Lage des Felds `i` von `n`: linke obere Ecke und Maßstab gegenüber 1080p.
pub(super) fn field(i: usize, n: usize) -> (f64, f64, f64) {
    let (cols, rows) = if n <= 2 { (2, 1) } else { (2, 2) };
    let (w, h) = (AREA.2 / f64::from(cols), AREA.3 / f64::from(rows));
    let k = (w / FIELD.0).min(h / FIELD.1).min(1.0);
    let (col, row) = (i % 2, i / 2);
    let wide = |v: usize| if v == 0 { 0.0 } else { 1.0 };
    (AREA.0 + wide(col) * w, AREA.1 + wide(row) * h, k)
}

/// Der glatte Umriss als Punktfolge um die Mitte (Catmull-Rom durch `HALF` und ihr Spiegelbild).
pub(super) fn outline() -> Vec<(f64, f64)> {
    const PARTS: u32 = 6;
    let mirror = HALF[1..HALF.len() - 1].iter().rev().map(|(x, y)| (-x, *y));
    let ring: Vec<(f64, f64)> = HALF.iter().copied().chain(mirror).collect();
    let n = ring.len();
    let mut out = Vec::with_capacity(n * PARTS as usize);
    for i in 0..n {
        let (a, b, c, d) = (ring[(i + n - 1) % n], ring[i], ring[(i + 1) % n], ring[(i + 2) % n]);
        for s in 0..PARTS {
            let t = f64::from(s) / f64::from(PARTS);
            let mix = |a: f64, b: f64, c: f64, d: f64| {
                0.5 * (2.0 * b
                    + (c - a) * t
                    + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t
                    + (3.0 * b - a - 3.0 * c + d) * t * t * t)
            };
            out.push((mix(a.0, b.0, c.0, d.0), mix(a.1, b.1, c.1, d.1)));
        }
    }
    out
}

/// Lage der vier Tasten rechts: Beim Switch Pro Controller sitzen A und B sowie X und Y andersherum.
pub(super) fn faces(kind: PadKind) -> [(PadButton, &'static str, &'static str, f64, f64); 4] {
    let [low, right, left, high] = [(0.0, 46.0), (46.0, 0.0), (-46.0, 0.0), (0.0, -46.0)];
    let (a, b, x, y) = match kind {
        PadKind::Xbox => (low, right, left, high),
        PadKind::SwitchPro => (right, low, high, left),
    };
    [
        (PadButton::A, "anzeige/taste", "a", a.0, a.1),
        (PadButton::B, "anzeige/taste-pad", "b", b.0, b.1),
        (PadButton::X, "anzeige/taste-pad", "x", x.0, x.1),
        (PadButton::Y, "anzeige/taste-pad", "y", y.0, y.1),
    ]
}

/// Beschriftung einer Taste ohne gemaltes Blatt.
pub(super) fn letter(b: PadButton) -> &'static str {
    match b {
        PadButton::A => "A",
        PadButton::B => "B",
        PadButton::X => "X",
        PadButton::Y => "Y",
        PadButton::Up => "↑",
        PadButton::Down => "↓",
        PadButton::Left => "←",
        PadButton::Right => "→",
        _ => "≡",
    }
}
