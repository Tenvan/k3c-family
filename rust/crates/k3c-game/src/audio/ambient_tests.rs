//! AC-03: Umgebung nach Ort und Tageszeit, für zwei Spieler zugleich, ohne Sprünge und ohne neue Puffer.

use k3c_sim::state::{ResourceNode, Site, World};

use super::super::testutil::{game_frame, real_register, stage_world};
use super::*;

/// Wald um `x` (16 Bäume, alle 2 Units) zur Tageszeit; ein Spieler je Ort in `xs`.
fn wood(phase: &str, progress: f64, x: f64, xs: &[f64]) -> World {
    let mut w = stage_world(phase, xs);
    w.cycle.progress = progress;
    w.castle.x = 500.0;
    w.nodes = (0..16)
        .map(|i| ResourceNode {
            kind: "tree".into(),
            x: x - 16.0 + 2.0 * f64::from(i),
            ..ResourceNode::default()
        })
        .collect();
    w
}

struct Run {
    amb: Ambience,
    out: Vec<Loop>,
    reg: Register,
}

fn run() -> Run {
    Run {
        amb: Ambience::default(),
        out: Vec::new(),
        reg: real_register(),
    }
}

impl Run {
    fn step(&mut self, f: &Frame, mood: Mood) {
        self.out.clear();
        self.amb.plan(f, &self.reg, mood, &mut self.out);
    }

    fn hold(&mut self, f: &Frame, mood: Mood, seconds: i64) -> &mut Run {
        for _ in 0..seconds * TPS {
            self.step(f, mood);
        }
        self
    }

    fn of(&self, (_, slot): (i64, &str)) -> f64 {
        self.out
            .iter()
            .filter(|l| l.slot == slot)
            .map(|l| l.gain)
            .fold(0.0, f64::max)
    }
}

/// Pegel nach dem Einschwingen am Ort des Spielers 0.
fn settled(w: &World) -> Run {
    let mut r = run();
    r.hold(&game_frame(w, 1, &[]), Mood::default(), 20);
    r
}

#[test]
fn time_of_day_selects_the_layers() {
    let day = settled(&wood("day", 0.5, 0.0, &[0.0]));
    assert!(day.of(BIRDS_DAY) > 0.8 && day.of(BIRDS_DAWN) == 0.0, "{:?}", day.out);
    assert!(day.of(CRICKETS) == 0.0 && day.of(OWL) == 0.0 && day.of(WIND) > 0.2);
    let night = settled(&wood("night", 0.5, 0.0, &[0.0]));
    assert!(night.of(CRICKETS) > 0.7 && night.of(OWL) > 0.5, "{:?}", night.out);
    assert!(night.of(BIRDS_DAY) == 0.0 && night.of(BIRDS_DAWN) == 0.0);
    let dawn = settled(&wood("dawn", 0.6, 0.0, &[0.0]));
    assert!(dawn.of(BIRDS_DAWN) > 0.8 && dawn.of(CRICKETS) == 0.0, "{:?}", dawn.out);
    let dusk = settled(&wood("dusk", 0.3, 0.0, &[0.0]));
    assert!(
        dusk.of(RIVER) > 2.0 * day.of(RIVER) && dusk.of(BIRDS_DAWN) > 0.5,
        "{:?}",
        dusk.out
    );
}

