//! Tests zum Start des Welten-Intros in der Schleife (B-1572): nur bei neuem Spiel, überspringbar, auch zu zweit.

use std::rc::Rc;

use k3c_platform::{InputState, Key, PadButton};
use k3c_sim::state::World;

use crate::art::record::Record;
use crate::game::film::tale::tale_tests::world_def;
use crate::game::film::{CUT, Film, Phase};
use crate::game::testutil::{FakeSim, Log, Probe, parts};
use crate::game::{Args, Game, Mode};
use crate::view::frame::{Frame, Scenery, Seat, Stage};
use crate::view::screen::StepKind;
use crate::view::story::Campaign;

/// Ein laufendes Spiel zu zweit in der Welt `id`; `fresh`: gerade neu begonnen, sonst geladen.
fn game(id: &str, fresh: bool, change: impl Fn(&mut Frame)) -> (Game, Probe) {
    let mut f = Frame {
        stages: vec![Stage {
            world: Some(Rc::new(World::default())),
            ..Stage::default()
        }],
        seats: vec![
            Seat::default(),
            Seat {
                player: 1,
                monarch: 1,
                ..Seat::default()
            },
        ],
        campaign: Campaign {
            run: 1,
            world: Some(Rc::new(world_def(id))),
            fresh,
            ..Campaign::default()
        },
        ..Frame::default()
    };
    change(&mut f);
    let mut later = f.clone();
    later.campaign.fresh = false;
    let (sim, probe) = FakeSim::new(2);
    probe.active.set(true);
    let log: Log = Rc::default();
    let sim = sim.with_script(vec![f, later]);
    let mut g = Game::new(parts(StepKind::Stay, &log, Vec::new()), Box::new(sim), Args::default()).expect("Schleife");
    while g.stack.take_top().is_some() {}
    g.mode = Mode::Play;
    (g, probe)
}

/// AC-01: Ein neues Spiel zeigt das Intro seiner Welt im ganzen Fenster, und das Spiel steht so lange.
#[test]
fn neues_spiel_zeigt_das_intro_seiner_welt() {
    for id in ["standard", "nil", "sengoku", "britannien"] {
        let (mut g, probe) = game(id, true, |_| {});
        g.advance(&InputState::new());
        assert_eq!(g.frame().scenery, Scenery::Film, "{id}");
        assert_eq!(g.frame().stages[0].world.as_deref().expect("Welt").world_id, id);
        assert_eq!(g.frame().cells.len(), 1, "{id}: ein Bild für beide");
        assert!(probe.paused.get() && !g.frame().paused, "{id}");
        let mut ticks = 0;
        while g.tale_rolls() {
            g.advance(&InputState::new());
            ticks += 1;
            assert!(ticks < 60 * 30, "{id} endet nicht");
        }
        assert!(!probe.paused.get(), "{id}: danach läuft das Spiel");
        assert_eq!(probe.pause_tones.get(), 0, "{id}: ohne Pause- und Fortsetzen-Ton");
        for _ in 0..=CUT + 2 {
            g.advance(&InputState::new());
        }
        assert!(g.tale.is_none(), "{id}");
        assert_eq!((g.frame().scenery, g.frame().cells.len()), (Scenery::None, 2));
        assert!(probe.joins.borrow().is_empty());
    }
}

/// AC-02: Ein geladener Spielstand beginnt sofort, ebenso ein Spiel mit abgeschaltetem Film oder ohne lesbare Welt.
#[test]
fn laden_und_abgeschaltet_ohne_intro() {
    for (fresh, readable) in [(false, true), (true, false)] {
        let (mut g, probe) = game("nil", fresh, |f| {
            f.campaign.world.take_if(|_| !readable);
        });
        for _ in 0..3 {
            g.advance(&InputState::new());
            assert_eq!(g.frame().scenery, Scenery::None);
        }
        assert!(g.tale.is_none() && !probe.paused.get());
    }
    let (mut g, _) = game("nil", true, |f| f.settings.film_off = true);
    g.advance(&InputState::new());
    assert!(g.tale.is_none(), "Startfilm aus: gleich das Spiel");
}

