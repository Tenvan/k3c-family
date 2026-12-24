//! Tests des vorgemerkten Speicherns nach einem Stufenwechsel (B-1369): Pause und Neu-Laden ziehen es vor. Das Fenster und
//! der Panic beim Zeichnen stehen in `game/launch_tests.rs`.

use super::config::Config;
use super::saves::durable_saves;
use super::savethread::JobTime;
use super::session::Session;
use super::testutil::{TWO_DEVICES, TempDir, fixed_now, saved_depth, switch_stage, test_session};
use crate::view::devkeys::DevSession as _;
use crate::view::session::{NewGame, Session as _};

/// Ein laufendes Spiel „wechsel“ mit `keep`, dessen Spieler 1 gerade die Stufe gewechselt hat.
fn switched_game(dir: &TempDir, keep: bool) -> Session {
    let mut s = Session::open(Config {
        dir: dir.dir(),
        now: Some(Box::new(fixed_now)),
        background: true,
        keep_pending: keep,
        ..Config::default()
    });
    s.new_game(NewGame {
        name: "wechsel".into(),
        devices: TWO_DEVICES.to_vec(),
        ..NewGame::default()
    })
    .expect("neues Spiel");
    switch_stage(&mut s);
    s
}

// Pause kurz nach einem Stufenwechsel sichert ihn sofort: Die Frist zählt nur Takte und stünde sonst beliebig lange. Ohne
// `keep_pending` (Messung) schreibt die Pause nichts.
#[test]
fn pause_sichert_den_stufenwechsel() {
    for (keep, want) in [(true, Some(1)), (false, None)] {
        let dir = TempDir::new();
        let mut s = switched_game(&dir, keep);
        s.pause(true);
        s.settle();
        assert_eq!(saved_depth(dir.path(), "wechsel"), want, "keep_pending {keep}");
    }
}

// Neu-Laden kurz nach einem Stufenwechsel lädt den Wechsel, auch wenn das Spiel noch nie gespeichert hat.
#[test]
fn neu_laden_behaelt_den_stufenwechsel() {
    let dir = TempDir::new();
    let mut s = switched_game(&dir, true);
    s.reload().expect("neu laden");
    assert_eq!(s.with_room(|r, _| r.isl.stage_of(0)), Some(Some(1)));
}

// Nur der Thread wartet auf die Platte (`sync_all`), der Store im Takt nicht.
#[test]
fn nur_der_thread_wartet_auf_die_platte() {
    let dir = TempDir::new();
    let s = test_session(&dir);
    let saves = durable_saves(s.dir.clone(), JobTime::default());
    assert!(saves.fs.sync.is_some() && s.saves.fs.sync.is_none());
}
