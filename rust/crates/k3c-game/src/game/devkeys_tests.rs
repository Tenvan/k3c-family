//! Port von `native/k3c-game/game/devkeys_test.go`. `TestParseArgsDevFlags` steht in `scene_tests`/`flags_tests`.

use k3c_platform::{InputState, Key, PadButton};

use super::*;
use crate::game::Args;
use crate::game::play_testutil::play_game_with;
use crate::game::testutil::{FakeSim, Probe};
use crate::view::settings::default_settings;

/// Setzt die Eingabe des Takts so, dass genau die Tasten in `down` frisch gedrückt sind (Go: `keysDown`).
pub(super) fn keys_down(g: &mut Game, down: &[Key]) {
    let mut raw = InputState::new();
    for k in down {
        raw.keys.press(*k);
    }
    g.raw_input = raw;
}

/// Ein Spiel im Spielmodus mit Standard-Einstellungen im Frame (Go: `devGame`); `dev` hängt die Entwickler-Rolle ein.
pub(super) fn dev_game(dev: bool) -> (Game, Probe) {
    let (sim, probe) = FakeSim::new(2);
    let sim = if dev { sim.with_dev() } else { sim };
    let (mut g, probe) = play_game_with(sim, probe, Vec::new());
    g.frame.settings = default_settings();
    (g, probe)
}

// AC-05 (B-816): F2 schaltet die Leistungsanzeige in den Einstellungen um und kehrt beim zweiten Druck zurück; der Rest der
// Einstellungen bleibt. F3 ist frei.
#[test]
fn dev_key_stats_toggles() {
    let (mut g, probe) = dev_game(false);
    keys_down(&mut g, &[Key::F3]);
    g.dev_keys();
    assert!(probe.set.borrow().is_empty(), "F3 ist frei: {:?}", probe.set.borrow());
    keys_down(&mut g, &[Key::F2]);
    for on in [true, false] {
        g.dev_keys();
        let set = probe.set.borrow_mut().pop().expect("gespeichert");
        assert_eq!(
            set,
            Settings {
                stats: on,
                ..default_settings()
            }
        );
        g.frame.settings = set;
    }
}

// Ohne Taste, im Aufnahme-Modus und vor dem ersten Frame wird nichts gespeichert.
#[test]
fn dev_key_ignored() {
    let (mut g, probe) = dev_game(false);
    keys_down(&mut g, &[Key::A]);
    g.dev_keys();
    keys_down(&mut g, &[Key::F2]);
    g.args.shots = "x".to_string();
    g.dev_keys();
    g.args.shots.clear();
    g.frame.settings = Settings::default();
    g.dev_keys();
    assert!(probe.set.borrow().is_empty(), "gespeichert: {:?}", probe.set.borrow());
    g.frame.settings = default_settings();
    g.dev_keys();
    let set = probe.set.borrow().clone();
    assert!(set.len() == 1 && set[0].stats, "F2: {set:?}");
}

#[test]
fn apply_dev_args() {
    let (mut g, probe) = dev_game(false);
    g.apply_dev_args();
    assert!(probe.set.borrow().is_empty(), "ohne Schalter gespeichert");
    g.args = Args {
        stats: true,
        ..g.args.clone()
    };
    g.apply_dev_args();
    let set = probe.set.borrow().clone();
    assert!(set.len() == 1 && set[0].stats, "--stats: {set:?}");
}

// B-1474: Klick auf den linken Stick wünscht im Spiel ein Bild.
#[test]
fn left_stick_marks_the_spot() {
    let (mut g, _) = dev_game(false);
    let mut raw = InputState::new();
    raw.pad_mut(0).set_button(PadButton::LS, true);
    g.raw_input = raw;
    g.dev_keys();
    assert!(g.shot_next);
}
