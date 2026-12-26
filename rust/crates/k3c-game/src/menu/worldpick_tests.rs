//! Tests aus `native/k3c-game/menu/worldpick_test.go` (B-938, B-937). `TestWorldPickTwoPlayersAndNoAllocs` prüft in Go
//! zusätzlich mit `testing.AllocsPerRun`, dass Blättern nichts allokiert; das gibt es in Rust nicht (die Obergrenze je Bild
//! hält `tests/alloc_je_bild.rs`), der Test hier prüft nur den Zwei-Spieler-Teil. Welche Karte eine Welt
//! zeigt, prüft `scenic_cards_tests.rs`.

use super::lobby::LOBBY_START;
use super::main_screen::{MAIN_NEW, new_main};
use super::testutil::{FakeSession, PAD1, PAD2, has_cue, new_menus, press, step_through};
use super::worldpick::new_world_pick;
use crate::view::frame::CueKind;
use crate::view::input::{Action, Input};
use crate::view::screen::{Screen, StepKind};
use crate::view::session::WorldInfo;

fn three_worlds() -> Vec<WorldInfo> {
    [("standard", "Standard"), ("sengoku", "Sengoku"), ("ohne", "Ohne")]
        .into_iter()
        .map(|(id, name)| WorldInfo {
            id: id.to_string(),
            name: name.to_string(),
            ..Default::default()
        })
        .collect()
}

fn session_with_worlds() -> FakeSession {
    FakeSession {
        worlds: Some(three_worlds()),
        ..Default::default()
    }
}

/// B-938 AC-01: „Neues Spiel“ öffnet zuerst die Weltauswahl; B geht zurück, A öffnet die Lobby mit der Welt.
#[test]
fn world_pick_is_first_step_of_new_game() {
    let mut s = session_with_worlds();
    let m = new_menus();
    let mut main = new_main(&m);
    main.update(&Input::default(), &mut s);
    main.sel = MAIN_NEW;
    let st = main.update(&press(PAD1, &[Action::Confirm]), &mut s);
    assert!(st.kind == StepKind::Push && st.next.is_some(), "Schritt {:?}", st.kind);

    let mut pick = new_world_pick(&m, PAD1);
    let st = pick.update(&press(PAD1, &[Action::Back]), &mut s);
    assert!(
        st.kind == StepKind::Pop && has_cue(&st, CueKind::Back),
        "B: {:?}",
        st.kind
    );
    step_through(&mut pick, &mut s, &[press(PAD1, &[Action::Right])]);
    // Rust kennt kein Downcast auf `Box<dyn Screen>`: Der Schritt wird geprüft, die Lobby kommt aus `lobby_of`.
    let st = pick.update(&press(PAD2, &[Action::Confirm]), &mut s);
    assert!(st.kind == StepKind::Push && st.next.is_some(), "A: {:?}", st.kind);
    let mut lb = pick.lobby_of(PAD2);
    assert!(
        lb.world == "sengoku" && lb.devs[0] == PAD2,
        "Lobby: Welt {:?}",
        lb.world
    );
    lb.row = LOBBY_START;
    let st = lb.update(&press(PAD2, &[Action::Confirm]), &mut s);
    assert!(
        st.kind == StepKind::Play && s.news[0].world == "sengoku",
        "Start: {:?}, Spiele {:?}",
        st.kind,
        s.news
    );
}

/// Links/Rechts blättert im Kreis; die Liste ist nie leer.
#[test]
fn world_pick_browses() {
    let mut s = session_with_worlds();
    let mut sc = new_world_pick(&new_menus(), PAD1);
    step_through(&mut sc, &mut s, &[press(PAD1, &[Action::Left])]);
    assert_eq!(sc.sel, 2, "links vom Anfang");
    step_through(&mut sc, &mut s, &[press(PAD1, &[Action::Right])]);
    assert_eq!(sc.sel, 0, "rechts vom Ende");

    let mut one = new_world_pick(&new_menus(), PAD1);
    one.update(&Input::default(), &mut FakeSession::default());
    one.fill("de");
    {
        let pg = one.pg.borrow();
        assert_eq!(pg.cards.len(), 1, "eine Welt: {:?}", pg.cards);
        assert_eq!((pg.cards[0].name.as_str(), pg.card_sel), ("Standard", 0));
    }
    let mut empty = new_world_pick(&new_menus(), PAD1);
    let mut es = FakeSession {
        worlds: Some(vec![]),
        ..Default::default()
    };
    empty.update(&Input::default(), &mut es);
    assert_eq!(empty.list.len(), 1, "leere Liste: {:?}", empty.list);
}

