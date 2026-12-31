//! Port von `native/k3c-game/menu/options.go`: Optionen (Entscheidung 🧑 2026-11-11, B-800, dazu Blitze und Anleitung,
//! B-809; Vorbild `src/scenes/optionsLogic.ts`): Lautstärke Musik und Effekte in Schritten von 10 %, Anzeige (Fenster,
//! rahmenlos, Vollbild, B-826), Sprache, Blitze, Anleitung, Startfilm, Monarch von Spieler 1 (B-1589), Entwicklermodus (B-896), dazu die Unterseiten
//! Steuerung (Eingabe-Profile je Spieler, B-893, `controls.rs`), Controller-Info (B-1583, `padinfo.rs`) und im Hauptmenü Testing und Lizenzen. Mehr als `MAX_ROWS` Zeilen rollen mit der Auswahl.
//! Links/Rechts ändert, A legt Schalter, Anzeige und Sprache um, Hoch/Runter springt am Ende zum Anfang. Jede Änderung
//! geht sofort über `Session::set_settings` (local speichert sie); ein Fehler betrifft nur das Speichern und erscheint
//! als Meldung. Grundlage jeder Änderung ist der aktuelle Stand der Session, nicht der beim Öffnen: F2 (`stats`)
//! geht nicht verloren. Anleitung wieder an setzt „Anleitung gesehen“ zurück.

use std::cell::RefCell;

use k3c_platform::Canvas;

use super::Shared;
use super::controls::new_controls;
use super::draw::{Page, Row};
use super::keys::{Base, Handler, Key, Note, move_sel, run, window};
use super::layout::MAX_ROWS;
use super::main_screen::{by_hint, dev_build};
use super::padinfo::new_pad_info;
use super::table::new_licenses;
use super::testing::new_testing;
use super::texts::{TextKey, tr};
use crate::view::cell::Cell;
use crate::view::frame::{CueKind, Frame};
use crate::view::input::{DeviceID, Input};
use crate::view::screen::{Screen, Step, StepKind};
use crate::view::session::Session;
use crate::view::settings::{
    DEFAULT_LANGUAGE, LANGUAGE_ENGLISH, Settings, WINDOW_BORDERLESS, WINDOW_FRAMED, WINDOW_FULLSCREEN, WINDOW_MODES,
};

pub const OPT_MUSIC: usize = 0;
pub const OPT_MUSIC_PACE: usize = 1;
pub const OPT_EFFECTS: usize = 2;
pub const OPT_WINDOW: usize = 3;
pub const OPT_LANGUAGE: usize = 4;
pub const OPT_FLASHES: usize = 5;
pub const OPT_GUIDE: usize = 6;
pub const OPT_FILM: usize = 7;
/// Wen Spieler 1 spielt (B-1589)
pub const OPT_MONARCH: usize = 8;
pub const OPT_CONTROLS: usize = 9;
pub const OPT_PADS: usize = 10;
pub const OPT_DEV_MODE: usize = 11;
/// nur im Hauptmenü und mit Entwicklermodus
pub const OPT_TESTING: usize = 12;
/// nur im Hauptmenü
pub const OPT_LICENSES: usize = 13;
pub const OPT_BACK: usize = 14;
pub const OPT_ROWS: usize = 15;

/// Der Schritt der Lautstärke-Regler (0 … 1).
const VOLUME_STEP: f64 = 0.1;

const OPT_LABELS: [TextKey; OPT_ROWS] = [
    TextKey::Music,
    TextKey::MusicPace,
    TextKey::Effects,
    TextKey::Display,
    TextKey::Language,
    TextKey::Flashes,
    TextKey::Guide,
    TextKey::Film,
    TextKey::FirstMonarch,
    TextKey::Controls,
    TextKey::PadInfo,
    TextKey::DevMode,
    TextKey::Testing,
    TextKey::Licenses,
    TextKey::Back,
];

/// OptionsScreen bearbeitet die Einstellungen. `cur` ist der Stand, den das Menü kennt und schreibt.
pub struct OptionsScreen {
    pub base: Base,
    m: Shared,
    pub cur: Settings,
    loaded: bool,
    pub sel: usize,
    /// aus dem Pause-Menü: halbdunkel über dem stehenden Spiel
    dim: bool,
    pub pg: RefCell<Page>,
}

pub fn new_options(m: &Shared, dim: bool) -> OptionsScreen {
    OptionsScreen {
        base: Base::default(),
        m: m.clone(),
        cur: Settings::default(),
        loaded: false,
        sel: 0,
        dim,
        pg: RefCell::new(Page::default()),
    }
}

