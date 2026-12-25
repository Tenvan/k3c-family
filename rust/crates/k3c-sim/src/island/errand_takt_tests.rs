//! B-1391/B-1392: Dauer eines Insel-Takts mit 200 Leuten in allen fünf Stufen, viel markierter Arbeit und stehenden
//! Treppen. Misst nur, prüft nichts; darum `ignore`:
//! `cargo test --release -p k3c-sim takt_mit_200_leuten -- --ignored --nocapture`

use std::time::Instant;

use crate::island::testutil::*;
use crate::state::Troop;

const PEOPLE: usize = 200;
const TICKS: usize = 3600;

fn crowd() -> crate::island::Island {
    let data = test_data();
    let mut isl = must_island(&data, "takt", &[0, 1, 2, 3, 4]);
    let per_stage = PEOPLE / isl.stages.len();
    for w in &mut isl.stages {
        w.troops.clear();
        for i in 0..per_stage {
            let id = w.new_id();
            let x = w.hub_x + i as f64 - per_stage as f64 / 2.0;
            w.troops.push(Troop {
                id,
                kind: if i % 4 == 0 { "archer" } else { "citizen" }.into(),
                x,
                hp: 40.0,
                max_hp: 40.0,
                anchor_x: x,
                target_x: x,
                hammer: i % 4 == 1 || i % 4 == 2,
                ..Troop::default()
            });
        }
        w.nodes.iter_mut().for_each(|n| n.marked = true);
        for s in &mut w.sites {
            s.state = "built".into();
            s.hp = 200.0;
            s.max_hp = 200.0;
        }
    }
    isl.sync_stock();
    isl
}

#[test]
#[ignore = "Messung, kein Test"]
fn takt_mit_200_leuten() {
    let data = test_data();
    let mut runs: Vec<(f64, f64, f64)> = Vec::new();
    for _ in 0..5 {
        let mut isl = crowd();
        let mut ms: Vec<f64> = Vec::with_capacity(TICKS);
        for _ in 0..TICKS {
            let t = Instant::now();
            crate::island::step_island(&mut isl, &[], &data.difficulty, DT);
            ms.push(t.elapsed().as_secs_f64() * 1000.0);
        }
        ms.sort_by(f64::total_cmp);
        let mean = ms.iter().sum::<f64>() / ms.len() as f64;
        runs.push((mean, ms[TICKS * 99 / 100], ms[TICKS - 1]));
    }
    runs.sort_by(|a, b| a.0.total_cmp(&b.0));
    let (mean, p99, max) = runs[runs.len() / 2];
    println!("Takt mit {PEOPLE} Leuten: Mittel {mean:.3} ms, 99 % {p99:.3} ms, längster {max:.3} ms");
}
