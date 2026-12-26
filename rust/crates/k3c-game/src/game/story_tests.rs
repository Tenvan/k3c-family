//! Port von `native/k3c-game/game/story_test.go`: Geschichtszeile (B-974) bei Schiffsfahrt, Ladeanzeige und Spielende.

use std::cell::{Cell as Counter, RefCell};
use std::rc::Rc;

use k3c_platform::{Frame as Batch, InputState};

use super::play_testutil::play_game;
use super::testutil::keys1;
use super::voyage_testutil::{VoyDrawer, harbor, switched, voy_game_painted, voy_game_with};
use super::*;
use crate::art::packs_testutil::grafik;
use crate::game::levels::levels_tests::stages;
use crate::hud::testutil::hud;
use crate::local::testutil::{TWO_DEVICES, TempDir, switch_stage, test_session, with_repo_worlds};
use crate::view::frame::{END_DELAY, Frame, Outcome, Seat};
use crate::view::input::Input;
use crate::view::layer::Listener;
use crate::view::session::{NewGame, Session as _};
use crate::view::story::{Campaign, END_HOLD_MAX, EndHolder};

/// Merkt je Update, was ein Listener für die Geschichtszeile sieht (B-974).
#[derive(Default)]
struct Seen {
    clocks: Vec<f64>,
    loading: Vec<bool>,
    switches: i64,
}

struct StoryListener(Rc<RefCell<Seen>>);

impl Listener for StoryListener {
    fn listen(&mut self, f: &Frame) {
        let mut s = self.0.borrow_mut();
        s.clocks.push(f.clock);
        s.loading.push(f.loading);
        s.switches += f.events.iter().filter(|e| e.type_() == "islandSwitch").count() as i64;
    }
}

fn advance(g: &mut Game, n: usize) {
    let r = InputState::new();
    for _ in 0..n {
        g.advance(&r);
    }
}

/// B-974 (Ankunft nach der Fahrt): Listener sehen den Inselwechsel genau einmal; während der Schiffsfahrt steht die Uhr
/// des Frames, die Einblendung der Ankunft beginnt also erst danach.
#[test]
fn story_waits_for_voyage() {
    let seen = Rc::new(RefCell::new(Seen::default()));
    let s2 = Rc::clone(&seen);
    let d = VoyDrawer::new(true);
    let (mut g, _, _) = voy_game_with(Some(&d), vec![harbor("b"), switched("b")], move |p| {
        p.listeners = vec![Box::new(StoryListener(s2))];
    });
    advance(&mut g, 2);
    assert!(g.voy.on, "keine Fahrt");
    let at = g.frame.clock;
    while g.voy.on {
        advance(&mut g, 1);
        assert!(
            !g.voy.on || g.frame.clock == at,
            "Uhr läuft während der Fahrt: {} statt {at}",
            g.frame.clock
        );
    }
    advance(&mut g, 1);
    let n = seen.borrow().switches;
    assert!(
        n == 1 && g.frame.clock > at,
        "Inselwechsel {n} Mal gemeldet, Uhr nach der Fahrt {} (davor {at})",
        g.frame.clock
    );
}

