//! Port von `native/k3c-game/audio/mix_test.go`.

use serde_json::json;

use super::*;
use crate::audio::deck::ticks;
use crate::audio::ears::span_per_seat;
use crate::audio::events::{EDGE_GAIN, NIGHT_GAIN_VAL, SLOT_UI_CONFIRM, SLOT_UI_DENIED, SLOT_UI_PAUSE, SLOT_UI_SELECT};
use crate::audio::testutil::{effect, game_frame, menu_frame, planner, stage_world};
use crate::view::cell::{Camera, Cell};
use crate::view::frame::{Cue, CueKind};

// Beispiel B-801: Monarch zahlt eine Münze → Münz-Klang, voll im Bild, nachts leiser.
#[test]
fn plan_coin_give() {
    let mut p = planner();
    let m = p.plan(&game_frame(
        &stage_world("day", &[10.0]),
        1,
        &[json!({"type": "coinGive", "x": 10.0})],
    ));
    assert_eq!(effect(m, "sfx:coinGive"), (1.0, 1), "Tag");
    let m = p.plan(&game_frame(
        &stage_world("night", &[10.0]),
        1,
        &[json!({"type": "coinGive", "x": 10.0})],
    ));
    assert_eq!(effect(m, "sfx:coinGive").0, NIGHT_GAIN_VAL, "Nacht");
}

// Drosselung: viele gleiche Klänge in einem Takt klingen einmal, mit dem lautesten Pegel; ungleiche bleiben getrennt.
#[test]
fn plan_throttles_same_slot_per_tick() {
    let mut p = planner();
    let far = 10.0 + span_per_seat(); // außerhalb des Bilds: gedämpft
    let w = stage_world("day", &[10.0]);
    let m = p.plan(&game_frame(
        &w,
        1,
        &[
            json!({"type": "kill", "x": far}),
            json!({"type": "kill", "x": 10.0}),
            json!({"type": "kill", "x": far}),
            json!({"type": "arrow", "x": far}),
            json!({"type": "unbekannt", "x": 10.0}),
        ],
    ));
    assert_eq!(effect(m, "sfx:kill"), (1.0, 1));
    let (g, n) = effect(m, "sfx:arrow");
    assert!(n == 1 && g > 0.0 && g < EDGE_GAIN, "Pfeil gedämpft: {g} ×{n}");
    assert_eq!(m.effects.len(), 2, "Aufträge {:?}", m.effects);
    let m = p.plan(&game_frame(&w, 1, &[]));
    assert!(m.effects.is_empty(), "nächster Takt ohne Ereignis: still");
}

// Zwei Spieler: Klänge beider Ausschnitte, nichts doppelt; das nähere Ohr bestimmt den Pegel.
#[test]
fn plan_two_players() {
    let mut p = planner();
    let w = stage_world("day", &[0.0, 500.0]);
    let evs = [
        json!({"type": "coinPickup", "x": 500.0}),
        json!({"type": "arrow", "x": 0.0}),
    ];
    let m = p.plan(&game_frame(&w, 2, &evs));
    for slot in ["sfx:coin", "sfx:arrow"] {
        assert_eq!(effect(m, slot), (1.0, 1), "{slot}");
    }
    let mut solo = planner();
    let m = solo.plan(&game_frame(&w, 1, &evs[..1]));
    assert_eq!(effect(m, "sfx:coin").0, 0.0, "allein weit weg");
}

// Warnung: global (ungedämpft) und senkt die Musik; skillCast nach Linie.
#[test]
fn plan_warn_and_skill() {
    let mut p = planner();
    let w = stage_world("day", &[0.0]);
    for _ in 0..ticks(1.5) {
        p.plan(&game_frame(&w, 1, &[]));
    }
    assert_eq!(p.mix.music[0].gain, 1.0, "Tagesmusik");
    p.plan(&game_frame(
        &w,
        1,
        &[
            json!({"type": "dusk"}),
            json!({"type": "skillCast", "skill": "fireball", "x": 0.0}),
        ],
    ));
    let duck = p.reg.mix.duck;
    for _ in 0..(duck.attack * TPS as f64).ceil() as i64 {
        p.plan(&game_frame(&w, 1, &[]));
    }
    assert!(
        (p.mix.music[0].gain - duck.level).abs() < 1e-9,
        "Ducking: {}",
        p.mix.music[0].gain
    );
    let m = p.plan(&game_frame(
        &w,
        1,
        &[
            json!({"type": "wave", "x": 900.0}),
            json!({"type": "skillCast", "skill": "heal", "x": 0.0}),
        ],
    ));
    assert_eq!(effect(m, "sfx:warn"), (1.0, 1), "Warnung");
    assert_eq!(effect(m, "sfx:skill:heal").1, 1, "Klang der Heilung fehlt");
}

