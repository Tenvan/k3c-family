//! Switch Pro Controller über Bluetooth (B-1575): Er spricht kein XInput, darum liest ihn ein eigener Thread über die
//! Joystick-Schnittstelle von Windows. Die Belegung folgt der Aufschrift: A ist A, auch
//! wenn es bei Nintendo rechts sitzt statt unten. So passt jede Taste zu den Xbox-Symbolen im Bild.

use crate::input::{FIRST_EXTRA, clamp_axis};
use crate::{InputState, PadAxis, PadButton, PadKind};

/// Nintendo, Switch Pro Controller.
const PRO: (u16, u16) = (0x057E, 0x2009);
/// Tasten in der Reihenfolge der Bits: unten (B), rechts (A), links (Y), oben (X), L, R, ZL, ZR, −, +, Sticks, Home.
const BUTTONS: [PadButton; FIRST_EXTRA as usize] = [
    PadButton::B,
    PadButton::A,
    PadButton::Y,
    PadButton::X,
    PadButton::LB,
    PadButton::RB,
    PadButton::LT,
    PadButton::RT,
    PadButton::View,
    PadButton::Menu,
    PadButton::LS,
    PadButton::RS,
    PadButton::Home,
];
const STICKS: [PadAxis; 4] = [PadAxis::LX, PadAxis::LY, PadAxis::RX, PadAxis::RY];
/// Mitte der Achsen: So meldet sie der ruhende Controller.
const CENTER: f64 = 32767.0;

/// Stand des Controllers: Achsen (links X, Y, rechts X, Y) in 0 … 65535, Tasten als Bits, Steuerkreuz in Hundertstel Grad.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Reading {
    pub axes: [u32; 4],
    pub buttons: u32,
    pub pov: u32,
}

/// Meldung des Threads zum Platz `slot`; `None` heißt getrennt.
pub struct Report {
    pub slot: u32,
    pub reading: Option<Reading>,
}

/// Überträgt den ganzen Stand auf das Pad `id`.
pub fn apply(input: &mut InputState, id: u32, r: &Reading) {
    let pad = input.pad_mut(id);
    pad.kind = PadKind::SwitchPro;
    pad.extra = r.buttons >> FIRST_EXTRA << FIRST_EXTRA;
    for (axis, raw) in STICKS.into_iter().zip(r.axes) {
        pad.set_axis(axis, clamp_axis(axis, (f64::from(raw) - CENTER) / CENTER));
    }
    for (bit, button) in BUTTONS.into_iter().enumerate() {
        pad.set_button(button, r.buttons & (1 << bit) != 0);
    }
    // ZL und ZR sind reine Tasten, das Spiel liest sie auch als Achse.
    for (axis, button) in [(PadAxis::LT, PadButton::LT), (PadAxis::RT, PadButton::RT)] {
        let down = pad.held(button);
        pad.set_axis(axis, f64::from(u8::from(down)));
    }
    // 0 = oben, im Uhrzeigersinn in Schritten von 45 Grad; alles ab 36000 ist losgelassen.
    let part = (r.pov < 36_000).then_some(r.pov / 4_500);
    let cross = [
        (PadButton::Up, [7, 0, 1]),
        (PadButton::Right, [1, 2, 3]),
        (PadButton::Down, [3, 4, 5]),
        (PadButton::Left, [5, 6, 7]),
    ];
    for (button, parts) in cross {
        pad.set_button(button, part.is_some_and(|p| parts.contains(&p)));
    }
}

pub use watch::Watch;

mod watch {
    use std::sync::mpsc::{Receiver, Sender, channel};
    use std::time::{Duration, Instant};

    use k3c_winconsole::joystick;

    use super::{PRO, Reading, Report};
    use crate::log;

    /// Takt der Abfrage, wie ihn auch ein Xbox-Pad liefert.
    const PERIOD: Duration = Duration::from_millis(8);
    /// Suche nach neuen Controllern: oft, solange keiner da ist, sonst selten (sie hält die Abfrage rund 25 ms auf).
    const SEARCH: Duration = Duration::from_secs(3);
    const SEARCH_WHILE_PLAYING: Duration = Duration::from_secs(10);
    /// So viele Abfragen in Folge müssen scheitern, bis der Controller als getrennt gilt (rund 0,2 s).
    const LOST: u32 = 25;

    struct Open {
        slot: u32,
        last: Option<Reading>,
        misses: u32,
    }

    /// Liest die Controller im Hintergrund; endet, sobald niemand mehr zuhört.
    pub struct Watch {
        reports: Receiver<Report>,
    }

    impl Watch {
        pub fn start() -> Option<Self> {
            let (tx, reports) = channel();
            let thread = std::thread::Builder::new().name("switchpad".to_string());
            match thread.spawn(move || run(&tx)) {
                Ok(_) => Some(Self { reports }),
                Err(e) => {
                    log::warn("🚫 Switch-Controller nicht verfügbar", &[("grund", &e)]);
                    None
                }
            }
        }

        pub fn next(&self) -> Option<Report> {
            self.reports.try_recv().ok()
        }
    }

    fn run(tx: &Sender<Report>) {
        let mut open: Vec<Open> = Vec::new();
        let mut searched: Option<Instant> = None;
        loop {
            let pause = if open.is_empty() { SEARCH } else { SEARCH_WHILE_PLAYING };
            if searched.is_none_or(|at| at.elapsed() >= pause) {
                if searched.is_some() {
                    joystick::refresh();
                }
                search(&mut open);
                searched = Some(Instant::now());
            }
            if !open.iter_mut().all(|o| poll(o, tx)) {
                return;
            }
            open.retain(|o| o.misses < LOST);
            std::thread::sleep(if open.is_empty() { SEARCH / 10 } else { PERIOD });
        }
    }

