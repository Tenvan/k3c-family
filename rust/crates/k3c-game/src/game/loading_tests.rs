//! Der Ladebildschirm (Port von `native/k3c-game/game/loading_test.go`): Er steht, bevor geladen wird, der Balken läuft nie
//! zurück, Aufnahmen und Messungen zeigen ihn nicht. Entschieden wird im Takt, geladen am Anfang von `draw`.

use k3c_platform::Frame as Batch;

use super::*;
use crate::art::packs::Pack;
use crate::art::packs_testutil::{grafik, need};
use crate::game::Args;
use crate::game::levels::levels_tests::{game_with, painted, stages};
use crate::view::frame::Seat;

/// Eine Schleife im Fenster, in der nur die Höhle liegt, mit einem frischen Spiel in `level`.
fn fresh(name: &str, level: &str, c: &mut Batch) -> Game {
    let mut g = game_with(Some(painted(grafik(name), need("cave"), c)), Args::default());
    begin(&mut g, 1, &[level]);
    g
}

/// Beginnt das Spiel `run`, je Ebene ein Spieler.
fn begin(g: &mut Game, run: u64, levels: &[&str]) {
    g.frame.campaign.run = run;
    g.frame.stages = stages(levels);
    let seat = |i: usize| Seat {
        player: i as i64,
        monarch: i as i64,
        stage: i as i64,
        ..Seat::default()
    };
    g.frame.seats = (0..levels.len()).map(seat).collect();
}

fn ready(g: &Game, level: &str) -> bool {
    let lib = g.parts.art.as_ref().unwrap().borrow();
    lib.packs.as_ref().unwrap().state(level) == Pack::Ready
}

