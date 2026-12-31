//! B-1396: Zwei Könige in zwei Ebenen, Bürger mit Arbeit, Wellen, eine Mauer, die fällt: Über einen ganzen Tag stehen nie
//! zwei aufeinander, und an der Mauer tauscht niemand ohne Grund den Platz.

use std::collections::BTreeMap;

use super::archer::is_on_tower;
use super::spot::Duty;
use super::spot_testutil::*;
use crate::enemies::testutil::DT;
use crate::island::testutil::{must_island, test_data};
use crate::island::{Island, add_island_player, step_island};
use crate::state::World;

/// So viele Takte steht jemand, bevor er zählt: Wer nur umkehrt, steht nicht.
const REST: usize = 6;

fn folk(isl: &mut Island) {
    for (i, w) in isl.stages.iter_mut().enumerate() {
        w.cycle_speed = 6.0;
        let hub = w.hub_x;
        for s in w
            .sites
            .iter_mut()
            .filter(|s| (s.x - hub).abs() < 60.0 && s.kind != "storage")
        {
            s.state = "built".into();
            (s.hp, s.max_hp) = (150.0, 150.0);
        }
        w.nodes.iter_mut().for_each(|n| n.marked = true);
        for side in [-1.0, 1.0] {
            crowd(w, "warrior", 9, side);
            crowd(w, "archer", 7, side);
        }
        citizens(w, 8 - 3 * i, true);
        citizens(w, 6, false);
        for t in &mut w.troops {
            (t.hp, t.max_hp) = (100.0, 100.0);
        }
    }
}

#[derive(Default)]
struct Watch {
    /// Ort und wie lange schon
    still: BTreeMap<i64, (f64, usize)>,
    /// Platz an der Mauer
    place: BTreeMap<i64, f64>,
    close: usize,
    swaps: usize,
}

impl Watch {
    fn look(&mut self, w: &World) {
        let ground = || w.troops.iter().filter(|t| !is_on_tower(w, t));
        for t in &w.troops {
            let s = self.still.entry(t.id).or_insert((t.x, 0));
            *s = (t.x, if s.0 == t.x { s.1 + 1 } else { 0 });
        }
        let stands = |t: &&crate::state::Troop| self.still.get(&t.id).is_some_and(|s| s.1 >= REST);
        let mut at: Vec<_> = ground().filter(stands).map(|t| (t.x, t.spot.key.duty)).collect();
        at.sort_by(|a, b| a.0.total_cmp(&b.0));
        // Stehen die Bäume dicht, arbeiten zwei nebeneinander auf halbem Abstand (`spot.rs › PASSES`)
        let least = |a: Duty, b: Duty| {
            if (a, b) == (Duty::Work, Duty::Work) {
                MIN / 2.0
            } else {
                MIN
            }
        };
        self.close += at
            .windows(2)
            .filter(|p| p[1].0 - p[0].0 < least(p[0].1, p[1].1))
            .count();
        for t in ground().filter(|t| t.spot.key.duty == Duty::Gate) {
            let old = self.place.insert(t.id, t.spot.x);
            self.swaps += usize::from(old.is_some_and(|x| x != t.spot.x));
        }
    }
}

/// Lässt die äußersten Mauern am Hub fallen (`built` = `false`) oder stellt sie wieder hin.
fn outer(w: &mut World, built: bool) {
    let hub = w.hub_x;
    let near = |s: &&mut crate::state::Site| s.kind == "wall" && (s.x - hub).abs() < 60.0;
    for s in w.sites.iter_mut().filter(near) {
        s.state = if built { "built" } else { "unpaid" }.into();
        s.hp = 150.0;
    }
}

#[test]
fn einen_ganzen_tag_lang_steht_niemand_auf_dem_anderen() {
    let data = test_data();
    let mut isl = must_island(&data, "alltag", &[0, 1]);
    for i in 0..2 {
        add_island_player(&mut isl, i);
    }
    folk(&mut isl);
    let mut watch = [Watch::default(), Watch::default()];
    let mut foes = 0;
    for n in 0..(200.0 / DT) as usize {
        if n == 3000 || n == 4200 {
            isl.stages.iter_mut().for_each(|w| outer(w, n == 4200));
        }
        step_island(&mut isl, &[], &data.difficulty, DT);
        for (w, watch) in isl.stages.iter().zip(&mut watch) {
            foes = foes.max(w.enemies.len());
            watch.look(w);
        }
    }
    assert!(foes > 5, "keine Welle: {foes}");
    for (i, (w, watch)) in isl.stages.iter().zip(&watch).enumerate() {
        assert_eq!(watch.close, 0, "Stufe {i}: zwei stehen aufeinander");
        let fighters = w.troops.iter().filter(|t| !t.serving() && !t.is_wild()).count();
        assert!(watch.swaps <= 3 * fighters, "Stufe {i}: {} Wechsel", watch.swaps);
    }
}
