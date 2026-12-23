//! Der Planer im Ablauf: ein Angriff von der Warnung bis zur Entwarnung (AC-02), die Kulisse des Menüs, der Startfilm.

use std::sync::Arc;

use serde_json::json;

use k3c_sim::state::{Enemy, QueuedSpawn, World};

use super::deck::ticks;
use super::events::{NIGHT_GAIN_VAL, SLOT_HUB};
use super::mix::{Mix, Planner};
use super::music::MusicState;
use super::register::Register;
use super::testutil::{effect, game_frame, planner, stage_world};
use crate::view::frame::Scenery;

/// Ein Gegner der Welle an der Stelle `x`.
fn foe(x: f64) -> Enemy {
    Enemy {
        x,
        hp: 10.0,
        ..Enemy::default()
    }
}

/// Pegel des Stücks `slot` im Mix, -1 = nicht dabei.
fn piece(m: &Mix, slot: &str) -> f64 {
    m.music.iter().find(|v| v.slot == slot).map_or(-1.0, |v| v.gain)
}

// AC-02: Die Warnung setzt mit der Welle ein, noch bevor ein Gegner da ist, in voller Lautstärke und ohne zweite Glocke;
// der Kampf folgt nach 16,4 s, die Entwarnung im Takt des letzten Todes, danach kehrt die Nacht zurück.
#[test]
fn attack_warns_first_and_clears_with_last_enemy() {
    let mut p = planner();
    let times = p.reg.times;
    let mut w = stage_world("night", &[0.0]);
    let run = |p: &mut Planner, w: &World, n: i64| {
        for _ in 0..n {
            p.plan(&game_frame(w, 1, &[]));
        }
    };
    run(&mut p, &w, 200);
    w.spawn_queue = vec![QueuedSpawn::default()];
    let m = p.plan(&game_frame(&w, 1, &[json!({"type": "wave"})]));
    assert_eq!(piece(m, "music:warnung"), 1.0, "sofort voll: {:?}", m.music);
    assert!(m.music[0].once, "die Warnung klingt einmal");
    assert_eq!(effect(m, "sfx:warn").1, 0, "Horn und Glocke zugleich");
    let bell = m.bell.as_ref().expect("Glocke als Ersatz bereit");
    assert_eq!((bell.slot.as_ref(), bell.gain), ("sfx:warn", NIGHT_GAIN_VAL));
    // Die Gegner kommen aus dem Portal, noch weit weg.
    w.spawn_queue.clear();
    w.enemies = vec![foe(120.0), foe(130.0)];
    run(&mut p, &w, ticks(times.battle_after) - 1);
    assert_eq!(piece(&p.mix, "music:kampf"), -1.0, "Kampf zu früh");
    run(&mut p, &w, 2);
    let g = piece(&p.mix, "music:kampf");
    assert!((0.0..0.1).contains(&g), "Kampf schleicht sich ein: {g}");
    assert_eq!(piece(&p.mix, "music:warnung"), 1.0, "die Warnung klingt darüber aus");
    run(&mut p, &w, ticks(times.warning_length - times.battle_after));
    assert_eq!(p.mix.music[0].gain, 1.0, "Kampf eingeblendet");
    assert_eq!(piece(&p.mix, "music:warnung"), -1.0, "Warnung zu Ende");
    // Einer fällt: der Kampf geht weiter. Der letzte fällt: Entwarnung.
    w.enemies.pop();
    run(&mut p, &w, 30);
    assert_eq!(p.score.state, MusicState::Battle);
    w.enemies[0].hp = 0.0;
    run(&mut p, &w, 1);
    assert!(p.score.state == MusicState::Clear && p.mix.music[0].slot == "music:entwarnung");
    run(&mut p, &w, ticks(0.3));
    assert_eq!(piece(&p.mix, "music:entwarnung"), 1.0);
    run(&mut p, &w, ticks(times.back_after));
    assert_eq!(p.score.state, MusicState::Night, "zurück zur Tageszeit");
    run(&mut p, &w, ticks(2.0));
    assert_eq!((p.mix.music[0].slot, p.mix.music[0].gain), ("music:nacht", 1.0));
}