/// Jede Taste und jeder Knopf jedes Pads überspringt; Befehle an das Spiel entstehen dabei nicht.
#[test]
fn jeder_spieler_ueberspringt_mit_taste_oder_pad() {
    for pad in [None, Some(0), Some(1)] {
        let (mut g, probe) = game("sengoku", true, |_| {});
        for _ in 0..40 {
            g.advance(&InputState::new());
        }
        let mut raw = InputState::new();
        match pad {
            None => raw.keys.press(Key::Space),
            Some(id) => raw.pad_mut(id).set_button(PadButton::A, true),
        }
        g.advance(&raw);
        assert!(probe.cmds.borrow().is_empty() && probe.joins.borrow().is_empty());
        for _ in 0..=2 * CUT + 3 {
            g.advance(&InputState::new());
        }
        assert!(g.tale.is_none() && !probe.paused.get(), "{pad:?}");
    }
}

/// Wer den Startfilm ganz gesehen hat, bekommt im Königswald nicht gleich den zweiten Film; wer abbricht, schon.
#[test]
fn nie_zwei_filme_zum_koenigswald_hintereinander() {
    for (told, id, plays) in [
        (true, "standard", false),
        (false, "standard", true),
        (true, "nil", true),
    ] {
        let (mut g, _) = game(id, true, |_| {});
        let mut film = Film::open(false).expect("Kulisse");
        film.told = told;
        g.film = Some(film);
        g.advance(&InputState::new());
        assert_eq!(g.tale_rolls(), plays, "{id}, gesehen {told}");
        assert!(!g.film.as_ref().expect("Film").told, "gilt nur einmal");
    }
}

/// Startet jemand den Startfilm neu und bricht ihn ab, gilt er nicht als gesehen.
#[test]
fn abgebrochener_startfilm_gilt_nicht_als_gesehen() {
    let mut film = Film::open(true).expect("Film");
    film.told = true;
    film.replay();
    film.skip();
    while film.phase() != Phase::Backdrop {
        film.step();
    }
    assert!(!film.told);
}

/// Wie dunkel Film und Blende das nächste Bild machen (1 = schwarz).
fn dark(g: &Game) -> f64 {
    let mut c = Record::default();
    g.draw_curtain(&mut c);
    g.draw_cover(&mut c);
    1.0 - f64::from(c.over_white(9.0, 9.0)[0])
}

/// Vom Film zum Spiel blitzt nichts auf: Von Bild zu Bild ändert sich die Blende nur um ihren Schritt, dazwischen ist es schwarz.
#[test]
fn uebergang_zum_spiel_blitzt_nicht() {
    for skipped in [false, true] {
        let (mut g, _) = game("nil", true, |_| {});
        g.advance(&InputState::new());
        let (mut last, mut black, mut ticks) = (dark(&g), false, 0);
        while g.tale.is_some() {
            let mut raw = InputState::new();
            if skipped && ticks == 60 {
                raw.keys.press(Key::Space);
            }
            g.advance(&raw);
            ticks += 1;
            let now = dark(&g);
            assert!(
                (now - last).abs() < 1.01 / CUT as f64,
                "übersprungen {skipped}, Bild {ticks}: {last:.2} → {now:.2}"
            );
            black |= ticks > 60 && now > 0.999;
            last = now;
            assert!(ticks < 60 * 30, "endet nicht");
        }
        assert!(
            black && last < 0.001,
            "übersprungen {skipped}: schwarz {black}, am Ende {last:.2}"
        );
    }
}

/// Der Startfilm zählt nur für das neue Spiel gleich danach: Wer erst einen Stand lädt und spielt, bekommt später das Intro.
#[test]
fn geladenes_spiel_loescht_den_gesehenen_startfilm() {
    let (mut g, _) = game("standard", false, |_| {});
    let mut film = Film::open(false).expect("Kulisse");
    film.told = true;
    g.film = Some(film);
    g.advance(&InputState::new());
    assert!(!g.film.as_ref().expect("Film").told);
}
