//! Tests der Controller-Info (B-1583).

use k3c_platform::{InputState, PadButton, PadKind};

use super::options::{OPT_PADS, new_options};
use super::padinfo::{HOLD_LAST, InputPads, LINGER, PadInfoScreen, new_pad_info};
use super::testing::{TST_PADS, new_testing};
use super::testutil::{FakeSession, KEYS1, PAD1, PAD2, has_cue, new_menus, press, with_menus};
use crate::view::frame::CueKind;
use crate::view::input::{Action, Input};
use crate::view::screen::{Screen, Step, StepKind};

/// Die Seite mit einer Quelle, die der Test füllt.
fn screen() -> (PadInfoScreen, InputPads) {
    let (m, pads) = (new_menus(), InputPads::default());
    with_menus(&m, |x| x.set_pad_source(Box::new(pads.clone())));
    (new_pad_info(&m), pads)
}

fn tick(sc: &mut PadInfoScreen, input: &Input) -> Step {
    sc.update(input, &mut FakeSession::default())
}

/// AC-01: Die Zeile in den Optionen öffnet die Seite, auch aus der Pause; die Zeile im Testing-Menü ebenso.
#[test]
fn optionen_und_testing_oeffnen_die_seite() {
    let (m, ok) = (new_menus(), press(PAD1, &[Action::Confirm]));
    for dim in [false, true] {
        let mut sc = new_options(&m, dim);
        sc.sel = OPT_PADS;
        let st = sc.update(&ok, &mut FakeSession::default());
        assert!(
            st.kind == StepKind::Push && st.next.is_some(),
            "Pause {dim}: {:?}",
            st.kind
        );
    }
    let mut sc = new_testing(&m);
    sc.sel = TST_PADS;
    let st = sc.update(&ok, &mut FakeSession::default());
    assert!(st.kind == StepKind::Push && has_cue(&st, CueKind::Confirm));
}

/// AC-01: Esc schließt sofort, B nach kurzem Aufleuchten; jede andere Taste zeigt die Seite nur an.
#[test]
fn nur_b_und_esc_schliessen() {
    let (mut sc, _) = screen();
    let st = tick(&mut sc, &press(KEYS1, &[Action::Back, Action::Menu]));
    assert!(st.kind == StepKind::Pop && has_cue(&st, CueKind::Back), "Esc");

    let (mut sc, _) = screen();
    for a in [
        Action::Confirm,
        Action::Menu,
        Action::View,
        Action::Home,
        Action::Up,
        Action::Cheats,
    ] {
        for _ in 0..=LINGER {
            assert_eq!(tick(&mut sc, &press(PAD1, &[a])).kind, StepKind::Stay, "{a:?}");
        }
    }
    let b = press(PAD1, &[Action::Back]);
    for i in 0..LINGER {
        let input = if i % 2 == 0 { b.clone() } else { Input::default() };
        assert_eq!(
            tick(&mut sc, &input).kind,
            StepKind::Stay,
            "B leuchtet noch, Update {i}"
        );
    }
    let st = tick(&mut sc, &b);
    assert!(
        st.kind == StepKind::Pop && has_cue(&st, CueKind::Back),
        "mehrfaches B verlängert nicht"
    );
}

/// AC-02: Art, Tasten und Zusatztasten kommen aus dem Schnappschuss; Zusatztasten bleiben gemerkt, getrennte Pads gehen.
#[test]
fn zeigt_die_pads_der_plattform() {
    let ((mut sc, pads), mut raw) = (screen(), InputState::new());
    raw.pad_mut(0).set_button(PadButton::X, true);
    let p = raw.pad_mut(1);
    (p.kind, p.extra) = (PadKind::SwitchPro, 1 << 14);
    pads.snapshot(&raw);
    tick(&mut sc, &Input::default());
    assert_eq!(sc.pads.len(), 2);
    assert!(sc.pads[0].pad.held(PadButton::X) && sc.pads[0].pad.kind == PadKind::Xbox);
    assert_eq!((sc.pads[1].pad.kind, sc.pads[1].seen), (PadKind::SwitchPro, 1 << 14));

    raw.pad_mut(1).extra = 1 << 15;
    pads.snapshot(&raw);
    tick(&mut sc, &Input::default());
    assert_eq!((sc.pads[1].pad.extra, sc.pads[1].seen), (1 << 15, 0b11 << 14));

    raw.disconnect(0);
    pads.snapshot(&raw);
    tick(&mut sc, &Input::default());
    assert_eq!(sc.pads.iter().map(|s| s.pad.id).collect::<Vec<_>>(), [1]);
}

/// Jedes Pad zeigt seine eigene Aktion; sie verschwindet nach `HOLD_LAST` Updates.
#[test]
fn aktion_je_pad_mit_ablauf() {
    let ((mut sc, pads), mut raw) = (screen(), InputState::new());
    raw.pad_mut(0);
    raw.pad_mut(1);
    pads.snapshot(&raw);
    tick(&mut sc, &press(PAD1, &[Action::Left]));
    tick(&mut sc, &press(PAD2, &[Action::Confirm]));
    let last = |sc: &PadInfoScreen, i: usize| sc.pads[i].last.map(|l| l.0);
    assert_eq!(
        (last(&sc, 0), last(&sc, 1)),
        (Some(Action::Left), Some(Action::Confirm))
    );
    for _ in 1..HOLD_LAST {
        tick(&mut sc, &Input::default());
    }
    assert_eq!(last(&sc, 0), Some(Action::Left));
    tick(&mut sc, &Input::default());
    assert_eq!((last(&sc, 0), last(&sc, 1)), (None, Some(Action::Confirm)));
}
