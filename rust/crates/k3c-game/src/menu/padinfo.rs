//! Optionen › Controller-Info (B-1583): zeigt je Gamepad ein Bild, auf dem gedrückte Tasten leuchten (`padinfo_draw.rs`),
//! und die Aktion, die der Druck im Menü auslöst. Damit sich jede Taste prüfen lässt, geht nur B zurück, und das erst nach
//! kurzem Aufleuchten; an der Tastatur gehen Esc und Pos1 zurück.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::{Canvas, InputState, PadState};

use super::Shared;
use super::keys::Base;
use crate::view::cell::Cell;
use crate::view::frame::{CueKind, Frame};
use crate::view::input::{Action, DeviceID, DeviceKind, Input};
use crate::view::screen::{Screen, Step, StepKind};
use crate::view::session::Session;

/// Updates (30 Hz), die eine Aktion nach dem Auslösen stehen bleibt.
pub const HOLD_LAST: u32 = 45;
/// Updates, die B noch leuchtet, bevor die Seite schließt.
pub const LINGER: u32 = 8;

/// PadSource liefert die verbundenen Pads dieses Updates.
pub trait PadSource {
    /// Ersetzt den Inhalt von `into`.
    fn read(&self, into: &mut Vec<PadState>);
}

/// NoPads ist die Standard-Quelle ohne Pads.
#[derive(Clone, Copy, Debug, Default)]
pub struct NoPads;

impl PadSource for NoPads {
    fn read(&self, into: &mut Vec<PadState>) {
        into.clear();
    }
}

/// InputPads ist die Kopie der Pads aus dem Schnappschuss der Plattform; jeder Klon teilt sie.
#[derive(Clone, Debug, Default)]
pub struct InputPads(Rc<RefCell<Vec<PadState>>>);

impl InputPads {
    /// Übernimmt die Pads des Takts aus `input`.
    pub fn snapshot(&self, input: &InputState) {
        let mut pads = self.0.borrow_mut();
        pads.clear();
        pads.extend_from_slice(input.pads());
    }
}

impl PadSource for InputPads {
    fn read(&self, into: &mut Vec<PadState>) {
        into.clone_from(&self.0.borrow());
    }
}

/// Ein Pad auf der Seite.
#[derive(Clone, Copy, Debug)]
pub struct Shown {
    pub pad: PadState,
    /// Zusatztasten, die seit dem Öffnen der Seite schon einmal kamen (Bits wie `PadState::extra`)
    pub seen: u32,
    /// zuletzt ausgelöste Aktion und ihr Alter in Updates
    pub last: Option<(Action, u32)>,
}

/// PadInfoScreen ist die Seite Controller-Info.
pub struct PadInfoScreen {
    pub base: Base,
    m: Shared,
    pub pads: Vec<Shown>,
    read: Vec<PadState>,
    /// Updates, bis die Seite nach B schließt
    leave: Option<u32>,
}

pub fn new_pad_info(m: &Shared) -> PadInfoScreen {
    PadInfoScreen {
        base: Base::default(),
        m: m.clone(),
        pads: Vec::new(),
        read: Vec::new(),
        leave: None,
    }
}

impl PadInfoScreen {
    /// Übernimmt den Stand der Pads; getrennte verschwinden, neue kommen hinten dazu.
    fn sync(&mut self) {
        self.m.borrow().pads.read(&mut self.read);
        let read = &self.read;
        self.pads.retain(|s| read.iter().any(|p| p.id == s.pad.id));
        for p in read {
            match self.pads.iter_mut().find(|s| s.pad.id == p.id) {
                Some(s) => {
                    s.pad = *p;
                    s.seen |= p.extra;
                }
                None => self.pads.push(Shown {
                    pad: *p,
                    seen: p.extra,
                    last: None,
                }),
            }
        }
    }

    /// Lässt die Aktionen altern, merkt die neuen und stellt fest, ob die Seite schließen soll.
    fn track(&mut self, input: &Input) {
        for s in &mut self.pads {
            s.last = s.last.and_then(|(a, age)| (age < HOLD_LAST).then_some((a, age + 1)));
        }
        for di in &input.devices {
            for &a in &di.actions {
                if di.device.kind == DeviceKind::Keyboard {
                    if matches!(a, Action::Back | Action::Home) {
                        self.leave = Some(0);
                    }
                    continue;
                }
                if let Some(s) = self.pads.iter_mut().find(|s| device(&s.pad) == di.device) {
                    s.last = Some((a, 0));
                }
                if a == Action::Back {
                    self.leave = self.leave.or(Some(LINGER));
                }
            }
        }
    }
}

/// Das Gerät eines Pads.
fn device(p: &PadState) -> DeviceID {
    DeviceID::new(DeviceKind::Gamepad, i64::from(p.id))
}

impl Screen for PadInfoScreen {
    fn holds_pads(&self) -> bool {
        true
    }

    fn update(&mut self, input: &Input, _s: &mut dyn Session) -> Step {
        self.sync();
        self.track(input);
        match self.leave {
            Some(0) => {
                self.base.cue(CueKind::Back, -1, "");
                Step {
                    kind: StepKind::Pop,
                    next: None,
                    cues: std::mem::take(&mut self.base.cues),
                }
            }
            left => {
                self.leave = left.map(|n| n - 1);
                Step::default()
            }
        }
    }

    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        let paint = &mut self.m.borrow_mut().paint;
        paint.pad_page(dst, c, &self.pads, &f.settings);
    }
}

/// Der Name der Aktion `a` in der Sprache `lang`.
pub fn action_name(lang: &str, a: Action) -> &'static str {
    let [de, en] = match a {
        Action::Up => ["Hoch", "Up"],
        Action::Down => ["Runter", "Down"],
        Action::Left => ["Links", "Left"],
        Action::Right => ["Rechts", "Right"],
        Action::Confirm => ["Bestätigen", "Confirm"],
        Action::Back => ["Zurück", "Back"],
        Action::Menu => ["Menü", "Menu"],
        Action::View => ["Ansicht", "View"],
        Action::PrevPage => ["Seite zurück", "Previous page"],
        Action::NextPage => ["Seite vor", "Next page"],
        Action::Home => ["Hauptmenü", "Main menu"],
        Action::SkillMenu => ["Fähigkeiten", "Skills"],
        Action::Fullscreen => ["Vollbild", "Fullscreen"],
        Action::Cheats => ["Cheats", "Cheats"],
    };
    if lang == crate::view::settings::LANGUAGE_ENGLISH {
        en
    } else {
        de
    }
}
