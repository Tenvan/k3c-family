//! B-1351 und B-1352: Musik, Teppich, Hufschlag und Raum je Ebene, zwei Spieler in verschiedenen Ebenen, Wechsel ohne Lücke.

use std::rc::Rc;

use k3c_sim::state::{Site, World};
use serde_json::json;

use super::super::ambient::{BIRDS_DAY, FIRE, RIVER};
use super::super::deck::ticks;
use super::super::mix::{Mix, Planner};
use super::super::testutil::{data_dir, ev, game_frame, planner, public_dir, stage_world};
use super::*;
use crate::view::frame::{Seat, Stage};

/// Die Welt der Ebene `depth` (0 = Oberfläche) mit Monarchen an den Orten `xs`.
fn world(depth: usize, xs: &[f64]) -> World {
    let mut w = stage_world("day", xs);
    w.cycle.progress = 0.5;
    w.castle.x = 500.0;
    if let Some(i) = depth.checked_sub(1) {
        w.biome.id = LEVELS[i].biome.into();
        w.biome.depth = i64::try_from(depth).expect("Tiefe");
    }
    w
}

/// Ein Spieler je Eintrag in der Ebene mit dieser Tiefe; der Index der Stufe ist die Tiefe.
fn frame(depths: &[usize]) -> Frame {
    let mut f = game_frame(&world(0, &[0.0]), 0, &[]);
    f.stages.clear();
    for (i, d) in depths.iter().enumerate() {
        let index = i64::try_from(*d).expect("Tiefe");
        if f.stage(index).is_none() {
            f.stages.push(Stage {
                index,
                depth: index,
                world: Some(Rc::new(world(*d, &[0.0, 0.0]))),
                ..Stage::default()
            });
        }
        let player = i64::try_from(i).expect("Spieler");
        f.seats.push(Seat {
            player,
            monarch: player,
            stage: index,
            ..Seat::default()
        });
    }
    f
}

fn hold(p: &mut Planner, f: &Frame, seconds: f64) {
    for _ in 0..ticks(seconds) {
        p.plan(f);
    }
}

fn of(m: &Mix, slot: &str) -> f64 {
    let on = m.loops.iter().filter(|l| l.slot == slot);
    on.map(|l| l.gain).fold(0.0, f64::max)
}

#[test]
fn every_depth_has_its_music_carpet_and_river() {
    for (i, l) in LEVELS.iter().enumerate() {
        let mut p = planner();
        hold(&mut p, &frame(&[i + 1]), 20.0);
        assert_eq!(p.mix.music[0].slot, l.music);
        assert!(p.mix.music[0].gain > 0.99 && p.mix.music[1].gain == 0.0);
        assert!(
            of(&p.mix, l.carpet.1) > 0.7 && of(&p.mix, RIVER.1) > 0.2,
            "{:?}",
            p.mix.loops
        );
        assert_eq!(of(&p.mix, BIRDS_DAY.1) + of(&p.mix, WIND.1) + of(&p.mix, FIRE.1), 0.0);
        let others = LEVELS.iter().filter(|o| o.biome != l.biome);
        assert_eq!(others.map(|o| of(&p.mix, o.carpet.1)).sum::<f64>(), 0.0);
    }
}

// Reihenfolge und Biome stimmen mit data/biomes überein, alle Klänge kommen aus dem Generator und sind da.
#[test]
fn levels_match_the_biomes_and_come_from_the_generator() {
    let p = planner();
    for (l, depth) in LEVELS.iter().zip(1i64..) {
        let raw = std::fs::read(data_dir().join(format!("biomes/{}.json", l.biome))).expect("Biom");
        let biome: serde_json::Value = serde_json::from_slice(&raw).expect("JSON");
        assert_eq!(biome["depth"].as_i64(), Some(depth), "{}", l.biome);
        let ambient = [l.carpet.1].into_iter().chain(l.hooves);
        let files = ambient
            .map(|s| p.reg.ambient.get(s))
            .chain([p.reg.music.get(l.music), p.reg.effects.get(l.arrival)]);
        for file in files {
            let file = file.unwrap_or_else(|| panic!("{}: Slot fehlt", l.biome));
            assert!(file.starts_with("audio/selbst-erzeugt-"), "{file}");
            assert!(public_dir().join(file).is_file(), "{file} fehlt");
        }
    }
    assert_eq!(p.reg.rooms.len(), LEVELS.len(), "je Ebene ein Raum");
    assert_eq!([level_index("cave", 0), level_index("moor", 9)], [None, Some(3)]);
}

