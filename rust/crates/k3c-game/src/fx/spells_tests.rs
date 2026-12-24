//! Zauber: Rezepte zu allen Fertigkeiten, Zeiten, Dauerzauber am Zustand der Welt, Blitzgrenze, Rückfall ohne Blatt.

use std::rc::Rc;

use serde_json::json;

use k3c_platform::TexId;
use k3c_sim::state::{Site, Storm, Troop};

use super::super::effects::Kind;
use super::super::spells_recipes::RECIPES;
use super::super::stage::StageFx;
use super::super::status::status_marks;
use super::super::testutil::event_of;
use super::*;
use crate::view::frame::Event;

const TICK: f64 = 1.0 / 30.0;

fn clip(frames: i64) -> Clip {
    Clip {
        tex: TexId(0),
        glow: None,
        frames,
        fps: 20.0,
        w: 10.0,
        h: 10.0,
        columns: 4,
        foot: (5.0, 5.0),
        density: 45.3,
        stride: 0.0,
    }
}

fn art() -> Painted {
    Painted::of([
        ("zauber/feuerball", "kugel", clip(12)),
        ("zauber/feuerball", "einschlag", clip(20)),
        ("zauber/eisenwall", "auf", clip(10)),
        ("zauber/eisenwall", "stand", clip(20)),
        ("zauber/eisenwall", "ab", clip(10)),
        ("zauber/gewitter", "wolke", clip(20)),
        ("zauber/gewitter", BOLTS[0], clip(8)),
        ("zauber/gewitter", BOLTS[1], clip(8)),
        ("zauber/gewitter", BOLTS[2], clip(8)),
        ("zauber/gewitter", "einschlag", clip(8)),
        ("zauber/heilung", "licht", clip(20)),
        ("effekte/sturz", "idle", clip(10)),
    ])
}

/// König mit Kennung 3 am Ort 2, blickt nach rechts.
fn world() -> World {
    let mut w = World::default();
    w.players.push(Player {
        id: 3,
        index: 0,
        x: 2.0,
        facing: 1,
        ..Player::default()
    });
    w
}

fn stage() -> StageFx {
    let mut s = StageFx::new(0);
    s.painted = Some(Rc::new(art()));
    s
}

fn cast(skill: &str, x: f64, radius: f64) -> Event {
    event_of(
        0,
        json!({"type": "skillCast", "from": 3, "skill": skill, "x": x, "radius": radius}),
    )
}

/// Ein Bild wie in `Fx::listen`.
fn turn(s: &mut StageFx, w: &World, events: &[Event], now: f64) {
    s.expire(now);
    s.prepare(events.iter(), now);
    for e in events {
        s.event("de", e, w, now);
    }
    s.settle(w, now);
}

#[test]
fn jede_aktive_fertigkeit_hat_ein_rezept() {
    let active: Vec<&String> = skills()
        .iter()
        .filter(|(_, s)| s.kind == "active")
        .map(|(id, _)| id)
        .collect();
    assert_eq!(active.len(), RECIPES.len());
    for id in active {
        let r = Recipe::of(id).unwrap_or_else(|| panic!("{id} ohne Rezept"));
        assert!(r.sheet.starts_with("zauber/") && !r.anims().is_empty());
        assert!(spell_time(id).hit > 0.0);
    }
}

#[test]
fn feuerball_trifft_erst_nach_dem_flug() {
    let (w, mut s) = (world(), stage());
    let kill = event_of(0, json!({"type": "kill", "x": 8.5}));
    let far = event_of(0, json!({"type": "kill", "x": 30.0}));
    turn(&mut s, &w, &[kill, far, cast("fireball", 8.0, 3.0)], 1.0);
    let c = &s.spells.casts[0];
    assert_eq!((c.x, c.dir, c.on), (8.0, 1.0, Carrier::Place));
    let starts: Vec<f64> = s.effects.iter().map(|e| e.start).collect();
    assert_eq!(
        starts,
        [1.0 + spell_time("fireball").hit, 1.0],
        "nur der Getroffene wartet"
    );
    assert!(s.effects.iter().all(|e| e.kind == Kind::Kill), "kein alter Lichtschein");
    turn(&mut s, &w, &[], 1.0 + TICK);
    assert_eq!(s.effects.len(), 2, "wartende Effekte bleiben");
    turn(&mut s, &w, &[], 1.65);
    assert!(s.spells.casts[0].bright, "der Einschlag darf blitzen");
    turn(&mut s, &w, &[], 1.0 + 0.62 + 1.1);
    assert!(s.spells.casts.is_empty(), "nach dem Blatt vorbei");
}

#[test]
fn ohne_blatt_bleibt_der_lichtschein() {
    let (w, mut s) = (world(), stage());
    turn(&mut s, &w, &[cast("meteor", 8.0, 15.0)], 1.0);
    assert!(s.spells.casts.is_empty());
    assert!(s.effects.iter().any(|e| e.kind == Kind::Skill));
}

