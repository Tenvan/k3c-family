//! B-1381: Die Seekarte mit nativen Regeln: öffnet per Tastendruck, schließt mit Esc/B, bestätigt je Bildhälfte.

use super::Hud;
use super::hints::HintKind;
use super::testutil::{HudSession, has_cue, hud, open_switch, pay_input, sea_world, set_world};
use crate::view::frame::{CueKind, Frame};
use crate::view::input::Action::{self, Back, Confirm, Home, Menu, Right, SkillMenu};
use crate::view::roles::Overlay;
use k3c_sim::state::{Crown, SwitchTarget, World};

fn manual(targets: &[&str]) -> (World, Frame, Hud, HudSession) {
    let (mut w, mut f) = sea_world();
    let mut sw = open_switch("");
    sw.manual = true;
    sw.targets = targets
        .iter()
        .map(|id| SwitchTarget {
            id: (*id).to_string(),
            name: id.to_uppercase(),
            etappe: 2,
        })
        .collect();
    w.island_switch = Some(sw);
    set_world(&mut f, &w);
    let mut h = hud();
    h.listen(&f);
    (w, f, h, HudSession::default())
}

/// AC-01: Ohne Tastendruck am Schiff bleibt die Karte zu; davor steht der Hinweis.
#[test]
fn opens_only_with_a_press_at_the_ship() {
    let (mut w, mut f, mut h, mut s) = manual(&["b", "c"]);
    assert!(!h.seats[0].sea.open && !h.seats[1].sea.open);
    assert_eq!(h.seats[0].hint_kind, HintKind::SeaChart);
    let st = h.update(&pay_input(true, true, &[], &[Right]), &f, &mut s);
    assert!(
        !h.seats[0].sea.open && !st.consumed[0] && !st.consumed[1],
        "gehalten ist kein Druck"
    );
    let st = h.update(&pay_input(true, false, &[Confirm], &[]), &f, &mut s);
    assert!(h.seats[0].sea.open && !h.seats[1].sea.open, "nur die eigene Hälfte");
    let said: Vec<_> = st.cues.iter().map(|c| (c.kind, c.player)).collect();
    assert_eq!(said, [(CueKind::ChartOpened, 0)], "Aufschlagen meldet sich einmal");
    assert!(
        st.consumed[0] && !st.consumed[1] && s.picks.is_empty(),
        "Öffnen wählt nicht"
    );
    w.players[1].x = 80.0;
    set_world(&mut f, &w);
    h.listen(&f);
    assert!(h.seats[0].sea.open, "bleibt über Frames offen");
    h.update(&pay_input(false, true, &[], &[Confirm]), &f, &mut s);
    assert!(!h.seats[1].sea.open, "fern vom Steg öffnet nichts");
}

/// AC-02: B und Esc schließen, verbraucht (keine Pause), die Wahl geht zurück; danach ist die Eingabe frei.
#[test]
fn back_closes_and_withdraws() {
    for (name, acts) in [("Esc", vec![Back, Menu]), ("B", vec![Back])] {
        let (_, f, mut h, mut s) = manual(&["b"]);
        h.update(&pay_input(true, false, &[Confirm], &[]), &f, &mut s);
        h.update(&pay_input(true, false, &[Confirm], &[]), &f, &mut s);
        let st = h.update(&pay_input(false, false, &acts, &[]), &f, &mut s);
        assert!(st.consumed[0] && !h.seats[0].sea.open, "{name}");
        let said: Vec<_> = st.cues.iter().map(|c| (c.kind, c.player)).collect();
        assert_eq!(said, [(CueKind::ChartShut, 0)], "{name}");
        assert_eq!(s.picks, ["0:b", "0:"], "{name}");
        let st = h.update(&pay_input(false, false, &[], &[]), &f, &mut s);
        assert!(!st.consumed[0], "{name}: Monarch wieder frei");
    }
}

/// Die Menu-Taste des Pads allein öffnet weiter die Pause, ebenso View und Menu gemeinsam (`Home`) und Pos1 an der Tastatur.
#[test]
fn pad_menu_still_pauses() {
    for key in [Menu, Home] {
        let (_, f, mut h, mut s) = manual(&["b"]);
        h.update(&pay_input(false, false, &[Confirm], &[Confirm]), &f, &mut s);
        let st = h.update(&pay_input(false, false, &[], &[key]), &f, &mut s);
        assert!(!st.consumed[1] && h.seats[1].sea.open, "Pad {key:?}");
        assert!(st.consumed[0], "die andere Karte bleibt bedient");
    }
    let (_, f, mut h, mut s) = manual(&["b"]);
    h.update(&pay_input(false, false, &[Confirm], &[]), &f, &mut s);
    let st = h.update(&pay_input(false, false, &[Home], &[]), &f, &mut s);
    assert!(!st.consumed[0] && h.seats[0].sea.open, "Pos1");
}