// AC-02: Eine zweite Welle im selben Angriff bekommt kein neues Horn, also läutet die Glocke; der Ersatz gilt nur einen Takt.
#[test]
fn second_wave_rings_the_bell() {
    let mut p = planner();
    let mut w = stage_world("night", &[0.0]);
    w.spawn_queue = vec![QueuedSpawn::default()];
    let f = game_frame(&w, 1, &[json!({"type": "wave"})]);
    assert!(p.plan(&f).bell.is_some());
    let m = p.plan(&f);
    assert_eq!(effect(m, "sfx:warn"), (NIGHT_GAIN_VAL, 1));
    assert_eq!(m.bell, None);
}

// Lücke im Register = Stille: Ohne Slots klingt keine Musik, und ein Angriff läutet die Glocke.
#[test]
fn empty_register_is_silent() {
    let mut p = Planner::new(Arc::new(Register::default()));
    let mut w = stage_world("night", &[0.0]);
    w.spawn_queue = vec![QueuedSpawn::default()];
    let m = p.plan(&game_frame(&w, 1, &[json!({"type": "wave"})]));
    assert_eq!(m.music[0].slot, "", "{:?}", m.music);
    assert_eq!(effect(m, "sfx:warn").1, 1);
}

// Hinter dem Hauptmenü klingen Menüstück und Landschaft, aber kein Ereignis und kein Hufschlag.
#[test]
fn menu_scenery_has_menu_music_and_landscape_only() {
    let mut p = planner();
    let mut w = stage_world("day", &[0.0]);
    w.players[0].vx = 5.0;
    let mut f = game_frame(&w, 1, &[json!({"type": "hit", "x": 0.0}), json!({"type": "dusk"})]);
    f.scenery = Scenery::Menu;
    for _ in 0..60 {
        p.plan(&f);
    }
    assert!(p.mix.effects.is_empty(), "{:?}", p.mix.effects);
    assert_eq!((p.mix.music[0].slot, p.mix.music[0].gain), ("music:lobby", 1.0));
    let slots: Vec<&str> = p.mix.loops.iter().map(|l| l.slot).collect();
    assert!(
        slots.contains(&"ambient:fluss") && slots.contains(&"ambient:feuer"),
        "{slots:?}"
    );
    assert!(!slots.iter().any(|s| s.contains("huf")), "{slots:?}");
}

// Der Startfilm klingt wie ein Spieltag; das Horn setzt auch zu Gegnern im Bild ein, und nach der Entwarnung läuft das
// Menüstück an, das ohne neuen Einsatz ins Menü führt. Ein Schnitt auf eine größere Burg ist kein Ausbau.
#[test]
fn film_ends_in_menu_music() {
    let mut p = planner();
    let mut w = stage_world("night", &[0.0]);
    let film = |w: &World| {
        let mut f = game_frame(w, 1, &[]);
        f.scenery = Scenery::Film;
        f
    };
    w.enemies = vec![foe(2.0)];
    p.plan(&film(&w));
    assert_eq!(p.score.state, MusicState::Warning);
    (w.enemies, w.hub_level, w.time) = (Vec::new(), 4, 500.0);
    w.cycle.phase = "dawn".into();
    assert_eq!(effect(p.plan(&film(&w)), SLOT_HUB).1, 0, "Schnitt klingt nach Ausbau");
    assert_eq!(p.score.state, MusicState::Clear);
    for _ in 0..ticks(p.reg.times.back_after + 0.5) {
        p.plan(&film(&w));
    }
    let id = p.mix.music[0].id;
    assert_eq!(p.mix.music[0].slot, "music:lobby");
    let mut f = film(&w);
    f.scenery = Scenery::Menu;
    p.plan(&f);
    assert_eq!(p.mix.music[0].id, id, "das Menüstück läuft weiter");
}