/// B-974: `Frame::loading` meldet den Listenern die Ladeanzeige (Einblendungen warten so lange).
#[test]
fn frame_loading_for_listeners() {
    let seen = Rc::new(RefCell::new(Seen::default()));
    let s2 = Rc::clone(&seen);
    let frame = Frame {
        seats: vec![Seat {
            player: 0,
            device: keys1(),
            ..Seat::default()
        }],
        stages: stages(&["mine"]),
        campaign: Campaign {
            run: 1,
            ..Campaign::default()
        },
        ..Frame::default()
    };
    let c = &mut Batch::new();
    let (mut g, _, _) = voy_game_painted(None, vec![frame], (grafik("story-laden"), c), move |p| {
        p.listeners = vec![Box::new(StoryListener(s2))];
    });
    for _ in 0..100_000 {
        advance(&mut g, 1);
        let said = seen.borrow().loading.last().copied();
        assert_eq!(said, Some(g.loading()), "Frame::loading je Takt");
        if !g.loading() {
            break;
        }
        g.run_pending_load(c);
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    let l = &seen.borrow().loading;
    assert!(
        l.len() > 1 && l[0] && !g.loading(),
        "erst Ladeanzeige, dann Spiel: {l:?}"
    );
}

/// Ein Listener, der am Spielende noch etwas zeigt (`EndHolder`), bis `left` Abfragen verbraucht sind.
struct Holder(Counter<i64>);

impl EndHolder for Holder {
    fn end_holding(&self) -> bool {
        self.0.set(self.0.get() - 1);
        self.0.get() >= 0
    }
}

/// B-974 (Review): Zeigt das HUD am Spielende noch Zeilen der Geschichte, wartet das Hauptmenü darauf, höchstens
/// `END_HOLD_MAX` Takte über `END_DELAY` hinaus.
#[test]
fn ending_waits_for_story() {
    for (hold, want) in [(40, END_DELAY + 40), (1 << 20, END_DELAY + END_HOLD_MAX)] {
        let (mut g, probe) = play_game(Vec::new());
        g.parts.end_holders = vec![Box::new(Holder(Counter::new(hold)))];
        g.frame.outcome = Outcome::Won;
        g.frame.stages = stages(&["wald"]);
        let mut n = 0;
        while !probe.closed.get() && n < 10 * END_HOLD_MAX {
            g.play(&Input::default());
            n += 1;
        }
        assert!(
            n == want && g.mode == Mode::Menu,
            "Halten {hold}: geschlossen nach {n} Takten (erwartet {want}), Modus {:?}",
            g.mode
        );
    }
}

/// Ohne Zeichner und ohne Fahrt sieht der Listener den Wechsel ebenfalls genau einmal (kein doppeltes Melden durch `sail`).
#[test]
fn switch_reported_once_without_voyage() {
    let seen = Rc::new(RefCell::new(Seen::default()));
    let s2 = Rc::clone(&seen);
    let (mut g, _, _) = voy_game_with(None, vec![harbor("b"), switched("b")], move |p| {
        p.listeners = vec![Box::new(StoryListener(s2))];
    });
    advance(&mut g, 5);
    assert_eq!(seen.borrow().switches, 1);
}

/// B-1102: Neues Spiel zu zweit in der echten Welt Sengoku: Beide Hälften zeigen erst die Startzeilen, danach die Ankunft
/// der ersten Insel, auch wenn die Spieler inzwischen auf verschiedenen Ebenen stehen; das Laden erzählt nichts.
#[test]
fn sengoku_tells_start_and_arrival_to_both_players() {
    let dir = TempDir::new();
    let mut s = with_repo_worlds(test_session(&dir));
    s.new_game(NewGame {
        name: "sengoku".into(),
        world: "sengoku".into(),
        devices: TWO_DEVICES.to_vec(),
        ..NewGame::default()
    })
    .expect("neues Spiel");
    let first = s.step();
    let w = first.campaign.world.clone().expect("Welt im Frame");
    let (start, arrival) = (
        w.story.start.clone().unwrap(),
        w.islands[0].story.arrival.clone().unwrap(),
    );
    let mut h = hud();
    h.listen(&first);
    switch_stage(&mut s);
    let mut seen: [Vec<[String; 2]>; 2] = Default::default();
    for _ in 0..600 {
        let f = s.step();
        assert_ne!(f.seats[0].stage, f.seats[1].stage, "getrennte Ebenen erwartet");
        h.listen(&f);
        for (p, list) in seen.iter_mut().enumerate() {
            let e = &h.seats[p].story.showing;
            let pair = [e.a.clone(), e.b.clone()];
            if !e.a.is_empty() && list.last() != Some(&pair) {
                list.push(pair);
            }
        }
    }
    for (p, list) in seen.iter().enumerate() {
        assert_eq!(
            list.concat(),
            [start.clone(), arrival.clone()].concat(),
            "Spieler {}",
            p + 1
        );
    }
    s.save().expect("speichern");
    s.load("sengoku", &TWO_DEVICES).expect("laden");
    h.listen(&s.step());
    assert!(!h.end_holding(), "Laden ist kein Wendepunkt");
}