impl OptionsScreen {
    /// Übernimmt neue Einstellungen über die Session; die Werte gelten auch, wenn das Speichern scheitert.
    fn apply(&mut self, s: &mut dyn Session, next: &Settings) {
        let next = next.normalized();
        if next == self.cur {
            return;
        }
        self.cur = next.clone();
        self.base.note = Note::default();
        self.base.cue(CueKind::Move, -1, "");
        self.base.ver += 1;
        if let Err(e) = s.set_settings(next) {
            k3c_platform::log::warn("💥 Einstellungen nicht gespeichert", &[("err", &e)]);
            self.base.note = Note {
                raw: e.to_string(),
                bad: true,
                set: true,
                ..Note::default()
            };
        }
    }

    /// Meldet verborgene Zeilen: Testing und Lizenzen gibt es nur aus dem Hauptmenü, Testing nur für Entwickler.
    pub fn hidden(&self, i: i64) -> bool {
        let i = i as usize;
        (self.dim && (i == OPT_TESTING || i == OPT_LICENSES))
            || (i == OPT_TESTING && !dev_build() && !self.cur.dev_mode)
    }

    /// Die Unterseite der gewählten Zeile; `None` = keine.
    fn subpage(&self) -> Option<Box<dyn Screen>> {
        Some(match self.sel {
            OPT_CONTROLS => Box::new(new_controls(&self.m)),
            OPT_PADS => Box::new(new_pad_info(&self.m)),
            OPT_TESTING => Box::new(new_testing(&self.m)),
            OPT_LICENSES => Box::new(new_licenses(&self.m)),
            _ => return None,
        })
    }

    /// Baut die Zeilen „Musik  < 70 % >“, „Vollbild  an“ … in der Sprache `lang`.
    pub fn fill(&self, lang: &str) {
        let mut p = self.pg.borrow_mut();
        p.reset(&tr(lang, TextKey::Options));
        let shown: Vec<usize> = (0..OPT_ROWS).filter(|i| !self.hidden(*i as i64)).collect();
        let at = shown.iter().position(|i| *i == self.sel).unwrap_or(0);
        let from = window(at as i64, shown.len() as i64, MAX_ROWS as i64) as usize;
        for &i in shown.iter().skip(from).take(MAX_ROWS) {
            p.add(Row {
                label: tr(lang, OPT_LABELS[i]),
                value: option_value(lang, &self.cur, i),
                ..Row::default()
            });
        }
        p.sel = (at - from) as i64;
        p.more = (from > 0, from + MAX_ROWS < shown.len());
        p.note = self.base.note.text(lang);
        p.bad = self.base.note.bad;
        p.hint = by_hint(lang, TextKey::OptionsHint, &self.base);
    }
}

impl Handler for OptionsScreen {
    fn base(&mut self) -> &mut Base {
        &mut self.base
    }

    fn handle(&mut self, _d: DeviceID, k: Key, s: &mut dyn Session) -> (StepKind, Option<Box<dyn Screen>>) {
        match k {
            Key::Up | Key::Down => {
                let dir = if k == Key::Up { -1 } else { 1 };
                let off = |i: i64| self.hidden(i);
                self.sel = move_sel(self.sel as i64, dir, OPT_ROWS as i64, true, Some(&off)) as usize;
                self.base.cue(CueKind::Move, -1, "");
                self.base.ver += 1;
            }
            Key::Left | Key::Right | Key::OK => {
                if let Some(next) = self.subpage() {
                    if k != Key::OK {
                        return (StepKind::Stay, None);
                    }
                    self.base.cue(CueKind::Confirm, -1, "");
                    return (StepKind::Push, Some(next));
                }
                if self.sel == OPT_BACK && k != Key::OK {
                    return (StepKind::Stay, None);
                }
                if self.sel == OPT_BACK {
                    self.base.cue(CueKind::Back, -1, "");
                    return (StepKind::Pop, None);
                }
                self.cur = s.settings().normalized();
                let next = apply_option(&self.cur, self.sel, k);
                self.apply(s, &next);
            }
            Key::Back | Key::Home => {
                self.base.cue(CueKind::Back, -1, "");
                return (StepKind::Pop, None);
            }
            _ => {}
        }
        (StepKind::Stay, None)
    }
}

