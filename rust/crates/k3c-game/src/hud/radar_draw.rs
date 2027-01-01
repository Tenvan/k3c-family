//! Zeichnen des Radars in der gemalten Welt (B-1387): eine feine Bahn auf dem Wasser, unten in jeder Bildhälfte über deren
//! ganze Breite; darauf die Zeichen aus `radar_plan.rs`, ein Lichtschein über dem Ausschnitt der Kamera und der Lichtring
//! unter dem eigenen König. Blätter: `anzeige/radar`, `anzeige/radar-band`.

use k3c_platform::Canvas;

use super::Hud;
use super::layout::Rect;
use super::leanart::{Lay, lay};
use super::radar::{RadarKind, radar_view};
use super::radar_plan::{Sign, track_x};
use super::state::SeatState;
use crate::art::cloak::cloak;
use crate::art::gilt::facet;
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;
use crate::view::companion::number;

/// Höhe über dem unteren Rand, die das Radar braucht (Pixel bei 1080 Zeilen): Darüber beginnen die übrigen Anzeigen.
pub(super) const RADAR_TOP: f64 = 98.0;
/// Wasserlinie der Bahn über dem unteren Rand; darunter liegen Spiegelung und der Rand mancher Fernseher.
const WATER: f64 = 38.0;
/// Pixel je Einheit der Blätter: Die Zeichen sind so rund 45 Punkte hoch.
const SIZE: f64 = 0.88;
/// Breite der Blätter in Einheiten: das feste Ende der Bahn, ihre Kachel und der Lichtschein bei voller Deckkraft.
const END: f64 = 56.0;
const TILE: f64 = 192.0;
const LIGHT: f64 = 192.0;

/// Die Blätter des Radars (`None`: nicht gemalt).
#[derive(Clone, Copy, Debug, Default)]
pub(super) struct RadarArt {
    signs: [Option<Clip>; Sign::ALL.len()],
    light: Option<Clip>,
    left: Option<Clip>,
    middle: Option<Clip>,
    right: Option<Clip>,
}

impl RadarArt {
    pub(super) fn find(p: &Painted) -> RadarArt {
        let band = |anim: &str| p.clip("anzeige/radar-band", anim).copied();
        RadarArt {
            signs: Sign::ALL.map(|s| p.clip("anzeige/radar", s.sheet().0).copied()),
            light: band("licht"),
            left: band("bahn-links"),
            middle: band("bahn-mitte"),
            right: band("bahn-rechts"),
        }
    }

    fn sign(&self, s: Sign) -> Option<&Clip> {
        let i = Sign::ALL.iter().position(|o| *o == s)?;
        self.signs.get(i)?.as_ref()
    }
}

/// Streifen des Radars in der Zelle `c`, den die übrigen Anzeigen frei lassen.
pub(super) fn radar_rect(c: &Cell, k: f64) -> Rect {
    let (r, h) = (c.rect, RADAR_TOP * k);
    Rect::new(r.min.x as f64, r.max.y as f64 - h, r.dx() as f64, h)
}

impl Hud {
    /// Zeichnet das Radar der Zelle zur Zeit `now` unter alle übrigen Anzeigen.
    pub(super) fn lean_radar(&mut self, dst: &mut dyn Canvas, st: &SeatState, c: &Cell, k: f64, now: f64) {
        let Some(plan) = usize::try_from(c.player).ok().and_then(|i| self.radar.get_mut(i)) else {
            return;
        };
        let (art, s) = (&self.lean_art.radar, SIZE * k);
        if s <= 0.0 || art.middle.is_none() {
            return;
        }
        let (left, wide) = (c.rect.min.x as f64, c.rect.dx() as f64);
        let (span, y) = (wide / s, c.rect.max.y as f64 - WATER * k);
        plan.lay(&st.radar, span, now, st.stage);
        let at = |x: f64, stretch: f64| Lay {
            stretch: (stretch, 1.0),
            ..Lay::at(left + x * s, y, s, 1.0)
        };
        for (clip, x) in [(&art.left, END), (&art.right, span - END)] {
            if let Some(clip) = clip {
                lay(dst, clip, 0, at(x, 1.0));
            }
        }
        let run = (span - 2.0 * END).max(0.0);
        let tiles = (run / TILE).round().max(1.0);
        for i in 0..tiles as i64 {
            if let Some(clip) = &art.middle {
                lay(dst, clip, 0, at(END + i as f64 * run / tiles, run / tiles / TILE));
            }
        }
        if let Some(clip) = &art.light {
            let (from, to) = radar_view(&c.camera, st.width_units);
            let (from, to) = (track_x(from, span), track_x(to, span));
            lay(dst, clip, 0, at((from + to) / 2.0, (to - from) / LIGHT));
        }
        for m in st.radar.iter().filter(|m| m.kind == RadarKind::Companion) {
            gem(dst, (left + track_x(m.pos, span) * s, y), s, m.index);
        }
        for p in &plan.spots {
            if p.sign == Sign::Camp {
                tent(dst, (left + p.x * s, y), s, p.alpha);
            } else if let Some(clip) = art.sign(p.sign) {
                lay(
                    dst,
                    clip,
                    0,
                    Lay {
                        alpha: p.alpha,
                        ..at(p.x, 1.0)
                    },
                );
            }
        }
    }
}

/// Ein Begleiter (B-1333): Raute in der Farbe seines Umhangs dicht unter der Bahn, wo ihn kein König verdeckt.
fn gem(dst: &mut dyn Canvas, at: (f64, f64), s: f64, index: i64) {
    let Some(n) = number(index) else { return };
    let y = at.1 + 15.0 * s;
    let rhomb = |r: f64| [[at.0, y - 1.3 * r], [at.0 + r, y], [at.0, y + 1.3 * r], [at.0 - r, y]];
    let [r, g, b] = cloak(n);
    facet(dst, &rhomb(11.5 * s), [0.05, 0.04, 0.06, 0.85]);
    facet(dst, &rhomb(8.5 * s), [r, g, b, 1.0]);
}

/// Das Zelt eines Lagers (B-1476): Dach und Eingang, Fußmitte bei `at`, Maßstab `s`.
fn tent(dst: &mut dyn Canvas, at: (f64, f64), s: f64, alpha: f64) {
    let p = |dx: f64, dy: f64| [(at.0 + dx * s) as f32, (at.1 + dy * s) as f32];
    let a = alpha as f32;
    dst.fill_path(&[p(-18.0, 4.0), p(0.0, -24.0), p(18.0, 4.0)], [0.85, 0.72, 0.48, a]);
    dst.fill_path(&[p(-6.0, 4.0), p(0.0, -8.0), p(6.0, 4.0)], [0.25, 0.17, 0.10, a]);
}

#[cfg(test)]
#[path = "radar_draw_tests.rs"]
mod radar_draw_tests;