/// Zwei Spieler: Die Weltauswahl bedient jedes Gerät; das bestätigende wird Spieler 1 der Lobby (Allokationsprüfung: siehe
/// Kopf der Datei).
#[test]
fn world_pick_two_players() {
    let mut s = session_with_worlds();
    let mut sc = new_world_pick(&new_menus(), PAD1);
    sc.update(&Input::default(), &mut s);
    let (l, r) = (press(PAD1, &[Action::Left]), press(PAD2, &[Action::Right]));
    for _ in 0..3 {
        sc.update(&l, &mut s);
        sc.update(&r, &mut s);
    }
    assert_eq!(sc.sel, 0, "beide Geräte blättern");
    let st = sc.update(&press(PAD2, &[Action::Confirm]), &mut s);
    assert_eq!(st.kind, StepKind::Push);
    assert_eq!(
        sc.lobby_of(PAD2).devs[0],
        PAD2,
        "Spieler 1 ist nicht das bestätigende Gerät"
    );
}

/// B und Esc in der Weltauswahl gehen mit jedem Gerät zurück.
#[test]
fn world_pick_back_with_two_devices() {
    for (d, keys) in [(PAD1, vec![Action::Back]), (PAD2, vec![Action::Back, Action::Menu])] {
        let mut s = session_with_worlds();
        let mut sc = new_world_pick(&new_menus(), PAD1);
        let st = sc.update(&press(d, &keys), &mut s);
        assert!(
            st.kind == StepKind::Pop && has_cue(&st, CueKind::Back),
            "{d:?}: {:?}",
            st.kind
        );
    }
}

/// RU36.6 (B-1165): Eine nicht ladbare Welt (Dev-Mode) zeigt ihren Grund; die Lobby öffnet sich nicht.
#[test]
fn nicht_ladbare_welt_zeigt_grund() {
    let mut s = FakeSession {
        worlds: Some(vec![
            WorldInfo {
                id: "standard".into(),
                name: "Standard".into(),
                ..Default::default()
            },
            WorldInfo {
                id: "rom".into(),
                name: "rom".into(),
                error: "Datei ungültig".into(),
                ..Default::default()
            },
        ]),
        ..Default::default()
    };
    let m = new_menus();
    let mut pick = new_world_pick(&m, PAD1);
    pick.update(&Input::default(), &mut s);
    pick.sel = 1;
    let st = pick.update(&press(PAD1, &[Action::Confirm]), &mut s);
    assert_eq!(st.kind, StepKind::Stay);
    assert!(
        pick.base.note.bad && pick.base.note.raw.contains("Datei ungültig"),
        "{:?}",
        pick.base.note.raw
    );
    pick.sel = 0;
    let st = pick.update(&press(PAD1, &[Action::Confirm]), &mut s);
    assert_eq!(st.kind, StepKind::Push, "ladbare Welt öffnet die Lobby");
}

/// B-1210 AC-03: Eine Welt aus dem Repo (`WorldInfo::repo`) trägt auf ihrer Karte das Dev-Symbol, eine Paket-Welt nicht.
#[test]
fn repo_welt_zeigt_dev_symbol() {
    let mut s = FakeSession {
        worlds: Some(vec![
            WorldInfo {
                id: "standard".into(),
                name: "Standard".into(),
                ..Default::default()
            },
            WorldInfo {
                id: "neu".into(),
                name: "Neu".into(),
                repo: true,
                ..Default::default()
            },
        ]),
        ..Default::default()
    };
    let mut pick = new_world_pick(&new_menus(), PAD1);
    pick.update(&Input::default(), &mut s);
    pick.fill("de");
    let dev: Vec<bool> = pick.pg.borrow().cards.iter().map(|c| c.dev).collect();
    assert_eq!(dev, [false, true], "nur die Repo-Welt trägt das Symbol");
}
