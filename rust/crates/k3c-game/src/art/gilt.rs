//! Gold auf der lebenden Welt: Schrift mit metallischem Verlauf, Zierlinie, Raute und Krone. Menü, Film und Anzeige nutzen
//! dieselben Formen, damit alles aus einer Hand wirkt.

use k3c_platform::{Canvas, Rect};

use super::Font;

/// Verlauf einer Schrift von oben nach unten.
pub type Tones = [u32; 6];
/// Gold: Titel, Auswahl, Morgen und Tag.
pub const GILT: Tones = [0xfff0c4, 0xffe19c, 0xf6c877, 0xe8aa56, 0xd48f42, 0xba7434];
/// Glut: Dämmerung und Gefahr.
pub const EMBER: Tones = [0xffe2b0, 0xffc07a, 0xfa9a54, 0xe8733c, 0xc9502f, 0x9c3426];
/// Silber: Nacht.
pub const SILVER: Tones = [0xf6fbff, 0xdcecf4, 0xbcd6e4, 0x98bace, 0x7499b4, 0x587c9a];
/// Stahlblau: der Tank.
pub const STEEL: Tones = [0xeef6ff, 0xcbe0f6, 0xa3c5e8, 0x7ba5d2, 0x5a85b4, 0x426894];
/// Warmes Weißgold, das unten ins Grüne geht: der Heiler.
pub const BALM: Tones = [0xfffdf0, 0xfff5cf, 0xf0f0b8, 0xcfe39c, 0x9fca86, 0x70a86c];
const GOLD: Color = rgb(0xe9b965);

/// Vormultiplizierte Farbe.
type Color = [u8; 4];

const fn rgb(v: u32) -> Color {
    [(v >> 16) as u8, (v >> 8) as u8, v as u8, 255]
}

/// Farbe mit Deckkraft `a`, weiter vormultipliziert (`Font::draw`).
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn fade(c: Color, a: f64) -> Color {
    c.map(|v| (f64::from(v) * a.clamp(0.0, 1.0)) as u8)
}

/// Gerade Farbe mit Deckkraft für Flächen.
#[allow(clippy::cast_possible_truncation)]
fn tint(c: Color) -> [f32; 4] {
    let a = f32::from(c[3]).max(1.0);
    [
        f32::from(c[0]) / a,
        f32::from(c[1]) / a,
        f32::from(c[2]) / a,
        f32::from(c[3]) / 255.0,
    ]
}

/// Bis zu dieser Schriftgröße hat der Verlauf so viele Streifen wie Töne; darüber höchstens `STRIP` Pixel hohe, sonst
/// sähe man in großer Schrift und in 4K einzelne Bänder.
const PLAIN_PX: f64 = 52.0;
const STRIP: f64 = 3.5;
const MOST_STRIPS: f64 = 28.0;

/// Zahl der Streifen für die Schriftgröße `size` über die Höhe `span`.
fn strips(size: f64, span: f64) -> usize {
    let n = Tones::default().len();
    if size <= PLAIN_PX {
        return n;
    }
    n.max((span / STRIP).ceil().min(MOST_STRIPS) as usize)
}

/// Ton in der Mitte des Streifens `i` von `n`, zwischen den Tönen gemischt.
#[allow(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss
)]
fn tone(tones: &Tones, i: usize, n: usize) -> Color {
    let last = tones.len() - 1;
    let t = ((i as f64 + 0.5) / n as f64 * tones.len() as f64 - 0.5).clamp(0.0, last as f64);
    let (from, part) = (t as usize, t.fract());
    let (a, b) = (rgb(tones[from]), rgb(tones[(from + 1).min(last)]));
    std::array::from_fn(|c| (f64::from(a[c]) + (f64::from(b[c]) - f64::from(a[c])) * part).round() as u8)
}

/// Konvexe Fläche mit weicher Kante: vier Lagen von etwas größer bis etwas kleiner, zusammen eine Rampe von gut einem
/// Pixel. Die Plattform glättet Vielecke nicht selbst.
#[allow(clippy::cast_possible_truncation)]
pub fn facet(dst: &mut dyn Canvas, points: &[[f64; 2]], clr: [f32; 4]) {
    const LAGEN: [(f64, f32); 4] = [(0.6, 0.25), (0.2, 0.34), (-0.2, 0.5), (-0.6, 1.0)];
    const MOST: usize = 8;
    let n = points.len();
    if !(3..=MOST).contains(&n) {
        return;
    }
    for (d, share) in LAGEN {
        let mut out = [[0.0_f32; 2]; MOST];
        for (i, q) in out[..n].iter_mut().enumerate() {
            *q = shifted(points[(i + n - 1) % n], points[i], points[(i + 1) % n], d).map(|v| v as f32);
        }
        dst.fill_path(&out[..n], [clr[0], clr[1], clr[2], clr[3] * share]);
    }
}

/// Die Ecke `p` zwischen `a` und `b`, wenn beide Kanten um `d` nach außen rücken (Umlauf im Uhrzeigersinn am Bildschirm).
fn shifted(a: [f64; 2], p: [f64; 2], b: [f64; 2], d: f64) -> [f64; 2] {
    let normal = |u: [f64; 2], v: [f64; 2]| {
        let (x, y) = (v[0] - u[0], v[1] - u[1]);
        let l = x.hypot(y).max(1e-9);
        [y / l, -x / l]
    };
    let (m, n) = (normal(a, p), normal(p, b));
    let q = d / (1.0 + m[0] * n[0] + m[1] * n[1]).max(0.2);
    [p[0] + (m[0] + n[0]) * q, p[1] + (m[1] + n[1]) * q]
}

