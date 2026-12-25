//! B-1396: Dauer eines Insel-Takts mit 200 Leuten in einer Stufe, die Kämpfer an zwei Mauern, zum Vergleich mit den Regeln
//! vor B-1396 (alle auf einem Punkt). Misst nur, prüft nichts; darum `ignore`:
//! `cargo test --release -p k3c-sim takt_mit_trupp -- --ignored --nocapture`

use std::time::Instant;

use super::spot_testutil::{crowd, legacy};
use crate::island::Island;
use crate::island::testutil::*;
use crate::state::World;

const TICKS: usize = 3600;
/// Alle zehn Sekunden fallen oder stehen die Mauern: Alle Kämpfer ziehen zugleich um.
const WALL_EVERY: usize = 300;

fn yard_with_200(old: bool) -> Island {
    let mut isl = must_island(&test_data(), "takt-trupp", &[0]);
    let w = &mut isl.stages[0];
    if old {
        legacy(w);
    }
    w.troops.clear();
    w.sites.retain(|s| s.kind != "tower");
    for side in [-1.0, 1.0] {
        crowd(w, "warrior", 50, side);
        crowd(w, "archer", 30, side);
    }
    crowd(w, crate::state::CITIZEN, 40, 0.0);
    walls(w, true);
    isl.sync_stock();
    isl
}

/// Die beiden Mauern am Hub.
fn walls(w: &mut World, built: bool) {
    let hub = w.hub_x;
    for s in w
        .sites
        .iter_mut()
        .filter(|s| s.kind == "wall" && (s.x - hub).abs() < 60.0)
    {
        s.state = if built { "built" } else { "unpaid" }.into();
        (s.hp, s.max_hp) = (1e9, 1e9);
    }
}

fn run(moves: bool, old: bool) -> (f64, f64, f64) {
    let data = test_data();
    let mut runs: Vec<(f64, f64, f64)> = Vec::new();
    for _ in 0..5 {
        let mut isl = yard_with_200(old);
        let mut ms: Vec<f64> = Vec::with_capacity(TICKS);
        for n in 0..TICKS {
            if moves && n % WALL_EVERY == 0 {
                walls(&mut isl.stages[0], n / WALL_EVERY % 2 == 1);
            }
            let t = Instant::now();
            crate::island::step_island(&mut isl, &[], &data.difficulty, DT);
            ms.push(t.elapsed().as_secs_f64() * 1000.0);
        }
        ms.sort_by(f64::total_cmp);
        let mean = ms.iter().sum::<f64>() / ms.len() as f64;
        runs.push((mean, ms[TICKS * 99 / 100], ms[TICKS - 1]));
    }
    runs.sort_by(|a, b| a.0.total_cmp(&b.0));
    runs[runs.len() / 2]
}

#[test]
#[ignore = "Messung, kein Test"]
fn takt_mit_trupp_von_200_leuten() {
    for (name, moves) in [("steht", false), ("zieht um", true)] {
        for (rules, old) in [("vorher", true), ("nachher", false)] {
            let (mean, p99, max) = run(moves, old);
            println!("Trupp {name}, {rules}: Mittel {mean:.3} ms, 99 % {p99:.3} ms, längster {max:.3} ms");
        }
    }
}
