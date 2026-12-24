//! „Ritt vom Wald in die Höhle“ (B-1351): ein Spieler reitet vom Lagerfeuer durch den Wald zum Eingang, wechselt in die
//! Höhle, schlägt und zaubert dort. Planer und Gerät laufen wie im Spiel, die Stimmen gehen samt Hall auf das Tonband.
//!
//! `K3C_RITT=.work/ritt.wav cargo test -p k3c-game --lib ritt -- --ignored` schreibt den Mitschnitt (Pfad ab Repo-Wurzel, nur
//! unter `.work/`).

use std::cell::RefCell;
use std::path::PathBuf;
use std::rc::Rc;
use std::sync::Arc;

use k3c_sim::state::{ResourceNode, World};
use serde_json::{Value, json};

use super::deck::ticks;
use super::depths::LEVELS;
use super::mix::Planner;
use super::music::TPS;
use super::output::Output;
use super::tape::{RATE, Reel, allowed, fade_out, limit, loaded, root, write_wav};
use super::testutil::{game_frame, real_register, stage_world};
use crate::view::frame::Frame;

/// Tempo ab Sekunde: vom Feuer durch den Wald, Halt am Eingang, in der Höhle Schritt, Trab, Rast, Galopp, Rast.
const RIDE: [(f64, f64); 9] = [
    (0.0, 0.0),
    (3.0, 4.0),
    (8.0, 8.0),
    (16.0, 0.0),
    (20.0, 1.5),
    (25.0, 4.5),
    (31.0, 0.0),
    (42.0, 8.0),
    (47.0, 0.0),
];
/// Der Wechsel der Stufe nach zwei Sekunden am Eingang, und das Ende.
const DOWN: f64 = 18.0;
const END: f64 = 54.0;
/// Ereignisse mit Sekunde, in der Höhle beim Spieler.
const EVENTS: [(f64, &str); 9] = [
    (DOWN, "arrived"),
    (32.0, "strike"),
    (32.8, "hit"),
    (33.9, "strike"),
    (34.6, "kill"),
    (36.5, "meteor"),
    (40.5, "coinPickup"),
    (40.8, "coinPickup"),
    (41.2, "coinPickup"),
];

fn world(t: f64, x: f64, vx: f64) -> World {
    let mut w = stage_world("day", &[x]);
    w.cycle.progress = 0.4;
    w.players[0].vx = vx;
    if t < DOWN {
        w.nodes = (0..30)
            .map(|i| ResourceNode {
                kind: "tree".into(),
                x: 20.0 + 3.0 * f64::from(i),
                ..ResourceNode::default()
            })
            .collect();
    } else {
        (w.biome.id, w.biome.depth) = (LEVELS[0].biome.into(), 1);
        w.castle.x = 500.0;
    }
    w
}

/// Das Bild zur Sekunde `t` (Takt `tick`).
fn frame(tick: i64, x: f64, vx: f64) -> Frame {
    #[allow(clippy::cast_precision_loss)]
    let t = tick as f64 / TPS as f64;
    let now = EVENTS.iter().filter(|e| ticks(e.0) == tick);
    let events: Vec<Value> = now
        .map(|(_, name)| match *name {
            "meteor" => json!({"type": "skillCast", "skill": "meteor", "x": x + 5.0, "radius": 5.0}),
            other => json!({"type": other, "x": x + 1.0}),
        })
        .collect();
    let mut f = game_frame(&world(t, x, vx), 1, &events);
    f.tick = u64::try_from(tick).expect("Takt");
    let below = i64::from(t >= DOWN);
    (f.stages[0].index, f.stages[0].depth, f.seats[0].stage) = (below, below, below);
    for e in &mut f.events {
        e.stage = below;
    }
    f
}

#[test]
#[ignore = "schreibt den Mitschnitt, nur mit K3C_RITT"]
fn ritt() {
    let Some(name) = std::env::var_os("K3C_RITT").map(PathBuf::from) else {
        return;
    };
    assert!(allowed(&name), "K3C_RITT: nur .wav unter .work/: {}", name.display());
    let reg = Arc::new(real_register());
    let reel = Rc::new(RefCell::new(Reel::default()));
    let (mut plan, mut device) = (Planner::new(Arc::clone(&reg)), loaded(&reg, &reel));
    let mut x = 0.0;
    for tick in 0..ticks(END) {
        #[allow(clippy::cast_precision_loss)]
        let t = tick as f64 / TPS as f64;
        let vx = RIDE.iter().rev().find(|(from, _)| t >= *from).map_or(0.0, |r| r.1);
        x += vx / 30.0_f64;
        device.apply(plan.plan(&frame(tick, x, vx)));
        reel.borrow_mut().roll(RATE as usize / 30);
    }
    let mut mixed = reel.borrow().mixed();
    let least = limit(&mut mixed);
    fade_out(&mut mixed, 2.0);
    println!("stärkste Senkung des Begrenzers {least:.2}");
    let path = root().join(name);
    std::fs::create_dir_all(path.parent().expect("Ordner")).expect("Ordner");
    for (stem, track) in ["effekte", "musik", "umgebung"].iter().zip(&reel.borrow().tracks) {
        write_wav(&path.with_extension(format!("{stem}.wav")), track).expect("Spur");
    }
    write_wav(&path, &mixed).expect("Mitschnitt");
}