/// Der Teil von `r` im Ausschnitt `outer`; `None`, wenn nichts übrig bleibt.
fn within(r: Rect, outer: Option<Rect>) -> Option<Rect> {
    let Some(o) = outer else {
        return Some(r);
    };
    let (x0, y0) = (r.x.max(o.x), r.y.max(o.y));
    let (x1, y1) = ((r.x + r.w).min(o.x + o.w), (r.y + r.h).min(o.y + o.h));
    (x1 > x0 && y1 > y0).then(|| Rect::new(x0, y0, x1 - x0, y1 - y0))
}

/// Schrift mit metallischem Verlauf `tones` und weichem Schatten, linke obere Ecke bei `at`.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub fn draw(dst: &mut dyn Canvas, font: &mut Font, tones: Tones, s: &str, at: (f64, f64), size: f64, a: f64) {
    let (x, y) = at;
    let d = size * 0.035;
    font.draw(dst, s, x + d, y + 1.6 * d, size, fade(rgb(0x000000), 0.45 * a));
    if font.fallback {
        font.draw(dst, s, x, y, size, fade(rgb(tones[2]), a));
        return;
    }
    let (w, h) = font.measure(s, size);
    let (top, span) = (y + 0.16 * h, 0.74 * h);
    let count = strips(size, span);
    let n = count as f64;
    let outer = dst.clip_area(); // die Bildhälfte des Spielers gilt danach weiter
    for i in 0..count {
        let from = if i == 0 {
            y - h
        } else {
            (top + span * i as f64 / n).round()
        };
        let to = if i + 1 == count {
            y + 2.0 * h
        } else {
            (top + span * (i + 1) as f64 / n).round()
        };
        let strip = Rect::new(
            (x - size) as f32,
            from as f32,
            (w + 2.0 * size) as f32,
            (to - from) as f32,
        );
        let Some(strip) = within(strip, outer) else {
            continue;
        };
        dst.clip(Some(strip));
        font.draw(dst, s, x, y, size, fade(tone(&tones, i, count), a));
    }
    dst.clip(outer);
}

/// Feine Linie, die zu einem oder beiden Enden ausläuft.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub fn rule(dst: &mut dyn Canvas, x: (f64, f64), y: f64, h: f64, (left, right): (bool, bool), a: f64) {
    const N: usize = 24;
    let step = (x.1 - x.0) / N as f64;
    for i in 0..N {
        let t = (i as f64 + 0.5) / N as f64;
        let l = if left { (t * 3.0).min(1.0) } else { 1.0 };
        let r = if right { ((1.0 - t) * 3.0).min(1.0) } else { 1.0 };
        let from = x.0 + i as f64 * step;
        dst.rect(
            Rect::new(from as f32, y as f32, step as f32, h as f32),
            tint(fade(GOLD, 0.85 * a * l * r)),
        );
    }
}

/// Raute als Zierpunkt.
pub fn gem(dst: &mut dyn Canvas, x: f64, y: f64, r: f64, a: f64) {
    let p = |dx: f64, dy: f64| [x + dx, y + dy];
    facet(
        dst,
        &[p(0.0, -r), p(r, 0.0), p(0.0, r), p(-r, 0.0)],
        tint(fade(rgb(0xffe6a8), a)),
    );
}

/// Krone mit drei Zacken, Mitte unten bei `(x, y)`, Breite `w`.
#[allow(clippy::cast_possible_truncation)]
pub fn crown(dst: &mut dyn Canvas, x: f64, y: f64, w: f64, a: f64) {
    let (light, dark) = (tint(fade(rgb(0xffdf98), a)), tint(fade(rgb(0xc98b42), a)));
    let p = |u: f64, v: f64| [(x + u * w) as f32, (y - v * w) as f32];
    for (u, half, top) in [(-0.36, 0.15, 0.56), (0.0, 0.18, 0.72), (0.36, 0.15, 0.56)] {
        let q = |u: f64, v: f64| [x + u * w, y - v * w];
        facet(dst, &[q(u - half, 0.16), q(u, top), q(u + half, 0.16)], light);
        let (dot, r) = (q(u * 1.12, top + 0.05), 0.055 * w);
        let ring: [[f64; 2]; 8] = std::array::from_fn(|i| {
            let (s, c) = (i as f64 * std::f64::consts::FRAC_PI_4).sin_cos();
            [dot[0] + r * c, dot[1] + r * s]
        });
        facet(dst, &ring, light);
    }
    let (l, t) = (p(-0.46, 0.20), (0.13 * w) as f32);
    dst.rect(Rect::new(l[0], l[1], (0.92 * w) as f32, t), light);
    let b = p(-0.46, 0.05);
    dst.rect(Rect::new(b[0], b[1], (0.92 * w) as f32, (0.05 * w) as f32), dark);
}

#[cfg(test)]
#[path = "gilt_tests.rs"]
mod gilt_tests;