#[test]
fn plan_hub_and_menu_cues() {
    let mut p = planner();
    let mut w = stage_world("day", &[0.0]);
    w.hub_level = 1;
    assert_eq!(
        effect(p.plan(&game_frame(&w, 1, &[])), SLOT_HUB).1,
        0,
        "erstes Sehen klingt nicht"
    );
    w.hub_level = 2;
    assert_eq!(effect(p.plan(&game_frame(&w, 1, &[])), SLOT_HUB).1, 1, "Ausbau klingt");
    let cue = |kind| Cue {
        kind,
        player: -1,
        ..Cue::default()
    };
    let mut f = menu_frame();
    f.cues = vec![cue(CueKind::Move), cue(CueKind::Confirm), cue(CueKind::Pause)];
    let m = p.plan(&f);
    let slots: Vec<&str> = m.effects.iter().map(|r| r.slot.as_ref()).collect();
    assert_eq!(slots, [SLOT_UI_SELECT, SLOT_UI_CONFIRM, SLOT_UI_PAUSE], "Menü-Klänge");
}

// Zwei Bildhälften: Das Menü eines Spielers klingt einmal und voll, auch wenn beide im selben Takt blättern oder zwei
// Stellen dieselbe Aktion melden.
#[test]
fn a_menu_sounds_once_for_both_halves() {
    let w = stage_world("night", &[0.0, 500.0]);
    let cue = |player| Cue {
        kind: CueKind::Move,
        player,
        ..Cue::default()
    };
    for players in [vec![0], vec![1], vec![0, 1], vec![-1, -1]] {
        let mut f = game_frame(&w, 2, &[]);
        f.cues = players.iter().map(|p| cue(*p)).collect();
        assert_eq!(
            effect(planner().plan(&f), SLOT_UI_SELECT),
            (1.0, 1),
            "Spieler {players:?}"
        );
    }
}

// „Schiff voll“ ist eine Antwort auf die eigene Taste: nachts so laut wie am Tag, in der Ferne still, für zwei einmal.
#[test]
fn a_full_ship_is_heard_at_night() {
    let full = |player: i64| json!({"type": "cargoFull", "player": player, "bay": "crates", "reason": "full"});
    let far = 4.0 * span_per_seat();
    for phase in ["day", "night"] {
        let w = stage_world(phase, &[0.0, 1.0]);
        let m = game_frame(&w, 2, &[full(0), full(1)]);
        assert_eq!(effect(planner().plan(&m), SLOT_UI_DENIED), (1.0, 1), "{phase}");
        let w = stage_world(phase, &[0.0, far]);
        let m = game_frame(&w, 1, &[full(1)]);
        assert_eq!(effect(planner().plan(&m), SLOT_UI_DENIED).1, 0, "{phase}: fern");
    }
}

// AC-01: Jede Tageszeit hat ihr Stück; beim Wechsel klingt das alte 4,5 s aus, das neue setzt 1 s vor dessen Ende ein.
// Menü ohne Spiel = Menüstück; Burg fällt = Niederlage, bis das Menü wieder läuft.
#[test]
fn plan_music_follows_time_of_day() {
    let mut p = planner();
    let menu = menu_frame();
    p.plan(&menu);
    assert!(
        p.score.state == MusicState::Lobby && p.mix.music[0].slot == "music:lobby",
        "Menü: {:?}",
        p.mix.music
    );
    let mut before = "music:lobby";
    for (phase, slot) in [
        ("dawn", "music:morgen"),
        ("day", "music:tag"),
        ("dusk", "music:abend"),
        ("night", "music:nacht"),
    ] {
        let f = game_frame(&stage_world(phase, &[0.0]), 1, &[]);
        let m = p.plan(&f);
        assert_eq!((m.music[0].slot, m.music[1].slot), (slot, before), "{phase}: Wechsel");
        assert_eq!(m.music[0].gain, 0.0, "{phase}: erst Abschied, dann Einsatz");
        for _ in 0..ticks(5.0) {
            p.plan(&f);
        }
        let m = &p.mix;
        assert!(
            m.music[0].gain == 1.0 && m.music[1].slot.is_empty(),
            "{phase}: {:?}",
            m.music
        );
        before = slot;
    }
    let w = stage_world("night", &[0.0]);
    p.plan(&game_frame(&w, 1, &[json!({"type": "castleFallen"})]));
    p.plan(&game_frame(&w, 1, &[]));
    assert_eq!(p.score.state, MusicState::Defeat, "Niederlage bleibt");
    p.plan(&menu);
    assert_eq!(p.score.state, MusicState::Lobby, "zurück im Menü");
}

