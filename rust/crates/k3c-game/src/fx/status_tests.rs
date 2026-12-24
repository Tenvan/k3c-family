//! Port von `native/k3c-game/fx/status_test.go`.

use std::cell::Cell;

use k3c_sim::state::{Castle, Crown, Enemy, Player, Storm, World};

use super::effects::UNIT_PX;
use super::looks::*;
use super::pending::Aura;
use super::status::*;
use super::testutil::{new_fx, stage_of};
use crate::view::frame::Frame;
use crate::view::layer::Listener;

fn no_auras(_: &Player) -> Vec<Aura> {
    Vec::new()
}

fn status_players() -> Vec<Player> {
    vec![
        Player {
            index: 0,
            x: 10.0,
            shield: shield_max() / 2.0,
            shield_for: 3.0,
            last_stand_for: 1.0,
            ..Default::default()
        },
        Player {
            index: 1,
            x: 20.0,
            crown: Some(Crown::default()),
            shield_for: 3.0,
            shield: 5.0,
            ..Default::default()
        },
    ]
}

fn status_enemies() -> Vec<Enemy> {
    vec![
        Enemy {
            x: 30.0,
            hp: 5.0,
            stun: 1.0,
            slow_for: 2.0,
            taunt_for: 1.0,
            ..Default::default()
        },
        Enemy {
            x: 40.0,
            hp: 0.0,
            stun: 1.0,
            ..Default::default()
        },
        Enemy {
            x: 60.0,
            hp: 5.0,
            boss: true,
            stun: 1.0,
            ..Default::default()
        },
    ]
}

/// Welt der Test-Marken: ein lebender und ein gefallener Monarch, drei Gegner, zwei Stürme.
fn status_world() -> World {
    World {
        castle: Castle {
            x: 50.0,
            ..Default::default()
        },
        players: status_players(),
        enemies: status_enemies(),
        storms: vec![
            Storm {
                x: 70.0,
                radius: 3.0,
                left: 2.0,
                ..Default::default()
            },
            Storm {
                x: 80.0,
                radius: 3.0,
                ..Default::default()
            },
        ],
        ..Default::default()
    }
}

/// statusMarks (statusLooks.test.ts, B-675): Boden zuerst, nur Lebende, Schild-Anteil, Holy Ground an der Burg.
#[test]
fn status_marken() {
    let w = status_world();
    let auras = |p: &Player| {
        if p.index != 0 {
            return Vec::new();
        }
        vec![
            Aura {
                skill: "holyGround".into(),
                radius: 6.0,
                castle: true,
            },
            Aura {
                skill: "unbekannt".into(),
                radius: 0.2,
                castle: false,
            },
        ]
    };
    let ms = status_marks(Vec::new(), &w, &auras);
    let kinds: Vec<StatusKind> = ms.iter().map(|m| m.kind).collect();
    use StatusKind as K;
    let want = [
        K::Aura,
        K::Aura,
        K::Storm,
        K::Shield,
        K::LastStand,
        K::Slow,
        K::Stun,
        K::Stun,
        K::Taunt,
    ];
    assert_eq!(kinds, want, "Reihenfolge");
    assert!(
        ms[0].x == 50.0 && ms[0].color == 0x8f974a && ms[1].radius == 32.0 && ms[1].color == AURA_FALLBACK,
        "Auren: Burg, Farbe des Skills, mindestens eine Unit: {:?} {:?}",
        ms[0],
        ms[1]
    );
    assert_eq!(ms[3].share, 0.5, "Schild-Anteil");
    assert!(ms[7].y == STATUS_BOSS_Y && ms[6].y == STATUS_Y, "über dem Boss höher");
    assert!(
        status_marks(ms, &World::default(), &no_auras).is_empty(),
        "leere Welt: keine Marken"
    );
}

#[test]
fn warnkreis() {
    assert!(
        urgency(WARN_WINDOW / 2.0) == 0.5 && urgency(WARN_WINDOW * 4.0) == 0.0 && urgency(0.0) == 1.0,
        "Dringlichkeit: Hälfte, weit weg, jetzt"
    );
}

/// Lernen eines passiven Skills zeigt seinen Ring am Monarchen; der erste Stand und ein Stufenwechsel nicht.
#[test]
fn lern_ring() {
    let mut w = World::default();
    w.players.push(Player::default());
    let mut d = new_fx();
    let mut f = Frame {
        stages: vec![stage_of(0, &w)],
        ..Frame::default()
    };
    d.listen(&f);
    let n = d.stage(0).expect("Stufe 0").effects.len();
    assert_eq!(n, 0, "erster Stand: kein Ring, {n}");
    w.players[0]
        .skills
        .extend(["taunt".to_string(), "thickSkin".to_string()]);
    f.stages = vec![stage_of(0, &w)];
    f.clock = 0.1;
    d.listen(&f);
    let es = &d.stage(0).expect("Stufe 0").effects;
    assert!(
        es.len() == 1 && es[0].look.color == skill_looks()["thickSkin"].color,
        "nur der passive Skill bekommt einen Ring: {es:?}"
    );
    w.players[0].skills.push("guardian".to_string());
    f.stages = vec![stage_of(1, &w)];
    d.listen(&f);
    assert!(
        d.stage(1).expect("Stufe 1").effects.is_empty(),
        "nach dem Stufenwechsel zählt der erste Stand nicht"
    );
}