impl Screen for OptionsScreen {
    fn update(&mut self, input: &Input, s: &mut dyn Session) -> Step {
        if !self.loaded {
            self.cur = s.settings().normalized();
            self.loaded = true;
            self.base.ver += 1;
        }
        run(self, input, s)
    }

    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        let lang = &f.settings.language;
        if self.pg.borrow_mut().stale(self.base.ver, lang) {
            self.fill(lang);
        }
        self.m.borrow_mut().paint.page(dst, c, &self.pg.borrow());
    }
}

/// Ändert die Einstellung der Zeile `opt` mit Taste `k` (rein): Regler um ±10 % (A ändert nichts), Schalter und Sprache
/// kippen bei jeder Taste.
pub fn apply_option(s: &Settings, opt: usize, k: Key) -> Settings {
    let mut s = s.clone();
    let dir = if k == Key::Left { -VOLUME_STEP } else { VOLUME_STEP };
    match opt {
        OPT_MUSIC if k != Key::OK => s.music = step_volume(s.music, dir),
        OPT_MUSIC_PACE => {
            s.music_pace = if dir < 0.0 {
                (s.music_pace + 2) % 3
            } else {
                (s.music_pace + 1) % 3
            }
        }
        OPT_EFFECTS if k != Key::OK => s.effects = step_volume(s.effects, dir),
        OPT_WINDOW => s.window = next_window(&s.window, if k == Key::Left { -1 } else { 1 }),
        OPT_LANGUAGE => s.language = other_language(&s.language),
        OPT_FLASHES => s.flashes_off = !s.flashes_off,
        OPT_GUIDE => {
            s.guide_off = !s.guide_off;
            if !s.guide_off {
                s.guide_seen = 0;
            }
        }
        OPT_FILM => s.film_off = !s.film_off,
        OPT_MONARCH => s.queen_first = !s.queen_first,
        OPT_DEV_MODE => s.dev_mode = !s.dev_mode,
        _ => {}
    }
    s
}

/// Verschiebt `v` um `d` und rundet auf ganze 10 % (0 … 1).
pub fn step_volume(v: f64, d: f64) -> f64 {
    (((v + d) * 10.0).round() / 10.0).clamp(0.0, 1.0)
}

/// Geht in `WINDOW_MODES` um `step` weiter (zyklisch: Fenster, rahmenlos, Vollbild, B-826).
pub fn next_window(cur: &str, step: i64) -> String {
    let n = WINDOW_MODES.len() as i64;
    for (i, m) in WINDOW_MODES.iter().enumerate() {
        if *m == cur {
            return WINDOW_MODES[((i as i64 + step + n) % n) as usize].to_string();
        }
    }
    WINDOW_FRAMED.to_string()
}

/// Der Name des Anzeige-Modus `w`.
pub fn window_text(lang: &str, w: &str) -> String {
    match w {
        WINDOW_BORDERLESS => tr(lang, TextKey::Borderless),
        WINDOW_FULLSCREEN => tr(lang, TextKey::Fullscreen),
        _ => tr(lang, TextKey::Windowed),
    }
}

/// Wechselt zwischen Deutsch und Englisch.
pub fn other_language(lang: &str) -> String {
    if lang == LANGUAGE_ENGLISH {
        DEFAULT_LANGUAGE
    } else {
        LANGUAGE_ENGLISH
    }
    .to_string()
}

/// Der angezeigte Wert der Zeile `opt`.
pub fn option_value(lang: &str, s: &Settings, opt: usize) -> String {
    let on_off = |v: bool| tr(lang, if v { TextKey::On } else { TextKey::Off });
    match opt {
        OPT_MUSIC => format!("< {} % >", (s.music * 100.0).round() as i64),
        OPT_MUSIC_PACE => {
            let key = match s.music_pace {
                crate::view::settings::RARELY => TextKey::Rarely,
                crate::view::settings::ALWAYS => TextKey::Always,
                _ => TextKey::Sometimes,
            };
            format!("< {} >", tr(lang, key))
        }
        OPT_EFFECTS => format!("< {} % >", (s.effects * 100.0).round() as i64),
        OPT_WINDOW => format!("< {} >", window_text(lang, &s.window)),
        OPT_LANGUAGE => format!("< {} >", tr(&s.language, TextKey::LangName)),
        OPT_FLASHES => on_off(!s.flashes_off),
        OPT_GUIDE => on_off(!s.guide_off),
        OPT_FILM => on_off(!s.film_off),
        OPT_MONARCH => {
            let who = if s.queen_first { TextKey::Queen } else { TextKey::King };
            format!("< {} >", tr(lang, who))
        }
        OPT_DEV_MODE => on_off(s.dev_mode),
        _ => String::new(),
    }
}