// Ein ganzer Tag in zwei Minuten: Keine Schicht springt, auch nicht an den Grenzen der Phasen.
#[test]
fn a_whole_day_without_a_jump() {
    let mut r = run();
    let mut last: std::collections::BTreeMap<i64, f64> = std::collections::BTreeMap::new();
    for (phase, seconds) in [("dawn", 20), ("day", 50), ("dusk", 20), ("night", 30), ("dawn", 20)] {
        for i in 0..seconds * TPS {
            #[allow(clippy::cast_precision_loss)]
            let w = wood(phase, i as f64 / (seconds * TPS) as f64, 0.0, &[0.0]);
            r.step(&game_frame(&w, 1, &[]), Mood::default());
            for l in &r.out {
                let before = last.insert(l.key, l.gain).unwrap_or(0.0);
                assert!(
                    (l.gain - before).abs() < 0.035,
                    "{} {phase} Takt {i}: {before} → {}",
                    l.slot,
                    l.gain
                );
            }
            last.retain(|k, g| {
                let on = r.out.iter().any(|l| l.key == *k);
                assert!(on || *g < 0.01, "Schicht {k} bricht bei {g} ab");
                on
            });
        }
    }
}

#[test]
fn forest_is_louder_than_open_land() {
    let wild = settled(&wood("day", 0.5, 0.0, &[0.0]));
    let mut bare = wood("day", 0.5, 0.0, &[0.0]);
    for n in &mut bare.nodes {
        n.gone = true;
    }
    let bare = settled(&bare);
    assert!(bare.of(BIRDS_DAY) < 0.5 * wild.of(BIRDS_DAY) && bare.of(BIRDS_DAY) > 0.0);
    assert!(bare.of(WIND) < wild.of(WIND));
}

#[test]
fn fire_by_distance_and_torches_at_night() {
    let at = |x: f64| {
        let mut w = stage_world("night", &[x]);
        w.castle.x = 0.0;
        settled(&w).of(FIRE)
    };
    let (near, mid, far) = (at(1.0), at(14.0), at(40.0));
    assert!(
        near > 0.85 && mid < 0.6 * near && mid > 0.1 && far == 0.0,
        "{near} {mid} {far}"
    );
    let tower = |phase: &str, state: &str| {
        let mut w = stage_world(phase, &[100.0]);
        w.hub_level = 3; // die Burg steht, das Lagerfeuer ist aus
        w.cycle.progress = 0.5;
        w.sites = vec![Site {
            kind: "tower".into(),
            state: state.into(),
            x: 101.0,
            ..Site::default()
        }];
        settled(&w).of(FIRE)
    };
    let night = tower("night", "built");
    assert!(
        night > 0.25 && night < near,
        "Fackel leiser als das Lagerfeuer: {night}"
    );
    assert!(tower("day", "built") < 0.5 * night, "tags kaum zu hören");
    assert_eq!(tower("night", "unpaid"), 0.0, "ohne Turm keine Fackel");
}

// Zwei Spieler: Es gilt das lauteste Ohr, gleich in welcher Reihenfolge sie sitzen; keine Schicht klingt doppelt.
#[test]
fn two_players_share_the_loudest_ear() {
    let solo = settled(&wood("day", 0.5, 0.0, &[0.0]));
    for xs in [[0.0, 200.0], [200.0, 0.0]] {
        let mut r = run();
        r.hold(&game_frame(&wood("day", 0.5, 0.0, &xs), 2, &[]), Mood::default(), 20);
        assert!((r.of(BIRDS_DAY) - solo.of(BIRDS_DAY)).abs() < 1e-6, "{xs:?}");
        let mut keys: Vec<i64> = r.out.iter().map(|l| l.key).collect();
        keys.dedup();
        assert_eq!(keys.len(), r.out.len(), "{:?}", r.out);
    }
}

#[test]
fn pause_dampens_instead_of_cutting() {
    let mut w = wood("day", 0.5, 0.0, &[0.0]);
    w.players[0].vx = 5.0;
    let mut f = game_frame(&w, 1, &[]);
    let mut r = run();
    r.hold(&f, Mood::default(), 20);
    let before = r.of(BIRDS_DAY);
    f.paused = true;
    r.step(&f, Mood::default());
    assert!(r.of(BIRDS_DAY) > 0.95 * before, "kein Schnitt");
    r.hold(&f, Mood::default(), 10);
    let share = r.of(BIRDS_DAY) / before;
    let pause = r.reg.landscape.expect("Abschnitt landschaft").pause;
    assert!((share - pause).abs() < 0.01, "gedämpft: {share}");
    assert!(!r.out.iter().any(|l| l.slot.contains("huf")), "das Pferd steht");
}

