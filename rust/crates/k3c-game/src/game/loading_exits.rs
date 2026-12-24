//! Reisepunkte nahe den Spielern: für welche sich das Vorladen lohnt. Neben der eigenen Ebene ist nur für eine weitere Platz,
//! die beiden Treppen am Burgplatz liegen aber keine zehn Units auseinander.

use k3c_sim::state::{Player, World};
use k3c_sim::world::travel::travel_points;

use crate::game::Game;
use crate::view::MAX_PLAYERS;
use crate::view::frame::Seat;

/// Ab dieser Entfernung (Units) zu einem Reisepunkt lädt die Ebene dahinter.
const NEAR: f64 = 30.0;
/// So dicht davor (Units) will ein Spieler reisen, wenn er dort steht.
const DOOR: f64 = 4.0;
/// Weniger Weg (Units) in einem Takt heißt: Er steht. Wer neben der Treppe umdreht, steht keine [`REST`] Takte.
const STILL: f64 = 0.02;
const REST: u32 = 10;

/// Ein Reisepunkt aus Sicht eines Spielers.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Exit {
    pub far: f64,
    pub depth: i64,
    /// Der Spieler steht, er reitet nicht nur vorbei.
    pub stands: bool,
}

/// Wo ein Spieler ist und wie viele Takte er dort schon steht.
#[derive(Clone, Copy, Default)]
struct Spot {
    stage: i64,
    x: f64,
    rest: u32,
}

/// Was Takte und Blicke ergaben.
#[derive(Default)]
pub struct Exits {
    spots: [Spot; MAX_PLAYERS],
    /// Zieltiefe der Treppe, an der jemand steht
    door: Option<i64>,
}

impl Exits {
    /// Die Reisepunkte, für die sich das Vorladen lohnt, der nächste zuerst. Steht jemand an einer Treppe, zählt nur sie, bis
    /// niemand mehr dort ist: Sonst nähmen sich zwei Spieler an zwei Treppen gegenseitig das halb Geladene weg.
    fn choose(&mut self, mut points: Vec<Exit>) -> Vec<Exit> {
        points.retain(|p| p.far < NEAR);
        points.sort_by(|a, b| a.far.total_cmp(&b.far));
        let at = || points.iter().filter(|p| p.far < DOOR);
        let held = at().find(|p| Some(p.depth) == self.door);
        let one = held.or_else(|| at().find(|p| p.stands)).copied();
        self.door = one.map(|p| p.depth);
        one.map_or(points, |p| vec![p])
    }
}

impl Game {
    /// Merkt je Takt, wer steht.
    pub(super) fn watch(&self, last: &mut Exits) {
        for (i, s, _, p) in self.riders() {
            let Some(spot) = last.spots.get_mut(i) else { continue };
            let still = spot.stage == s.stage && (spot.x - p.x).abs() < STILL;
            let rest = if still { spot.rest.saturating_add(1) } else { 0 };
            (spot.stage, spot.x, spot.rest) = (s.stage, p.x, rest);
        }
    }

    /// Blickt sich nach Reisepunkten um.
    pub(super) fn exits(&self, last: &mut Exits) -> Vec<Exit> {
        let mut out = Vec::new();
        for (i, _, w, p) in self.riders() {
            let stands = last.spots.get(i).is_some_and(|s| s.rest >= REST);
            out.extend(travel_points(w).iter().map(|t| Exit {
                far: (t.x - p.x).abs(),
                depth: t.to_depth,
                stands,
            }));
        }
        last.choose(out)
    }

    /// Jeder Platz mit der Welt seiner Stufe und seinem Monarchen.
    fn riders(&self) -> impl Iterator<Item = (usize, &Seat, &World, &Player)> {
        self.frame.seats.iter().filter_map(|s| {
            let w = self.frame.stage(s.stage)?.world.as_deref()?;
            let p = w.players.iter().find(|p| p.index == s.monarch)?;
            Some((usize::try_from(s.player).ok()?, s, w, p))
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn exit(far: f64, depth: i64, stands: bool) -> Exit {
        Exit { far, depth, stands }
    }

    fn depths(e: &mut Exits, points: &[Exit]) -> Vec<i64> {
        e.choose(points.to_vec()).iter().map(|p| p.depth).collect()
    }

    #[test]
    fn nur_wer_steht_legt_sich_fest() {
        let e = &mut Exits::default();
        assert_eq!(
            depths(e, &[exit(31.0, 0, true), exit(12.0, 2, true), exit(5.0, 1, true)]),
            [1, 2]
        );
        assert_eq!(
            depths(e, &[exit(7.0, 2, false), exit(1.0, 0, false)]),
            [0, 2],
            "reitet vorbei"
        );
        assert_eq!(depths(e, &[exit(8.0, 2, true), exit(0.5, 0, true)]), [0], "steht");
    }

    #[test]
    fn die_erste_treppe_gilt_bis_sie_frei_ist() {
        let e = &mut Exits::default();
        assert_eq!(depths(e, &[exit(0.6, 2, true), exit(0.5, 0, true)]), [0]);
        assert_eq!(
            depths(e, &[exit(0.1, 2, true), exit(0.9, 0, false)]),
            [0],
            "der andere ist näher"
        );
        assert_eq!(depths(e, &[exit(0.1, 2, true), exit(4.5, 0, true)]), [2], "frei");
    }
}
