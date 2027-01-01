//! Lage und Bewegung der Tafel (B-1432): das Tuch hängt über der Krone am Mast, der aus dem Schild wächst. Reine Rechnung;
//! Maße in Pixeln bei 1080 Zeilen ab der Mitte der Oberkante des Tuchs.

use super::layout::Rect;
use crate::view::board::Sign;
use crate::view::cell::Cell;

/// Höhe der Krone über dem Boden in Units und Luft zwischen ihr und den Fransen.
const KING_TOP: f64 = 4.0;
const OVER_CROWN: f64 = 18.0;
/// Was unter dem Tuch noch hängt: die Fransen.
pub(super) const FRINGE: f64 = 9.0;
/// Oberkante des Tuchs unter der Achse des Querholzes.
pub(super) const UNDER_POLE: f64 = 4.0;
/// Überstand des Querholzes samt Spitze je Seite und nach oben.
const POLE_OVER: f64 = 46.0;
const POLE_UP: f64 = 16.0;
/// Abstand des Masts zur Mitte des Tuchs: Die Tafel hängt zum König hin.
const MAST_ASIDE: f64 = 365.0;
/// So weit vom Rand des Tuchs muss der Mast bleiben.
const MAST_IN: f64 = 60.0;
/// Freier Rand links (Beutel, Vorrat) und rechts (Uhr).
const LEFT: f64 = 196.0;
const RIGHT: f64 = 120.0;

/// Maße der Fassung: `flat` für zwei Ansichten.
pub(super) fn size(flat: bool) -> (f64, f64) {
    if flat { (846.0, 139.0) } else { (928.0, 226.0) }
}

/// Lage der Tafel im Fenster.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Spot {
    /// Mitte des Tuchs
    pub x: f64,
    /// Achse des Querholzes, wenn die Tafel offen ist
    pub y: f64,
    /// Ort des Masts und Spitze des Schilds
    pub mast: f64,
    pub foot: f64,
    pub k: f64,
    pub flat: bool,
}

impl Spot {
    /// Platz der Tafel am Schild `s` in der Zelle `c` für einen König, der bei `king` hielt.
    pub fn of(c: &Cell, (s, king): (&Sign, f64), k: f64, flat: bool) -> Spot {
        let (w, h) = size(flat);
        let mast = c.camera.screen_x(s.x);
        let away = if king > s.x { 1.0 } else { -1.0 };
        let half = (w / 2.0 + POLE_OVER) * k;
        let (l, r) = (
            c.rect.min.x as f64 + LEFT * k + half,
            c.rect.max.x as f64 - RIGHT * k - half,
        );
        let near = (w / 2.0 - MAST_IN) * k;
        // Am Rand des Bilds rutscht das Tuch am Mast entlang, bleibt aber an ihm hängen
        let x = (mast + away * MAST_ASIDE * k)
            .max(l)
            .min(r.max(l))
            .clamp(mast - near, mast + near);
        let crown = c.screen_y(KING_TOP);
        let top = c.rect.min.y as f64 + (POLE_UP + 6.0) * k;
        Spot {
            x,
            y: (crown - (OVER_CROWN + FRINGE + h + UNDER_POLE) * k).max(top),
            mast,
            foot: c.screen_y(s.top),
            k,
            flat,
        }
    }

    /// Der Platz, den die offene Tafel im Fenster braucht.
    pub fn rect(&self) -> Rect {
        let (w, h) = size(self.flat);
        let half = (w / 2.0 + POLE_OVER) * self.k;
        let high = (POLE_UP + UNDER_POLE + h + FRINGE) * self.k;
        Rect::new(self.x - half, self.y - POLE_UP * self.k, 2.0 * half, high)
    }
}

/// Weich an, länger aus: ruhig, ohne Ruck beim ersten Bild.
fn soft(t: f64) -> f64 {
    let u = t.clamp(0.0, 1.0).powf(0.8);
    u * u * (3.0 - 2.0 * u)
}

/// Weiche Stufe von `a` nach `b`.
pub(super) fn ramp(a: f64, b: f64, t: f64) -> f64 {
    let u = ((t - a) / (b - a)).clamp(0.0, 1.0);
    u * u * (3.0 - 2.0 * u)
}

/// Stand der Bewegung bei `t` (0 zu, 1 offen).
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Pose {
    /// wie hoch das Querholz schon steht
    pub up: f64,
    /// wie weit das Tuch ausgerollt ist
    pub down: f64,
    /// Breite: Das Querholz wächst aus der kleinen Rolle des Schilds
    pub wide: f64,
}

impl Pose {
    pub fn at(t: f64) -> Pose {
        Pose {
            up: soft(t / 0.58),
            down: soft((t - 0.26) / 0.74),
            wide: 0.05 + 0.95 * soft((t - 0.13) / 0.4),
        }
    }
}

/// Freier Streifen neben der Tafel für die Zeile des Tages: linker Rand und Breite, auf der breiteren Seite.
pub(super) fn beside(cell: Rect, board: Rect, (left, right, gap): (f64, f64, f64)) -> (f64, f64) {
    let a = board.x - gap - (cell.x + left);
    let from = board.x + board.w + gap;
    let b = cell.x + cell.w - right - from;
    if a > b { (left, a) } else { (from - cell.x, b) }
}