    fn search(open: &mut Vec<Open>) {
        for slot in 0..joystick::SLOTS {
            if open.iter().all(|o| o.slot != slot)
                && joystick::device(slot) == Some(PRO)
                && joystick::read(slot).is_some()
            {
                log::info("🔌 Switch Pro Controller verbunden", &[("platz", &slot)]);
                open.push(Open {
                    slot,
                    last: None,
                    misses: 0,
                });
            }
        }
    }

    /// Meldet einen geänderten Stand; `false`, wenn das Spiel nicht mehr zuhört.
    fn poll(o: &mut Open, tx: &Sender<Report>) -> bool {
        let slot = o.slot;
        let Some(j) = joystick::read(slot) else {
            o.misses += 1;
            if o.misses < LOST {
                return true;
            }
            log::info("👋 Switch Pro Controller getrennt", &[("platz", &slot)]);
            return tx.send(Report { slot, reading: None }).is_ok();
        };
        o.misses = 0;
        let now = Reading {
            axes: j.axes,
            buttons: j.buttons,
            pov: j.pov,
        };
        if o.last.replace(now) == Some(now) {
            return true;
        }
        tx.send(Report {
            slot,
            reading: Some(now),
        })
        .is_ok()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const REST: Reading = Reading {
        axes: [32767; 4],
        buttons: 0,
        pov: 65535,
    };

    fn pad(r: Reading) -> crate::PadState {
        let mut i = InputState::new();
        apply(&mut i, 0, &r);
        *i.pad(0).unwrap()
    }

    #[test]
    fn ruhender_controller_ist_ganz_still() {
        let p = pad(REST);
        assert!(PadButton::ALL.iter().all(|b| !p.held(*b)));
        assert!(PadAxis::ALL.iter().all(|a| p.axis(*a) == 0.0));
    }

    #[test]
    fn tasten_nach_aufschrift_und_jede_nur_einmal() {
        // Lage am Controller und was dort aufgedruckt ist
        let printed = [
            ("unten", PadButton::B),
            ("rechts", PadButton::A),
            ("links", PadButton::Y),
            ("oben", PadButton::X),
        ];
        for (bit, (place, want)) in printed.into_iter().enumerate() {
            let buttons = 1 << bit;
            assert!(pad(Reading { buttons, ..REST }).held(want), "{place}");
        }
        for (bit, want) in BUTTONS.into_iter().enumerate() {
            let p = pad(Reading {
                buttons: 1 << bit,
                ..REST
            });
            let held: Vec<_> = PadButton::ALL.into_iter().filter(|b| p.held(*b)).collect();
            assert_eq!(held, [want], "Bit {bit}");
        }
        let p = pad(Reading {
            buttons: 1 << 13,
            ..REST
        });
        assert!(PadButton::ALL.iter().all(|b| !p.held(*b)), "Aufnahme-Taste bleibt frei");
        assert_eq!(
            (p.kind, p.extra),
            (PadKind::SwitchPro, 1 << 13),
            "sie zählt als Zusatztaste"
        );
    }

    #[test]
    fn schultertasten_auch_als_achse() {
        let p = pad(Reading {
            buttons: 1 << 7,
            ..REST
        });
        assert_eq!((p.axis(PadAxis::LT), p.axis(PadAxis::RT)), (0.0, 1.0));
    }

    #[test]
    fn sticks_reichen_bis_zum_anschlag_und_unten_ist_positiv() {
        let p = pad(Reading {
            axes: [0, 65535, 65535, 0],
            ..REST
        });
        let got = STICKS.map(|a| p.axis(a));
        assert_eq!(got, [-1.0, 1.0, 1.0, -1.0]);
    }

    #[test]
    fn steuerkreuz_auch_schraeg() {
        let cases: [(u32, &[PadButton]); 4] = [
            (0, &[PadButton::Up]),
            (13_500, &[PadButton::Down, PadButton::Right]),
            (27_000, &[PadButton::Left]),
            (31_500, &[PadButton::Up, PadButton::Left]),
        ];
        for (pov, want) in cases {
            let p = pad(Reading { pov, ..REST });
            for b in [PadButton::Up, PadButton::Down, PadButton::Left, PadButton::Right] {
                assert_eq!(p.held(b), want.contains(&b), "{pov}: {b:?}");
            }
        }
    }

    #[test]
    fn losgelassen_nach_gedrueckt_mit_kurzer_flanke() {
        let mut i = InputState::new();
        apply(&mut i, 0, &Reading { buttons: 1, ..REST });
        apply(&mut i, 0, &REST);
        let p = i.pad(0).unwrap();
        assert!(
            !p.held(PadButton::B) && p.just_pressed(PadButton::B),
            "kurzer Tipp geht nicht verloren"
        );
    }

    /// Am Gerät: `cargo test -p k3c-platform am_geraet -- --ignored --nocapture`, dann Tasten drücken und Sticks bewegen.
    #[test]
    #[ignore = "braucht einen verbundenen Switch Pro Controller"]
    fn am_geraet() {
        let watch = Watch::start().unwrap();
        let end = std::time::Instant::now() + std::time::Duration::from_secs(8);
        let (mut seen, mut i) = (0, InputState::new());
        while std::time::Instant::now() < end {
            while let Some(r) = watch.next().and_then(|r| r.reading) {
                apply(&mut i, 0, &r);
                seen += 1;
                println!("{r:?}");
            }
            std::thread::sleep(std::time::Duration::from_millis(16));
        }
        assert!(seen > 0, "kein Controller gemeldet");
    }
}