// Zwei Spieler in verschiedenen Ebenen: Musik der flacheren, Umgebung je halb, in jeder Reihenfolge der Plätze.
#[test]
fn two_players_in_two_depths_share_the_ambience() {
    let mut solo = planner();
    hold(&mut solo, &frame(&[1]), 20.0);
    let full = of(&solo.mix, LEVELS[0].carpet.1);
    for depths in [[1, 3], [3, 1]] {
        let mut p = planner();
        hold(&mut p, &frame(&depths), 20.0);
        assert_eq!(p.mix.music[0].slot, LEVELS[0].music);
        for l in [&LEVELS[0], &LEVELS[2]] {
            let half = of(&p.mix, l.carpet.1);
            assert!(
                (half - full / 2.0).abs() < 0.01,
                "{}: {half} statt {}",
                l.biome,
                full / 2.0
            );
        }
        let river = [of(&p.mix, RIVER.1), of(&solo.mix, RIVER.1)];
        assert!(
            (river[0] - river[1]).abs() < 0.01,
            "der Fluss fließt in beiden: {river:?}"
        );
        let mut keys: Vec<i64> = p.mix.loops.iter().map(|l| l.key).collect();
        keys.sort_unstable();
        keys.dedup();
        assert_eq!(keys.len(), p.mix.loops.len(), "doppelte Schicht");
    }
    // einer oben, einer unten: die Musik der Tageszeit
    let mut p = planner();
    hold(&mut p, &frame(&[2, 0]), 20.0);
    assert_eq!(p.mix.music[0].slot, "music:tag");
    assert!(of(&p.mix, LEVELS[1].carpet.1) > 0.35 && of(&p.mix, WIND.1) > 0.05);
}

// Jeder Wechsel (hinab, tiefer, hinauf, auch nur eines Spielers): Musik und Umgebung sind nach gut 1,5 s da, dazwischen
// bleibt immer etwas zu hören, und nichts springt.
#[test]
fn a_change_of_depth_fades_without_a_hole() {
    for (from, to) in [
        (vec![0], vec![1]),
        (vec![2], vec![3]),
        (vec![1], vec![0]),
        (vec![1, 2], vec![3, 2]),
    ] {
        let mut p = planner();
        hold(&mut p, &frame(&from), 20.0);
        let mut before: Vec<_> = p.mix.loops.clone();
        let f = frame(&to);
        for t in 0..ticks(1.6) {
            let m = p.plan(&f);
            let music: f64 = m.music.iter().map(|v| v.gain * v.gain).sum();
            assert!(music > 0.98, "{from:?} → {to:?}, Takt {t}: Loch in der Musik {music}");
            for l in &m.loops {
                let old = before.iter().find(|o| o.key == l.key).map_or(0.0, |o| o.gain);
                assert!((l.gain - old).abs() < 0.08, "{} springt {old} → {}", l.slot, l.gain);
            }
            let sum = m.loops.iter().map(|l| l.gain).sum::<f64>();
            assert!(sum > 0.3, "{from:?} → {to:?}, Takt {t}: Umgebung {sum}");
            before.clone_from(&m.loops);
        }
        let now = p.mix.loops.clone();
        hold(&mut p, &f, 20.0);
        assert!(p.mix.music[1].gain == 0.0, "{:?}", p.mix.music);
        for l in &p.mix.loops {
            let then = now.iter().find(|o| o.key == l.key).map_or(0.0, |o| o.gain);
            assert!(then > 0.9 * l.gain, "{} nach 1,6 s erst {then} von {}", l.slot, l.gain);
        }
    }
}

// Aus einem Kampf in die Tiefe: überblenden statt der Pause, mit der ein Kampf sonst endet.
#[test]
fn riding_down_from_a_fight_leaves_no_silence() {
    let mut p = planner();
    let mut f = frame(&[0]);
    let mut w = world(0, &[0.0]);
    w.spawn_queue = vec![Default::default()];
    f.stages[0].world = Some(Rc::new(w));
    hold(&mut p, &f, 25.0);
    assert_eq!(p.mix.music[0].slot, "music:kampf");
    let down = frame(&[1]);
    for t in 0..ticks(2.0) {
        let sum: f64 = p.plan(&down).music.iter().map(|v| v.gain * v.gain).sum();
        assert!(sum > 0.98, "Takt {t}: {sum}");
    }
    assert_eq!(p.mix.music[0].slot, LEVELS[0].music);
}

// Unter Tage gelten Warnung und leiser Kampf wie oben.
#[test]
fn an_attack_below_sounds_like_one_above() {
    let mut p = planner();
    let mut f = frame(&[2]);
    hold(&mut p, &f, 5.0);
    let mut w = world(2, &[0.0]);
    w.spawn_queue = vec![Default::default()];
    f.stages[0].world = Some(Rc::new(w));
    p.plan(&f);
    assert_eq!(p.mix.music[0].slot, "music:warnung");
    hold(&mut p, &f, 20.0);
    assert_eq!(p.mix.music[0].slot, "music:kampf");
    assert!(of(&p.mix, LEVELS[1].carpet.1) > 0.7, "die Mine klingt weiter");
}

