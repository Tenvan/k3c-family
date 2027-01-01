//! Figuren für `old_art_tests.rs`: Volk, Gegner, Bosse und Könige in allen Lagen, dazu Geschosse, Stürme und Glut.

use k3c_data::Data;
use k3c_sim::dev::combat::dev_spawn_boss;
use k3c_sim::dev::spawn::dev_spawn_units;
use k3c_sim::island::Island;
use k3c_sim::state::{Crown, Hazard, ItemDrop, Job, Projectile, Site, Storm, Troop, WarnZone, Windup, World};
use k3c_sim::unit::armor::FETCH_ARMOR;
use k3c_sim::unit::ninja;

use super::stage::{Take, grown, spread};

const JOBS: [&str; 9] = [
    "build",
    "repair",
    "gather",
    "carry",
    "fetchBow",
    "fetchSword",
    "fetchHammer",
    "pickup",
    FETCH_ARMOR,
];
const WARES: [&str; 5] = ["wood", "stone", "copper", "iron", "crystal"];

/// Reiht die Liste gleichmäßig über die Stufe auf.
fn line_up<'a>(wide: &World, xs: impl ExactSizeIterator<Item = &'a mut f64>) {
    let n = xs.len();
    for (i, x) in xs.enumerate() {
        *x = spread(wide, i, n);
    }
}

/// Setzt `count` Figuren jeder Sorte.
fn crowd<'a>(isl: &mut Island, data: &Data, kind: &str, units: impl Iterator<Item = &'a String>, count: i64) {
    for unit in units {
        dev_spawn_units(isl, &data.difficulty, 0, kind, unit, count).unwrap();
    }
}

/// Gibt der `i`-ten Truppe eine Lage: Arbeit, Beruf, Last, Flucht, Führung.
fn occupy(t: &mut Troop, i: usize, w: &World) {
    let job = Job {
        r#type: JOBS[i % JOBS.len()].into(),
        resource: WARES[i % WARES.len()].into(),
        node_id: w.nodes.get(i % w.nodes.len().max(1)).map_or(0, |n| n.id),
        site_id: w.sites.get(i % w.sites.len().max(1)).map_or(0, |s| s.id),
        amount: 1,
        ..Job::default()
    };
    t.target_x = t.x + if i.is_multiple_of(2) { 0.0 } else { 12.0 };
    t.hp = t.max_hp * if i.is_multiple_of(4) { 0.4 } else { 1.0 };
    if t.serving() {
        t.profession = ["", "miner", "builder", "craftsman"][i % 4].into();
        t.hammer = i.is_multiple_of(3);
        t.carried = i.is_multiple_of(5).then(|| job.clone());
        t.job = (!i.is_multiple_of(7)).then_some(job);
        t.fleeing = i.is_multiple_of(11);
        t.near_foe = i.is_multiple_of(6);
    } else if !t.is_wild() {
        t.leader = i.is_multiple_of(3);
        t.shield_fetch = i.is_multiple_of(5);
        t.attacking = i.is_multiple_of(4);
        t.hidden = t.kind == ninja::NINJA && !t.attacking;
    }
}

/// Volk in allen Lagen, dazu Bogenschützen auf den Türmen.
fn folk(isl: &Island, at: usize, data: &Data) -> Take {
    let mut isl = isl.clone();
    // B-1431: Den Ninja lädt nur die Welt mit seinem Dojo
    let dojo = |s: &Site| s.kind == ninja::DOJO;
    let own = isl.stages.iter().any(|w| w.sites.iter().chain(&w.parked).any(dojo));
    let kinds = data.troops.keys().filter(|k| own || *k != ninja::NINJA);
    crowd(&mut isl, data, "troop", kinds, 40);
    let mut w = grown(&isl, at);
    let still = w.clone();
    let mut troops = std::mem::take(&mut w.troops);
    line_up(&still, troops.iter_mut().map(|t| &mut t.x));
    for (i, t) in troops.iter_mut().enumerate() {
        occupy(t, i, &still);
    }
    let towers = still.sites.iter().filter(|s| s.kind == "tower");
    let archers = troops.iter_mut().filter(|t| t.kind.to_lowercase().contains("archer"));
    for (t, s) in archers.zip(towers) {
        (t.tower_id, t.x) = (Some(s.id), s.x);
    }
    w.troops = troops;
    Take::new("Volk", w)
}

fn crown(owner: i64, state: &str, x: f64) -> Crown {
    Crown {
        owner,
        state: state.into(),
        x,
        from_x: x - 3.0,
        to_x: x + 3.0,
        t: 0.5,
        ..Crown::default()
    }
}

/// Gegner der Ebene in allen Lagen; `kinds` sind die ihres Pakets.
fn foes(isl: &Island, at: usize, data: &Data, kinds: &[String]) -> Take {
    let mut isl = isl.clone();
    crowd(&mut isl, data, "enemy", kinds.iter(), 12);
    let mut w = grown(&isl, at);
    let still = w.clone();
    line_up(&still, w.enemies.iter_mut().map(|e| &mut e.x));
    for (i, e) in w.enemies.iter_mut().enumerate() {
        e.hp *= if i.is_multiple_of(3) { 0.5 } else { 1.0 };
        e.fleeing = i.is_multiple_of(5);
        e.carried_gold = i64::from(i.is_multiple_of(4)) * 3;
        e.carried = i.is_multiple_of(6).then(|| ItemDrop {
            kind: ["shield", "wood", "bow"][i % 3].into(),
            ..ItemDrop::default()
        });
        e.crown = (i % 8 == 1).then(|| crown((i % 2) as i64, "enemy", e.x));
        e.stun = f64::from(u8::from(i % 7 == 2)) * 2.0;
        e.taunt_for = f64::from(u8::from(i % 7 == 3)) * 2.0;
        e.slow_for = f64::from(u8::from(i % 7 == 4)) * 2.0;
        e.guard = i.is_multiple_of(9);
    }
    missiles(&mut w);
    Take::new("Gegner", w)
}

