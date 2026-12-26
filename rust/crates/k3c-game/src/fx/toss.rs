//! B-1461: Die bezahlte Münze fliegt im Bogen vom Monarchen zum Ziel.

use k3c_platform::Canvas;

use k3c_sim::state::World;

use super::effects::{BODY_PX, Effect, Kind};
use crate::view::cell::Cell;

/// Flugzeit in Sekunden, Scheitel über der Hand und Halbmesser der Münze (Welt-px).
const FLIGHT: f64 = 0.32;
const ARC: f64 = 34.0;
const RADIUS: f64 = 5.0;
/// Welt-px je Unit.
const UNIT: f64 = 32.0;

/// Ort der Münze nach dem Anteil `p` des Flugs: x in Units, Höhe über dem Boden in Welt-px.
pub fn at(from: f64, to: f64, p: f64) -> (f64, f64) {
    let p = p.clamp(0.0, 1.0);
    let height = BODY_PX + 4.0 * ARC * p * (1.0 - p) - BODY_PX * 0.35 * p;
    (from + (to - from) * p, height)
}

pub fn draw(dst: &mut dyn Canvas, c: &Cell, (effects, w): (&[Effect], &World), now: f64) {
    for e in effects.iter().filter(|e| e.kind == Kind::CoinGive) {
        let p = (now - e.start) / FLIGHT;
        let target = (w.players.iter())
            .find(|pl| Some(pl.index) == e.thrower)
            .and_then(|pl| pl.toss_x);
        let Some(to) = target.filter(|_| (0.0..1.0).contains(&p)) else {
            continue;
        };
        let (x, height) = at(e.x, to, p);
        let k = c.camera.scale / UNIT;
        #[allow(clippy::cast_precision_loss, clippy::cast_possible_truncation)]
        let (sx, sy, r) = (
            c.camera.screen_x(x) as f32,
            (c.ground_y() as f64 - height * k) as f32,
            (RADIUS * k) as f32,
        );
        dst.fill_circle(sx, sy, r, [0.55, 0.38, 0.10, 1.0]);
        dst.fill_circle(sx, sy, r * 0.74, [1.0, 0.83, 0.36, 1.0]);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn die_muenze_fliegt_im_bogen_vom_monarchen_zum_ziel() {
        assert_eq!(at(2.0, 4.0, 0.0), (2.0, BODY_PX));
        let (x, top) = at(2.0, 4.0, 0.5);
        assert!((x - 3.0).abs() < 1e-9 && top > BODY_PX + 20.0);
        let (end, low) = at(2.0, 4.0, 1.0);
        assert!((end - 4.0).abs() < 1e-9 && low < BODY_PX);
    }
}