#[test]
fn danger_silences_the_crickets_and_depth_the_forest() {
    let mut r = run();
    let f = game_frame(&wood("night", 0.5, 0.0, &[0.0]), 1, &[]);
    r.hold(&f, Mood::default(), 20);
    let danger = Mood {
        danger: true,
        ..Mood::default()
    };
    r.hold(&f, danger, 8);
    assert!(
        r.of(CRICKETS) < 0.01 && r.of(OWL) < 0.01 && r.of(WIND) > 0.2,
        "{:?}",
        r.out
    );
    let mut w = wood("night", 0.5, 0.0, &[0.0]);
    w.biome.depth = 1;
    w.castle.x = 1.0;
    let deep = settled(&w);
    assert!(
        deep.of(FIRE) > 0.8 && deep.out.len() == 3,
        "Feuer, Fluss, Teppich: {:?}",
        deep.out
    );
}

// Hufschlag je reitendem Monarch in seiner Gangart; nachts leiser, Gefallene und Stehende still.
#[test]
fn hooves_follow_the_gait() {
    let ride = |phase: &str, vx: f64| {
        let mut w = stage_world(phase, &[0.0, 3.0, 5.0]);
        for (p, v) in w.players.iter_mut().zip([vx, 0.1, vx]) {
            p.vx = v;
        }
        w.players[2].crown = Some(Default::default());
        let r = settled(&w);
        let on: Vec<(i64, &str, f64)> = r
            .out
            .iter()
            .filter(|l| l.key < 1000)
            .map(|l| (l.key, l.slot, l.gain))
            .collect();
        assert_eq!(on.len(), 1, "nur Spieler 0: {on:?}");
        (on[0].1, on[0].2)
    };
    let (walk, trot, gallop) = (ride("day", 1.0), ride("day", -4.0), ride("day", 8.0));
    assert_eq!(
        [walk.0, trot.0, gallop.0],
        ["ambient:huf-schritt", "ambient:huf-trab", "ambient:huf-galopp"]
    );
    assert!(walk.1 < trot.1 && trot.1 < gallop.1, "{walk:?} {trot:?} {gallop:?}");
    assert!(ride("night", 8.0).1 < gallop.1, "nachts leiser");
}

#[test]
fn every_layer_has_a_file() {
    let reg = real_register();
    let slots = [WIND, BIRDS_DAWN, BIRDS_DAY, CRICKETS, OWL, RIVER, FIRE].map(|l| l.1);
    let weather = [super::super::events::SLOT_STORM, super::super::events::SLOT_FLOOD];
    let depths = LEVELS.iter().flat_map(|l| [l.carpet.1].into_iter().chain(l.hooves));
    let all: Vec<&str> = slots.into_iter().chain(HOOVES).chain(weather).chain(depths).collect();
    for s in &all {
        let file = reg.ambient.get(*s).unwrap_or_else(|| panic!("{s}: kein Slot"));
        assert!(
            super::super::testutil::public_dir().join(file).is_file(),
            "{s}: {file} fehlt"
        );
    }
    assert_eq!(reg.ambient.len(), all.len(), "Slot ohne Verwendung: {:?}", reg.ambient);
}

// Ein Register ohne Stellwerte (kein Abschnitt mischung) lässt die Umgebung still, statt mit Nullen zu rechnen.
#[test]
fn without_tuning_there_is_silence() {
    let mut r = run();
    r.reg.landscape = None;
    r.hold(&game_frame(&wood("day", 0.5, 0.0, &[0.0]), 1, &[]), Mood::default(), 2);
    assert!(r.out.is_empty(), "{:?}", r.out);
}