#[test]
fn eisenwall_steht_solange_der_schild_haelt() {
    let (mut w, mut s) = (world(), stage());
    (w.players[0].shield, w.players[0].shield_for) = (500.0, 10.0);
    turn(&mut s, &w, &[cast("ironWall", 2.0, 0.0)], 1.0);
    w.players[0].x = 4.0;
    turn(&mut s, &w, &[], 6.0);
    let c = &s.spells.casts[0];
    assert_eq!((c.end, c.at(&w)), (None, 4.0 + WALL_AHEAD), "er geht mit dem König");
    let mut marks = status_marks(Vec::new(), &w, &|_| Vec::new());
    s.spells.hush(&mut marks, &w);
    assert_eq!(marks.len(), 1, "der Balken bleibt");
    assert_eq!(marks[0].radius, 0.0, "der alte Schein nicht");
    w.players[0].shield = 460.0;
    turn(&mut s, &w, &[], 6.5);
    assert_eq!(s.spells.casts[0].blow, 6.5, "ein Treffer lässt ihn aufleuchten");
    w.players[0].shield = 0.0;
    turn(&mut s, &w, &[], 7.0);
    assert_eq!(s.spells.casts[0].end, Some(7.0));
    turn(&mut s, &w, &[], 7.4);
    assert_eq!(s.spells.casts.len(), 1, "er klingt aus");
    turn(&mut s, &w, &[], 7.6);
    assert!(s.spells.casts.is_empty());
}

/// Läuft fünf Sekunden Gewitter und zählt die Einschläge samt kleinstem Abstand.
fn bolts(no_flash: bool) -> (usize, f64) {
    let (mut w, mut s) = (world(), stage());
    s.no_flash = no_flash;
    w.storms.push(Storm {
        x: 10.0,
        radius: 5.0,
        left: 5.0,
        ..Storm::default()
    });
    turn(&mut s, &w, &[cast("lightningStorm", 10.0, 5.0)], 1.0);
    let mut starts: Vec<f64> = Vec::new();
    for i in 1..150 {
        // Das Gewitter trifft in jedem Takt; die Funken dürfen den Blitzen nicht den Platz nehmen
        let hit = event_of(0, json!({"type": "hit", "x": 9.0, "target": "enemy", "damage": 0.3}));
        turn(&mut s, &w, &[hit], 1.0 + f64::from(i) * TICK);
        if let Some(b) = s.spells.casts[0].bolt.filter(|b| starts.last() != Some(&b.start)) {
            assert!((b.x - 10.0).abs() <= 5.0, "im Wirkkreis");
            assert_eq!(b.bright, !no_flash);
            starts.push(b.start);
        }
    }
    w.storms.clear();
    turn(&mut s, &w, &[], 6.0);
    assert_eq!(s.spells.casts[0].end, Some(6.0), "die Wolke zieht mit dem Sturm ab");
    let gap = starts.windows(2).map(|p| p[1] - p[0]).fold(f64::MAX, f64::min);
    (starts.len(), gap)
}

#[test]
fn gewitter_haelt_die_blitzgrenze() {
    let (n, gap) = bolts(false);
    assert!((4..=6).contains(&n), "{n} Einschläge");
    assert!(gap >= BOLT_GAP - 1e-6, "Abstand {gap}");
    assert!(bolts(true).0 > 0, "„Blitze aus“: gedämpfte Einschläge ohne Blitz");
}

#[test]
fn heilung_folgt_dem_geheilten() {
    let (mut w, mut s) = (world(), stage());
    for (id, x) in [(11, 4.0), (12, 6.0)] {
        w.troops.push(Troop {
            id,
            x,
            hp: 5.0,
            ..Troop::default()
        });
    }
    turn(&mut s, &w, &[], 1.0);
    w.troops[1].hp = 20.0;
    turn(&mut s, &w, &[cast("heal", 2.0, 0.0)], 1.0 + TICK);
    w.troops[1].x = 7.0;
    assert_eq!(s.spells.casts[0].at(&w), 7.0);
}

#[test]
fn ausbau_staubt_am_richtigen_platz() {
    let (mut w, mut s) = (world(), stage());
    for (id, x) in [(1, -20.0), (2, 20.0)] {
        w.sites.push(Site {
            id,
            x,
            kind: "wall".into(),
            state: "built".into(),
            level: 1,
            ..Site::default()
        });
    }
    let step = event_of(
        0,
        json!({"type": "buildProgress", "x": 20.0, "kind": "wall", "percent": 75}),
    );
    turn(&mut s, &w, &[step], 1.0);
    w.sites[0].level = 2;
    let up = event_of(0, json!({"type": "upgraded", "kind": "wall", "level": 2}));
    turn(&mut s, &w, std::slice::from_ref(&up), 1.0 + TICK);
    w.sites[1].level = 2;
    turn(&mut s, &w, &[up], 1.0 + 2.0 * TICK);
    let at: Vec<f64> = s
        .effects
        .iter()
        .filter(|e| e.kind == Kind::Built)
        .map(|e| e.x)
        .collect();
    assert_eq!(
        at,
        [-20.0, 20.0],
        "links wird zuerst fertig, obwohl rechts zuletzt gebaut wurde"
    );
}
