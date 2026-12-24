//! Angekündigte Flächen gegen die echte Simulation: Ort und Breite der Warnung sind die der Schadensfläche, für jeden Boss
//! mit Flächenangriff und beide Elite-Gegner; gezeichnet wird bis genau an diese Kanten.

use k3c_sim::boss::data::boss_by_id;
use k3c_sim::boss::endboss::EndbossFight;
use k3c_sim::boss::{boss_ability, spawn_boss};
use k3c_sim::enemies::waves::step_projectiles;
use k3c_sim::enemies::{spawn_enemy, step_enemies};
use k3c_sim::state::links::values;
use k3c_sim::state::{IslandRef, Player, World};
use k3c_sim::world::state_mirror::mirror_state;

use super::super::hazards::bosses;
use super::*;

const DT: f64 = 1.0 / 30.0;

/// Alle Bosse samt Phase (0 = ohne), deren Fähigkeit eine Fläche trifft.
fn area_bosses() -> Vec<(&'static str, usize)> {
    let mut out = Vec::new();
    let file = bosses();
    for b in file.bosses.iter().chain(&file.end_bosses) {
        if b.kind != "end" && b.ability.r#type != "summon" {
            out.push((b.id.as_str(), 0));
        }
        for (i, p) in b.phases.iter().enumerate() {
            if p.ability.as_ref().is_some_and(|a| a.r#type != "summon") {
                out.push((b.id.as_str(), i));
            }
        }
    }
    out
}

/// Zwei Könige neben dem Angreifer bei 300.
fn stage() -> World {
    let king = |index: i64, x: f64| Player {
        id: 100 + index,
        index,
        x,
        gold: 100,
        ..Player::default()
    };
    World {
        players: vec![king(0, 299.0), king(1, 301.0)],
        hub_x: 200.0,
        ..World::default()
    }
}

/// Lässt den Angreifer `ei` ausholen; liefert die erste angekündigte Fläche und dann die Fläche, die wirklich trifft.
fn announced_and_hit(w: &mut World, ei: usize, isl: &mut IslandRef, boss: bool) -> (Zone, (f64, f64)) {
    if boss {
        boss_ability(w, ei, Some(isl));
    } else {
        step_enemies(w, None, DT);
    }
    let mut first = None;
    for _ in 0..40 {
        mirror_state(w, 0, None);
        let seen: Vec<Zone> = zones(w, 0.0).collect();
        assert!(seen.len() <= 1, "eine Fläche, nicht zwei: {seen:?}");
        first = first.or(seen.first().copied());
        if let Some(h) = w.hazards.first() {
            return (first.expect("Warnung"), (h.x, h.radius));
        }
        let hit = w.events.iter().find(|e| e["type"] == "strike" || e["type"] == "splash");
        if let Some(e) = hit {
            let at = e.get("at").unwrap_or(&e["x"]).as_f64().expect("Ort");
            return (first.expect("Warnung"), (at, e["r"].as_f64().expect("Halbmesser")));
        }
        w.events.clear();
        w.time += DT;
        step_enemies(w, None, DT);
        step_projectiles(w, None, DT);
    }
    panic!("kein Schlag");
}

fn same(zone: Zone, (x, r): (f64, f64), who: &str) {
    assert!(
        (zone.x - x).abs() < 0.05 && (zone.r - r).abs() < 1e-9,
        "{who}: {zone:?} gegen {x} ± {r}"
    );
    assert!(zone.k < 0.1, "{who}: beginnt am Anfang, {zone:?}");
}

#[test]
fn warnung_deckt_die_schadensflaeche_jedes_bosses() {
    let all = area_bosses();
    assert!(all.len() >= 8, "{all:?}");
    for (kind, phase) in all {
        let mut w = stage();
        let v = values(&w);
        let b = boss_by_id(&v.bosses, kind).expect(kind);
        let ei = spawn_boss(&mut w, &v, b, 300.0, None);
        w.enemies[ei].aoe_in = 0.0;
        w.events.clear();
        let mut isl = IslandRef {
            endboss: Some(EndbossFight {
                phase,
                ..EndbossFight::default()
            }),
            ..IslandRef::default()
        };
        let (zone, hit) = announced_and_hit(&mut w, ei, &mut isl, true);
        same(zone, hit, kind);
    }
}

#[test]
fn warnung_deckt_die_schadensflaeche_beider_eliten() {
    for kind in ["caveTroll", "crystalGuardian"] {
        let mut w = stage();
        let ei = spawn_enemy(&mut w, kind, 300.0, None);
        w.events.clear();
        let (zone, hit) = announced_and_hit(&mut w, ei, &mut IslandRef::default(), false);
        same(zone, hit, kind);
    }
}

/// Die Ankündigung schwillt innerhalb der Ausholzeit von 0 auf 1 und läuft zwischen zwei Takten weiter.
#[test]
fn schwillt_in_der_ausholzeit_an() {
    let e = Enemy {
        kind: "trollKing".into(),
        boss: true,
        warn: Some(k3c_sim::state::WarnZone {
            x: 5.0,
            r: 3.0,
            r#in: 0.35,
        }),
        ..Enemy::default()
    };
    let w = World {
        enemies: vec![e],
        ..World::default()
    };
    let at = |lag| zones(&w, lag).next().expect("Fläche").k;
    assert!((at(0.0) - 0.5).abs() < 1e-6);
    assert!(at(1.0 / 30.0) < at(0.0), "das Bild davor ist weniger weit");
}

/// Eine angekündigte Flammenfläche brennt noch nicht, und stirbt der Werfer, warnt der fliegende Splitter allein.
#[test]
fn flammenflaeche_und_verwaister_splitter() {
    use k3c_sim::state::{GroundShot, Hazard, Projectile};
    let w = World {
        hazards: vec![Hazard {
            x: 8.0,
            radius: 1.5,
            seconds_left: 5.0,
            warn_in: 0.7,
            cause: "lavaGolem".into(),
            ..Hazard::default()
        }],
        projectiles: vec![Projectile {
            splash: 2.0,
            cause: "shardTitan".into(),
            ground: Some(GroundShot {
                x: 3.0,
                left: 0.35,
                ..GroundShot::default()
            }),
            ..Projectile::default()
        }],
        ..World::default()
    };
    let list: Vec<(f64, f64, f32)> = zones(&w, 0.0).map(|z| (z.x, z.r, z.k)).collect();
    assert_eq!(list.len(), 2);
    assert_eq!((list[0].0, list[0].1), (3.0, 2.0));
    assert!((list[0].2 - 0.5).abs() < 1e-6 && list[1].2 == 0.0, "{list:?}");
    assert_eq!(super::super::hazards::burning(&w).count(), 0);
}