/// Der Auren-Zwischenspeicher fragt die Quelle nur bei geänderten Skills oder neuer Welt neu (Go prüft zusätzlich, dass
/// nichts angelegt wird; in Rust zählt der Test die Aufrufe der Quelle).
#[test]
fn aura_cache() {
    let w = World::default();
    let mut p = Player {
        index: 0,
        skills: vec!["unbekannt".into()],
        ..Default::default()
    };
    let calls = Cell::new(0);
    let source = |_: &World, _: &Player| {
        calls.set(calls.get() + 1);
        Vec::new()
    };
    let mut c = AuraCache::default();
    c.of(&w, &p, &source);
    for _ in 0..10 {
        c.of(&w, &p, &source);
    }
    assert_eq!(calls.get(), 1, "gleiche Skills: nur ein Aufruf der Quelle");
    p.skills.push("nochwas".into());
    c.of(&w, &p, &source);
    assert_eq!(calls.get(), 2, "geänderte Skills: neu gefragt");
    assert!(
        c.entries.len() == 1 && c.entries[0].skills.len() == 2,
        "Skills nicht übernommen: {:?}",
        c.entries
    );
    let w2 = World::default();
    c.of(&w2, &p, &source);
    assert_eq!(calls.get(), 3, "neue Welt: neu gefragt");
    p.crown = Some(Crown::default());
    assert!(c.of(&w2, &p, &source).is_empty(), "gefallen mit Auren");
    assert_eq!(calls.get(), 3, "gefallen: Quelle nicht gefragt");
}

/// AU1 (B-1228): Die Ausdauer-Leiste erscheint nur beim verbrauchten Spieler, zeigt den Rest und färbt sich bei gesperrtem
/// Galopp; der volle Spieler 2 hat keine.
#[test]
fn ausdauer_leiste_je_spieler() {
    let w = World {
        players: vec![
            Player {
                index: 0,
                x: 10.0,
                stamina_used: 25.0,
                ..Default::default()
            },
            Player {
                index: 1,
                x: 20.0,
                ..Default::default()
            },
            Player {
                index: 2,
                x: 30.0,
                stamina_used: 100.0,
                exhausted: true,
                ..Default::default()
            },
        ],
        ..Default::default()
    };
    let ms = status_marks(Vec::new(), &w, &no_auras);
    let bars: Vec<&Mark> = ms.iter().filter(|m| m.kind == StatusKind::Stamina).collect();
    assert_eq!(bars.len(), 2, "nur Spieler mit verbrauchter Ausdauer");
    assert!((bars[0].share - 0.75).abs() < 1e-9 && bars[0].color == STAMINA_COLOR);
    assert!(bars[1].share == 0.0 && bars[1].color == STAMINA_EMPTY_COLOR);
}

/// Zwischen zwei Takten gleiten Figuren weiter; was an ihnen hängt, geht mit, was am Ort hängt, bleibt.
#[test]
fn marke_folgt_ihrer_figur() {
    let mut w = World {
        players: vec![Player {
            index: 3,
            x: 10.0,
            stamina_used: 25.0,
            ..Default::default()
        }],
        enemies: vec![Enemy {
            id: 7,
            x: 40.0,
            hp: 5.0,
            slow_for: 1.0,
            ..Default::default()
        }],
        storms: vec![Storm {
            x: 60.0,
            left: 1.0,
            radius: 2.0,
            ..Default::default()
        }],
        ..Default::default()
    };
    let ms = status_marks(Vec::new(), &w, &no_auras);
    w.players[0].x = 9.6;
    w.enemies[0].x = 40.3;
    let x = |kind, w: &World| {
        let m = ms.iter().find(|m| m.kind == kind).expect("Marke");
        m.at(w)
    };
    assert!((x(StatusKind::Stamina, &w) - 9.6).abs() < 1e-9);
    assert!((x(StatusKind::Slow, &w) - (40.3 - 18.0 / UNIT_PX)).abs() < 1e-9);
    assert!((x(StatusKind::Storm, &w) - 60.0).abs() < 1e-9);
    w.players.clear();
    assert!(
        (x(StatusKind::Stamina, &w) - 10.0).abs() < 1e-9,
        "ohne Figur bleibt die Marke stehen"
    );
}
