//! Blitzgrenze über alles, was in einer Stufe aufblitzt: Zauber, Treffer, Schilde und Todesblitze zusammen. Die Stürze
//! gehören `actors` und fragen hier wie dort (`fallen.rs`) dasselbe Kontingent; ihre Seite prüft `actors/fallen_tests.rs`.

use serde_json::{Value, json};

use k3c_data::look::with_profile;
use k3c_sim::state::{Enemy, Storm, World};

use super::Fx;
use super::effects::Kind;
use super::testutil::{cast_of, forest, painted_fx, two_kings};
use crate::art::flashes::TOGETHER;
use crate::view::layer::Listener;

const TICK: f64 = 1.0 / 30.0;
const TICKS: i64 = 300;

fn greed(i: i64) -> Enemy {
    #[allow(clippy::cast_precision_loss)]
    let x = 14.0 + 1.5 * i as f64;
    Enemy {
        id: 100 + i,
        kind: "greed".into(),
        x,
        hp: 10.0,
        ..Enemy::default()
    }
}

/// Zehn Sekunden Gefecht: Beide Könige tragen einen Schild, den vier Gegner versetzt treffen, der zweite ruft ein Gewitter und
/// wirft Feuerbälle, in jedem Takt trifft etwas, alle sieben Takte fällt ein Gegner.
fn turn(w: &mut World, i: i64) -> Vec<Value> {
    let mut events = Vec::new();
    if i == 1 {
        for (p, by) in [(0, 3), (1, 4)] {
            (w.players[p].shield, w.players[p].shield_for) = (400.0, 20.0);
            events.push(cast_of(by, "ironWall", w.players[p].x, 0.0));
        }
    }
    if i == 20 {
        w.storms.push(Storm {
            x: 20.0,
            radius: 5.0,
            left: 5.0,
            ..Storm::default()
        });
        events.push(cast_of(4, "lightningStorm", 20.0, 5.0));
    }
    if i == 170 {
        w.storms.clear();
    }
    if i % 40 == 0 {
        events.push(cast_of(3 + i / 40 % 2, "fireball", 30.0, 3.0));
    }
    for (p, beat) in [(0, 5), (1, 8)] {
        if i > 1 && i % beat == 0 {
            w.players[p].shield -= 1.0;
            events.push(json!({"type": "hit", "x": w.players[p].x, "target": "player", "damage": 1.0}));
        }
    }
    events.push(json!({"type": "hit", "x": 18.0, "target": "enemy", "damage": 0.3}));
    if i % 7 == 0 && !w.enemies.is_empty() {
        let e = w.enemies.remove(0);
        events.push(json!({"type": "kill", "kind": "greed", "x": e.x}));
    }
    events
}

/// Was gerade zu blitzen beginnt, je Art.
fn begins(x: &Fx, death: bool, now: f64) -> [usize; 4] {
    let s = x.stage(0).expect("Stufe 0");
    let fresh = |at: f64| at > now - TICK + 1e-9 && at <= now + 1e-9;
    let casts = &s.spells.casts;
    let hits = s
        .effects
        .iter()
        .filter(|e| e.kind == Kind::Hit && !e.waits() && fresh(e.start));
    let strikes = casts.iter().filter(|c| c.bright && fresh(c.start + c.time.hit));
    let bolts = casts
        .iter()
        .filter_map(|c| c.bolt)
        .filter(|b| b.bright && fresh(b.start));
    [
        hits.count(),
        strikes.count() + bolts.count(),
        casts.iter().filter(|c| fresh(c.blow)).count(),
        usize::from(death),
    ]
}

/// Spielt das Gefecht und liefert die Zeiten aller Blitze und ihre Zahl je Art.
fn fight(calm: bool) -> (Vec<f64>, [usize; 4]) {
    let (mut w, mut x) = (two_kings(), painted_fx());
    let shared = x.flashes.clone();
    w.enemies = (0..40).map(greed).collect();
    let (mut at, mut sum): (Vec<f64>, _) = (Vec::new(), [0; 4]);
    for i in 0..TICKS {
        #[allow(clippy::cast_precision_loss)]
        let now = 1.0 + i as f64 * TICK;
        let events = turn(&mut w, i);
        w.time += TICK;
        let mut f = forest(now, &w, &events);
        f.settings.flashes_off = calm;
        // Die Figuren hören jeden Frame vor den Effekten
        let killed = events.iter().any(|e| e["type"] == "kill");
        let death = killed && !calm && shared.join(0, now);
        x.listen(&f);
        let new = begins(&x, death, now);
        (0..4).for_each(|k| sum[k] += new[k]);
        // Was im selben Augenblick beginnt, ist ein Blitz
        if new.iter().sum::<usize>() > 0 && at.last().is_none_or(|l| now - l >= TOGETHER) {
            at.push(now);
        }
    }
    (at, sum)
}

/// Prüfbefunde figuren 4 und effekte 4, 6.
#[test]
fn zusammen_hoechstens_drei_blitze_je_sekunde() {
    with_profile("k2c", || {
        let (at, sum) = fight(false);
        assert!(sum.iter().all(|n| *n > 0), "jede Art blitzt einmal: {sum:?}");
        assert!(at.len() >= 15, "es blitzt weiter: {}", at.len());
        for (i, from) in at.iter().enumerate() {
            let n = at[i..].iter().take_while(|t| *t - from < 1.0).count();
            assert!(n <= 3, "{n} Blitze in der Sekunde ab {from}: {at:?}");
        }
    });
}

#[test]
fn blitze_aus_gilt_fuer_alle_vier() {
    with_profile("k2c", || assert_eq!(fight(true).1, [0; 4]));
}