/// Geschosse beider Seiten, Stürme und Glut mit und ohne Vorwarnung.
fn missiles(w: &mut World) {
    let foes: Vec<(i64, String, f64)> = w.enemies.iter().map(|e| (e.id, e.kind.clone(), e.x)).collect();
    for (i, (id, kind, x)) in foes.into_iter().enumerate() {
        let own = i.is_multiple_of(2);
        w.projectiles.push(Projectile {
            id: 95_000 + i as i64,
            x: x + 4.0,
            target_id: if own { id } else { w.players[0].id },
            team: if own { "player" } else { "enemy" }.into(),
            speed: 10.0,
            cause: if own { String::new() } else { kind },
            splash: f64::from(u8::from(i.is_multiple_of(5))) * 3.0,
            ..Projectile::default()
        });
    }
    let mid = w.hub_x;
    // Brennenden Boden legen nur Bosse der Tiefen
    let burns: &[(f64, f64)] = if w.biome.depth > 0 {
        &[(20.0, 0.0), (32.0, 0.5)]
    } else {
        &[]
    };
    for &(dx, warn_in) in burns {
        w.hazards.push(Hazard {
            x: mid + dx,
            radius: 4.0,
            seconds_left: 5.0,
            warn_in,
            warn_until: w.time + warn_in,
            cause: "lavaGolem".into(),
            ..Hazard::default()
        });
    }
    w.storms.push(Storm {
        x: mid - 20.0,
        radius: 6.0,
        left: 3.0,
        owner: w.players[0].id,
        ..Storm::default()
    });
}

/// Jeder Boss der Tiefe, der Endboss in jeder Phase, beim Ausholen und betäubt.
fn bosses(isl: &Island, at: usize, data: &Data) -> Vec<Take> {
    let depth = isl.stages[at].biome.depth;
    let own = isl.stages[at].lair_boss.as_ref().map(|b| b.id.clone());
    let small = data.bosses.bosses.iter().filter(|b| b.depth == depth);
    let end = data.bosses.end_bosses.iter().filter(|b| Some(&b.id) == own.as_ref());
    let mut out = Vec::new();
    for b in small.chain(end) {
        let mut isl = isl.clone();
        dev_spawn_boss(&mut isl, &data.difficulty, 0, &b.id).unwrap();
        for phase in 0..b.phases.len().max(1) as i64 {
            for strikes in [false, true] {
                let mut w = grown(&isl, at);
                let (x, range) = (w.hub_x + 24.0, 6.0);
                for e in w.enemies.iter_mut().filter(|e| e.boss) {
                    (e.x, e.phase, e.stun) = (x, phase, if strikes { 0.0 } else { 1.0 });
                    e.warn = strikes.then_some(WarnZone { x, r: range, r#in: 0.4 });
                    e.windup = strikes.then(|| Windup {
                        x,
                        r: range,
                        left: 0.4,
                        ..Windup::default()
                    });
                }
                missiles(&mut w);
                out.push(Take::new(format!("{} Phase {phase}, holt aus {strikes}", b.id), w));
            }
        }
    }
    out
}

/// Die Könige: Krone am Boden, in der Luft und getragen, Schild, Banner, Tarnung, letztes Gefecht, Erschöpfung.
fn kings(isl: &Island, at: usize) -> Vec<Take> {
    let base = grown(isl, at);
    let mut out = Vec::new();
    for state in ["ground", "flying", "enemy", "player"] {
        let mut w = base.clone();
        for p in &mut w.players {
            p.crown = Some(crown(p.index, state, p.x + 4.0));
        }
        out.push(Take::new(format!("Krone {state}"), w));
    }
    let mut w = base.clone();
    for (p, side) in w.players.iter_mut().zip([1, -1]) {
        (p.shield, p.shield_for, p.banner, p.banner_out) = (20.0, 5.0, side, side > 0);
        (p.last_stand_for, p.gold, p.vx, p.exhausted) = (3.0, 40, 8.0, true);
    }
    out.push(Take::new("König im letzten Gefecht", w));
    if let Some(gate) = &base.mount_gate {
        let mut w = base.clone();
        w.players.iter_mut().for_each(|p| p.mount.clone_from(&gate.mount));
        out.push(Take::new("König auf dem Tier der Welt", w));
    }
    let mut w = base;
    for p in &mut w.players {
        (p.stealth_for, p.hits, p.paying, p.facing) = (3.0, 1, true, -1);
    }
    out.push(Take::new("König getarnt", w));
    out
}

/// Alle Figuren der Stufe; `kinds` sind die Gegner ihres Pakets.
pub fn figures(isl: &Island, at: usize, data: &Data, kinds: &[String]) -> Vec<Take> {
    let mut out = vec![folk(isl, at, data), foes(isl, at, data, kinds)];
    out.extend(bosses(isl, at, data));
    out.extend(kings(isl, at));
    out
}
