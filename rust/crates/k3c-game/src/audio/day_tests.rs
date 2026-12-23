//! „Ein Tag im Spiel“ (B-1338): ein ganzer Tag im Zeitraffer durch den echten Planer, vom Lagerfeuer im Morgengrauen bis
//! nach dem Angriff in der Nacht. Prüft die Reihenfolge der Stücke und die Pegel über alle Übergänge.
//!
//! Mit `K3C_KLANG_SPUR=<Datei>` schreibt der Test die Pegel je Takt als JSON; `tools/soundpaint/dayTrack.ts` mischt daraus
//! den Mitschnitt für die Vorschau.

use k3c_sim::state::{Enemy, QueuedSpawn, ResourceNode, World};
use serde_json::{Value, json};

use super::deck::ticks;
use super::mix::{Mix, Planner};
use super::testutil::{game_frame, planner, stage_world};

/// Phasen des Tags mit ihrer Länge im Zeitraffer.
const PHASES: [(&str, f64); 4] = [("dawn", 13.0), ("day", 19.0), ("dusk", 15.0), ("night", 46.0)];
/// Sekunden ab Beginn: Die Welle beginnt, ihre Gegner sind da, der letzte fällt, Ende.
const WAVE: f64 = 53.0;
const ARRIVED: f64 = 57.0;
const LAST_FALLS: f64 = 80.0;
const END: f64 = 93.0;

/// Weg des Königs: (ab Sekunde, Tempo). Vom Feuer in den Wald, Rast, im Schritt zurück ans Feuer.
const RIDE: [(f64, f64); 6] = [
    (0.0, 0.0),
    (6.0, 4.0),
    (10.0, 8.0),
    (17.0, 0.0),
    (33.0, -8.0),
    (42.0, 0.0),
];

/// Der Stand der Welt zur Sekunde `t`; `x` ist der Ort des Königs.
fn world(t: f64, x: f64, vx: f64) -> World {
    let (mut start, mut now) = (0.0, PHASES[3]);
    for p in PHASES {
        if t < start + p.1 {
            now = p;
            break;
        }
        start += p.1;
    }
    let mut w = stage_world(now.0, &[x]);
    w.cycle.progress = ((t - start) / now.1).clamp(0.0, 1.0);
    w.players[0].vx = vx;
    w.nodes = (0..40)
        .map(|i| ResourceNode {
            kind: "tree".into(),
            x: 20.0 + 2.0 * f64::from(i),
            ..ResourceNode::default()
        })
        .collect();
    if (WAVE..ARRIVED).contains(&t) {
        w.spawn_queue = vec![QueuedSpawn::default()];
    } else if (ARRIVED..LAST_FALLS).contains(&t) {
        w.enemies = vec![Enemy {
            hp: 1.0,
            x: (150.0 - 6.0 * (t - ARRIVED)).max(20.0),
            ..Enemy::default()
        }];
    }
    w
}

/// Alles, was in diesem Takt lang klingt: Schlüssel, Datei, Lautstärke am Bus, einmalig.
fn row(p: &Planner, m: &Mix) -> Vec<Value> {
    let music = m.music.iter().filter_map(|v| {
        let file = p.reg.music.get(v.slot)?;
        Some(json!([format!("m{}", v.id), file, m.music_volume(v.gain), v.once]))
    });
    let ambient = m.loops.iter().filter_map(|l| {
        let file = p.reg.ambient.get(l.slot)?;
        Some(json!([format!("u{}", l.key), file, m.ambient_volume(l.gain), false]))
    });
    music.chain(ambient).collect()
}

/// Ein Stück zählt als gehört, wenn es mit mindestens halbem Pegel klang.
fn heard(list: &mut Vec<(&'static str, i64)>, m: &Mix, tick: i64) {
    for v in m.music.iter().filter(|v| v.gain > 0.5) {
        if !list.iter().any(|(s, _)| *s == v.slot)
            || (v.slot == "music:nacht" && list.last().map(|l| l.0) == Some("music:entwarnung"))
        {
            list.push((v.slot, tick));
        }
    }
}

#[test]
fn a_day_in_the_game() {
    let mut p = planner();
    let (mut x, mut track, mut order) = (0.0, Vec::new(), Vec::new());
    for tick in 0..ticks(END) {
        #[allow(clippy::cast_precision_loss)]
        let t = tick as f64 / super::music::TPS as f64;
        let vx = RIDE.iter().rev().find(|(from, _)| t >= *from).map_or(0.0, |r| r.1);
        x = (x + vx / 30.0_f64).max(0.0);
        let f = game_frame(&world(t, x, vx), 1, &[]);
        p.plan(&f);
        heard(&mut order, &p.mix, tick);
        track.push(Value::Array(row(&p, &p.mix)));
    }
    let slots: Vec<&str> = order.iter().map(|o| o.0).collect();
    assert_eq!(
        slots,
        [
            "music:morgen",
            "music:tag",
            "music:abend",
            "music:nacht",
            "music:warnung",
            "music:kampf",
            "music:entwarnung",
            "music:nacht"
        ]
    );
    assert_eq!(order[4].1, ticks(WAVE), "Warnung im Takt der Welle");
    assert!(
        (order[6].1 - ticks(LAST_FALLS)).abs() <= ticks(0.3),
        "Entwarnung mit dem letzten Tod: {order:?}"
    );
    if let Ok(path) = std::env::var("K3C_KLANG_SPUR") {
        let out = json!({"takt": super::music::TPS, "spur": track});
        std::fs::write(path, out.to_string()).expect("Spur schreiben");
    }
}