// RU62.7: Wetter-Ambient startet mit `active` und endet am Morgen; Vorboten und Tiefe sind still; je Art ein Slot.
#[test]
fn plan_weather_ambient_starts_active_and_ends_at_dawn() {
    use super::super::events::{SLOT_FLOOD, SLOT_STORM};
    use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase, WeatherState};
    let gain = planner().reg.landscape.expect("Abschnitt landschaft").weather;
    let level = |k, ph, depth: i64| {
        let mut p = planner();
        let mut w = stage_world("night", &[0.0]);
        w.weather = Some(WeatherState { kind: k, phase: ph });
        w.biome.depth = depth;
        for _ in 0..ticks(10.0) {
            p.plan(&game_frame(&w, 1, &[]));
        }
        (p, w)
    };
    let of = |p: &Planner, slot: &str| p.mix.loops.iter().find(|l| l.slot == slot).map_or(0.0, |l| l.gain);
    let (p, _) = level(WeatherKind::Taifun, WeatherPhase::Forecast, 0);
    assert_eq!(of(&p, SLOT_STORM), 0.0, "Vorboten: still");
    let (p, _) = level(WeatherKind::Flut, WeatherPhase::Active, 0);
    assert!((of(&p, SLOT_FLOOD) - gain).abs() < 0.01 && of(&p, SLOT_STORM) == 0.0);
    let (p, _) = level(WeatherKind::Flut, WeatherPhase::Active, 2);
    assert_eq!(of(&p, SLOT_FLOOD), 0.0, "unter Tage: still");
    let (mut p, mut w) = level(WeatherKind::Taifun, WeatherPhase::Active, 0);
    assert!((of(&p, SLOT_STORM) - gain).abs() < 0.01, "Taifun: Sturm");
    w.weather = None; // Morgen: der Sim meldet kein Wetter mehr
    p.plan(&game_frame(&w, 1, &[]));
    assert!(of(&p, SLOT_STORM) > 0.7, "klingt weich aus, kein Schnitt");
    for _ in 0..ticks(12.0) {
        p.plan(&game_frame(&w, 1, &[]));
    }
    assert_eq!(of(&p, SLOT_STORM), 0.0, "Morgen: Ambient endet");
}

// Der Listen-Pfad legt ab dem zweiten Aufruf keine Puffer neu an (Go: AllocsPerRun; hier: Kapazitäten bleiben).
#[test]
fn plan_no_new_buffers_per_frame() {
    let mut p = planner();
    let mut w = stage_world("day", &[0.0, 4.0]);
    w.players[1].vx = 2.0;
    let f = game_frame(&w, 2, &[json!({"type": "hit", "x": 0.0})]);
    p.plan(&f);
    p.plan(&f);
    let caps = |p: &Planner| {
        [
            p.mix.effects.capacity(),
            p.mix.loops.capacity(),
            p.hubs.capacity(),
            p.next.capacity(),
            p.ears.capacity(),
        ]
    };
    let before = caps(&p);
    assert!(before[1] > 0 && before[4] > 0, "Schleife und Ohren benutzt: {before:?}");
    for _ in 0..100 {
        p.plan(&f);
    }
    assert_eq!(caps(&p), before);
}

// Mit Zellen im Frame gilt der sichtbare Bereich der Kamera, nicht die feste Breite um den Monarchen.
#[test]
fn ears_follow_cell_camera() {
    let mut p = planner();
    let cell = |x: f64| Cell {
        player: 0,
        camera: Camera {
            x,
            scale: 10.0,
            half: 200.0,
            ..Camera::default()
        },
        ..Cell::default()
    };
    let kill = json!({"type": "kill", "x": 100.0});
    let mut f = game_frame(&stage_world("day", &[10.0]), 1, std::slice::from_ref(&kill));
    f.cells = vec![cell(100.0)];
    assert_eq!(effect(p.plan(&f), "sfx:kill").0, 1.0, "im Bild der Kamera");
    let mut f = game_frame(&stage_world("day", &[100.0]), 1, &[kill]);
    f.cells = vec![cell(10.0)];
    let g = effect(p.plan(&f), "sfx:kill").0;
    assert!(g < EDGE_GAIN, "außerhalb der Kamera, am Monarchen: {g}");
}

// RU62.13 (B-1002): Solange die Welt ein Fest trägt, spielt die Festmusik der Welt (Sengoku, Nil), sonst der Rückfall;
// nach der Abfahrt kehrt die Tagesmusik zurück. Die Slots stehen in data/sounds.json.
#[test]
fn plan_music_plays_festival_slot_per_world() {
    use k3c_sim::state::festival_view::FestivalState;
    for (effect, slot) in [
        ("lanterns", "music:fest:sengoku"),
        ("torches", "music:fest:nil"),
        ("unbekannt", "music:fest"),
    ] {
        let mut p = planner();
        let mut w = stage_world("day", &[0.0]);
        p.plan(&game_frame(&w, 1, &[]));
        w.festival = Some(FestivalState {
            effect: effect.to_string(),
        });
        let m = p.plan(&game_frame(&w, 1, &[])).music[0].slot;
        assert_eq!(p.score.state, MusicState::Festival, "{effect}");
        assert_eq!(m, slot, "{effect}");
        w.festival = None;
        p.plan(&game_frame(&w, 1, &[]));
        assert_eq!(p.score.state, MusicState::Day, "Abfahrt beendet das Fest ({effect})");
    }
}
