//! Wilder Lauf: zwei Monarchen mit gewürfelten Eingaben in fünf Ebenen. Geprüft wird nach jedem Takt, was immer gelten
//! muss. Die Eingaben kommen aus einer festen Folge, der Lauf ist wiederholbar.

use super::*;

/// Kleine feste Zufallsfolge nur für die Eingaben des Tests.
struct Dice(u64);

impl Dice {
    fn roll(&mut self, n: u64) -> u64 {
        self.0 = self
            .0
            .wrapping_mul(6_364_136_223_846_793_005)
            .wrapping_add(1_442_695_040_888_963_407);
        (self.0 >> 33) % n
    }
}

/// Eingabe eines Monarchen für die nächste halbe Sekunde.
fn wild(d: &mut Dice) -> PlayerCommand {
    PlayerCommand {
        move_x: [-1.0, 0.0, 1.0][d.roll(3) as usize],
        sprint: d.roll(2) == 0,
        pay: d.roll(3) == 0,
        attack: d.roll(4) == 0,
        skill: d.roll(5) as i64,
    }
}

/// Setzt einen Monarchen auf eine gewürfelte Treppe seiner Ebene, damit oft gewechselt wird.
fn near_stairs(isl: &mut Island, d: &mut Dice, index: i64) {
    let w = &isl.stages[isl.stage_of(index).expect("Stufe")];
    let kinds: Vec<&str> = [DOWN, UP]
        .into_iter()
        .filter(|k| w.sites.iter().any(|s| s.kind == *k && s.state == "built"))
        .collect();
    if let Some(kind) = kinds.get(d.roll(2) as usize) {
        to_stairs(isl, index, kind);
    }
}

fn check(isl: &Island, tick: usize) {
    let players = isl.players();
    let who: Vec<i64> = players.iter().map(|p| p.index).collect();
    assert_eq!(who, [0, 1], "Takt {tick}: jeder genau einmal");
    let s = &isl.stock;
    let least = [s.wood, s.stone, s.copper, s.iron, s.crystal].into_iter().min();
    assert!(least >= Some(0), "Takt {tick}: Vorrat {s:?}");
    for (i, w) in isl.stages.iter().enumerate() {
        assert_eq!(w.stock, *s, "Takt {tick}, Stufe {i}: Vorrat nicht gespiegelt");
        assert_eq!(
            w.time, isl.stages[0].time,
            "Takt {tick}, Stufe {i}: Zeit läuft auseinander"
        );
        for p in &w.players {
            assert!(
                p.gold >= 0 && p.x.is_finite(),
                "Takt {tick}: Monarch {} {} {}",
                p.index,
                p.gold,
                p.x
            );
            assert!((0.0..=w.width_units).contains(&p.x), "Takt {tick}: außerhalb der Karte");
            if let Some(c) = p.crown.as_ref().filter(|c| c.state == "player") {
                let here = w.players.iter().any(|q| q.id == c.carrier);
                assert!(here, "Takt {tick}: der Träger der Krone steht in einer anderen Ebene");
            }
        }
    }
}

/// `seconds` Spielzeit; liefert die Zahl der Wechsel, die getrennten Takte und den Endstand als Text.
fn storm(seed: u64, seconds: f64) -> (usize, usize, String) {
    let (data, mut isl) = apart(&format!("sturm-{seed}"), &[0, 1, 2, 3, 4]);
    isl.stages.iter_mut().for_each(|w| w.cycle_speed = 20.0);
    let mut d = Dice(seed);
    let (mut moves, mut apart_ticks) = (0, 0);
    let mut cmds = vec![PlayerCommand::default(); 2];
    for t in 0..(seconds / DT) as usize {
        if t % 15 == 0 {
            cmds = vec![wild(&mut d), wild(&mut d)];
            if d.roll(4) == 0 {
                let index = d.roll(2) as i64;
                near_stairs(&mut isl, &mut d, index);
            }
        }
        let before = stages(&isl);
        step_island(&mut isl, &cmds, &data.difficulty, DT);
        if isl.over {
            break;
        }
        check(&isl, t);
        let now = stages(&isl);
        moves += usize::from(before.0 != now.0) + usize::from(before.1 != now.1);
        apart_ticks += usize::from(now.0 != now.1);
    }
    let end = crate::island::testutil::save_json(&isl, "2026-12-25T09:00:00Z");
    (moves, apart_ticks, end)
}

#[test]
fn wilder_lauf_haelt_alle_regeln() {
    let mut all = (0, 0);
    for seed in 1..=4 {
        let (moves, apart_ticks, end) = storm(seed, 90.0);
        println!(
            "Folge {seed}: {moves} Wechsel, {:.0} s getrennt",
            apart_ticks as f64 * DT
        );
        all = (all.0 + moves, all.1 + apart_ticks);
        if seed == 1 {
            assert_eq!(storm(seed, 90.0).2, end, "gleiche Eingaben, gleicher Stand");
        }
    }
    assert!(all.0 > 40 && all.1 > 2000, "zu wenig Wechsel: {all:?}");
}