/// Läuft, bis der Ladebildschirm geht, und zeigt `each` jedes Bild mit ihm.
fn until_done(g: &mut Game, c: &mut Batch, mut each: impl FnMut(&mut Game, &mut Batch)) {
    for _ in 0..100_000 {
        g.sync_levels();
        if !g.loading() {
            return;
        }
        g.run_pending_load(c);
        g.draw_loading(c);
        each(g, c);
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    panic!("lädt ewig");
}

/// AC-02 (B-810): Ein frisches Spiel setzt zuerst „lädt“ und lädt nicht; erst das Zeichnen lädt, danach ist „lädt“ vorbei und
/// bleibt es.
#[test]
fn loading_before_load() {
    let c = &mut Batch::new();
    let mut g = fresh("loading-zuerst", "forest", c);
    let before = c.memory();
    g.sync_levels();
    assert!(g.loading() && c.memory() == before, "der Takt lädt nicht");
    let msg = g.load.msg.as_ref().map(|m| m.lines.clone()).unwrap_or_default();
    assert!(msg.contains(&"Stufe: forest".to_string()), "Text der Anzeige: {msg:?}");
    until_done(&mut g, c, |g, _| {
        assert!(g.held(0), "hinter der Anzeige bleibt es dunkel")
    });
    assert!(ready(&g, "forest") && !g.held(0) && c.memory() > before);
    for _ in 0..3 {
        g.sync_levels();
        g.run_pending_load(c);
        assert!(!g.loading(), "ohne Wechsel");
    }
}

/// Das nächste Spiel zeigt die Anzeige erneut und beginnt den Balken neu; liegt seine Ebene schon, erscheint sie gar nicht.
#[test]
fn loading_again_on_next_change() {
    let c = &mut Batch::new();
    let mut g = fresh("loading-erneut", "forest", c);
    until_done(&mut g, c, |_, _| ());
    begin(&mut g, 2, &["mine"]);
    g.sync_levels();
    assert!(g.loading() && g.load.progress == 0.0, "zweites Spiel");
    until_done(&mut g, c, |_, _| ());
    assert!(
        ready(&g, "mine") && !ready(&g, "forest"),
        "nur die Ebene des neuen Spiels"
    );
    begin(&mut g, 3, &["mine"]);
    g.sync_levels();
    assert!(!g.loading() && !g.held(0), "liegt schon");
}

/// Der Balken steigt nur, auch wenn das Paket der ersten Ebene fertig ist und das der zweiten bei 0 beginnt.
#[test]
fn balken_laeuft_nie_zurueck() {
    let c = &mut Batch::new();
    let mut g = fresh("loading-balken", "forest", c);
    let mut last = 0.0;
    let mut check = |g: &mut Game, _: &mut Batch| {
        assert!(
            (last..=1.0).contains(&g.load.progress),
            "{} nach {last}",
            g.load.progress
        );
        last = g.load.progress;
    };
    g.args.stall = true; // die Anzeige bleibt über beide Ebenen stehen
    begin(&mut g, 1, &["forest", "mine"]);
    for _ in 0..100_000 {
        g.sync_levels();
        g.run_pending_load(c);
        g.draw_loading(c);
        check(&mut g, c);
        if ready(&g, "forest") && ready(&g, "mine") {
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    g.draw_loading(c);
    check(&mut g, c);
    assert_eq!(last, 1.0, "am Ende voll");
}

/// Kommen die Plätze erst einen Takt nach den Stufen in den Frame, wartet das frische Spiel trotzdem: Sonst stünde seine
/// Hälfte schwarz ohne Anzeige.
#[test]
fn erster_takt_ohne_plaetze_verliert_das_warten_nicht() {
    let c = &mut Batch::new();
    let mut g = fresh("loading-plaetze", "forest", c);
    let seats = std::mem::take(&mut g.frame.seats);
    g.sync_levels();
    assert!(g.loading(), "ohne Plätze gibt es noch nichts zu zeigen");
    g.frame.seats = seats;
    g.sync_levels();
    assert!(g.loading() && g.held(0));
    until_done(&mut g, c, |_, _| ());
    assert!(ready(&g, "forest"));
}

/// Aufnahme und Messung laden am Anfang in einem Zug, ohne Anzeige und ohne Blende: Im Bild steht nie ein Ladebildschirm.
/// `--stall` hält die Anzeige dauerhaft.
#[test]
fn loading_recording_synchronous() {
    let c = &mut Batch::new();
    for (shots, seconds, stall) in [("x", 0.0, false), ("", 5.0, false), ("x", 0.0, true)] {
        let mut g = fresh("loading-aufnahme", "forest", c);
        // erst nach `new` gesetzt: `Game::new` baut mit `shots` den Aufnahme-Modus (RU30.2)
        g.args.shots = shots.to_string();
        (g.args.measure.seconds, g.args.stall) = (seconds, stall);
        for i in 0..3 {
            g.sync_levels();
            assert_eq!(g.loading(), stall, "{shots:?}, {seconds} s, Takt {i}");
            assert!(!g.held(0), "{shots:?}, {seconds} s, Takt {i}: keine Blende");
            g.run_pending_load(c);
            assert!(ready(&g, "forest"), "in einem Zug");
        }
    }
}

/// Wechselt mitten in der Messung die Ebene oder die Insel, lädt sie neben dem Spiel hinter der Blende, nie hinter dem
/// Ladebildschirm: Er verfälschte die Messwerte.
#[test]
fn messung_zeigt_nie_den_ladebildschirm() {
    let c = &mut Batch::new();
    let mut g = fresh("loading-messung", "forest", c);
    g.args.measure.seconds = 5.0;
    g.sync_levels();
    g.run_pending_load(c);
    for (run, level) in [(1, "mine"), (2, "cave")] {
        begin(&mut g, run, &[level]);
        g.sync_levels();
        assert!(!g.loading() && g.held(0), "{level}: Blende statt Ladebildschirm");
        for _ in 0..100_000 {
            g.run_pending_load(c);
            g.sync_levels();
            assert!(!g.loading());
            if !g.held(0) {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        assert!(ready(&g, level) && !g.held(0), "{level} ist hell");
    }
}

/// Ohne Grafik-Bibliothek (Tests, Platzhalter) gibt es nichts zu laden und keine Anzeige.
#[test]
fn loading_without_art() {
    let mut g = game_with(None, Args::default());
    begin(&mut g, 1, &["forest"]);
    g.sync_levels();
    assert!(!g.loading() && !g.held(0), "lädt ohne Bibliothek");
}