/// B-1382/AC-01: Der Zeiger erreicht auch die gesperrte Insel d, sonst bliebe sie außerhalb des Bilds. Wählen lässt sie sich
/// nicht, und ein Andenken hat nur die abgeschlossene Insel a.
#[test]
fn locked_islands_are_for_looking_only() {
    for p in 0..2 {
        let (_, f, mut h, mut s) = manual(&["b", "c"]);
        let mut press = |h: &mut Hud, act| {
            let mut acts: [&[Action]; 2] = [&[], &[]];
            let own = [act];
            acts[p] = &own;
            let st = h.update(&pay_input(false, false, acts[0], acts[1]), &f, &mut s);
            h.listen(&f);
            let nodes = h.seats[p].sea.rows.iter().flat_map(|r| &r.nodes);
            let at = nodes
                .filter(|n| n.cursor || n.pointed)
                .map(|n| (n.id.clone(), n.pointed));
            (
                at.collect::<Vec<_>>(),
                has_cue(&st.cues, CueKind::Denied, p as i64),
                s.picks.len(),
            )
        };
        let on = |id: &str, memo| vec![(id.to_string(), memo)];
        press(&mut h, Confirm);
        assert_eq!(press(&mut h, Right).0, on("c", false));
        assert_eq!(press(&mut h, Right).0, on("d", false));
        assert_eq!(press(&mut h, Confirm), (on("d", false), true, 0), "abgelehnt");
        assert_eq!(press(&mut h, Right).0, on("a", true), "das Andenken");
        assert_eq!(press(&mut h, Confirm), (on("a", true), true, 0));
        press(&mut h, Back);
        assert_eq!(
            press(&mut h, Confirm).0,
            on("b", false),
            "geöffnet steht der Zeiger auf einem Ziel"
        );
        assert_eq!(press(&mut h, Confirm).2, 2, "zurückgenommen, dann b gewählt");
        assert!(!h.seats[1 - p].sea.open, "nur die eigene Hälfte");
    }
}

/// AC-04: Ein Ziel und viele Ziele lassen sich bestätigen, mit Tastatur (0) und Pad (1).
#[test]
fn confirm_one_and_many_targets() {
    let (_, f, mut h, mut s) = manual(&["b"]);
    for _ in 0..2 {
        h.update(&pay_input(false, false, &[Confirm], &[Confirm]), &f, &mut s);
    }
    assert_eq!(s.picks, ["0:b", "1:b"]);
    let many = ["b", "c", "e", "f", "g", "h", "i", "j", "k"];
    let (_, f, mut h, mut s) = manual(&many);
    h.update(&pay_input(false, false, &[Confirm], &[Confirm]), &f, &mut s);
    for _ in 1..many.len() {
        h.update(&pay_input(false, false, &[Right], &[]), &f, &mut s);
    }
    h.update(&pay_input(false, false, &[Confirm], &[Right, Confirm]), &f, &mut s);
    assert_eq!(s.picks, ["0:k", "1:c"]);
}

/// Steg verlassen, Krone oder Gerät verloren: Karte zu, Wahl zurück.
#[test]
fn losing_the_chooser_withdraws() {
    for name in ["Krone", "Gerät", "Steg"] {
        let (mut w, mut f, mut h, mut s) = manual(&["b"]);
        h.update(&pay_input(false, false, &[Confirm], &[]), &f, &mut s);
        h.update(&pay_input(false, false, &[Confirm], &[]), &f, &mut s);
        match name {
            "Krone" => w.players[0].crown = Some(Crown::default()),
            "Steg" => w.players[0].x = 80.0,
            _ => f.seats[0].lost = true,
        }
        set_world(&mut f, &w);
        h.listen(&f);
        h.update(&pay_input(false, false, &[], &[]), &f, &mut s);
        assert!(!h.seats[0].sea.open, "{name}");
        assert_eq!(s.picks, ["0:b", "0:"], "{name}");
    }
}

/// Fehlt jemand am Steg, sagt die Karte das; offen gibt es kein Skill-Menü.
#[test]
fn missing_monarch_and_no_skill_menu() {
    let (mut w, mut f, mut h, mut s) = manual(&["b"]);
    h.update(&pay_input(false, false, &[Confirm], &[]), &f, &mut s);
    let title = h.seats[0].sea.title.clone();
    if let Some(sw) = w.island_switch.as_mut() {
        sw.missing = true;
    }
    set_world(&mut f, &w);
    h.listen(&f);
    assert!(h.seats[0].sea.title.len() > title.len(), "{}", h.seats[0].sea.title);
    let st = h.update(&pay_input(false, false, &[SkillMenu], &[]), &f, &mut s);
    assert!(st.consumed[0] && !h.seats[0].menu.open);
}