// Hufe auf dem Boden der Ebene, voll laut auch bei zwei Spielern in zwei Ebenen, mit dem Raum ihrer Ebene.
#[test]
fn hooves_and_effects_belong_to_their_depth() {
    let mut f = frame(&[1, 4]);
    for (st, depth) in f.stages.iter_mut().zip([1, 4]) {
        let mut w = world(depth, &[0.0, 0.0]);
        let rider = usize::from(depth == 4);
        w.players[rider].vx = 8.0;
        w.players[1 - rider].crown = Some(Default::default());
        st.world = Some(Rc::new(w));
    }
    let mut p = planner();
    hold(&mut p, &f, 3.0);
    let level = p.reg.landscape.expect("Abschnitt landschaft").gallop.level;
    for (room, slot) in [(0, LEVELS[0].hooves[2]), (3, LEVELS[3].hooves[2])] {
        let on: Vec<_> = p.mix.loops.iter().filter(|l| l.slot == slot).collect();
        assert!(on.len() == 1 && on[0].room == Some(room), "{slot}: {:?}", p.mix.loops);
        assert!((on[0].gain - level).abs() < 0.01, "{slot}: {}", on[0].gain);
    }
    let mut e = ev(&json!({"type": "coinGive", "x": 0.0}));
    e.stage = 4;
    f.events = vec![e];
    assert_eq!(
        p.plan(&f).effects.first().map(|r| r.room),
        Some(Some(3)),
        "{:?}",
        p.mix.effects
    );
    let mut top = frame(&[0]);
    top.events = vec![ev(&json!({"type": "coinGive", "x": 0.0}))];
    assert_eq!(
        planner().plan(&top).effects.first().map(|r| r.room),
        Some(None),
        "oben trocken"
    );
}

// Jeder Spieler hört die Ankunft auf seiner Ebene: unter Tage ihren Klang in ihrem Raum, oben den der Oberfläche.
#[test]
fn every_depth_greets_with_its_own_sound() {
    let mut f = frame(&[0, 3]);
    for (stage, player) in [(0, 0), (3, 1)] {
        let mut e = ev(&json!({"type": "arrived", "depth": stage, "player": player}));
        e.stage = stage;
        f.events.push(e);
    }
    let mut p = planner();
    let heard = &p.plan(&f).effects;
    let of = |slot: &str| heard.iter().find(|r| r.slot == slot).map(|r| (r.gain, r.room));
    assert_eq!(heard.len(), 2, "{heard:?}");
    assert_eq!(of("sfx:arrived"), Some((1.0, None)));
    assert_eq!(of(LEVELS[2].arrival), Some((1.0, Some(2))));
}

// Am Eingang und an gebauten Treppen lädt die andere Ebene vor; weit weg und an unfertigen Treppen nicht.
#[test]
fn the_next_depth_loads_before_the_change() {
    let at = |kind: &str, state: &str, x: f64| {
        let mut w = world(2, &[0.0]);
        w.sites = vec![Site {
            kind: kind.into(),
            state: state.into(),
            x,
            ..Site::default()
        }];
        let mut f = frame(&[2]);
        f.stages[0].world = Some(Rc::new(w));
        planner().plan(&f).soon.clone()
    };
    let down = at("stairsDown", "built", 10.0);
    assert!(
        down.contains(&LEVELS[2].music) && down.contains(&LEVELS[2].carpet.1),
        "{down:?}"
    );
    let up = at("stairsUp", "built", 10.0);
    assert!(
        up.contains(&LEVELS[0].music) && up.contains(&LEVELS[0].hooves[0]),
        "{up:?}"
    );
    // B-1385 AC-04: Am alten Tiefen-Eingang lädt nichts vor
    let mut w = world(2, &[0.0]);
    w.level.entities = vec![k3c_level::types::Entity {
        kind: "exit".into(),
        x: 10.0,
        ..Default::default()
    }];
    let mut f = frame(&[2]);
    f.stages[0].world = Some(Rc::new(w));
    assert_eq!(planner().plan(&f).soon, LEVELS[1].hooves);
    for (state, x) in [("unpaid", 10.0), ("built", 60.0)] {
        assert_eq!(
            at("stairsDown", state, x),
            LEVELS[1].hooves,
            "nur die Hufe der eigenen Ebene"
        );
    }
}
