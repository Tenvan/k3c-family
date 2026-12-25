//! Port von `native/k3c-game/menu/menu.go`: die Menü-Bildschirme des nativen Spiels (Sprint NG7, B-800; NG13):
//! Hauptmenü mit Version, Lobby für 1–2 Spieler, Spielstände, Optionen, Lizenzen, Pause und Tastenbelegung auf dem
//! Papier-Hintergrund; Spielende führt ins Hauptmenü. Online-Räume, Raum-Code, Werkzeug-Seiten und Dev-Optionen gibt es
//! nativ nicht.
//!
//! Aufbau: Jeder Bildschirm ist ein `view::Screen`; Untermenüs legt er über den Menü-Stapel von game auf
//! (`StepKind::Push`), zurück geht es mit `Pop`. Die Stapeltiefe ist höchstens drei (Hauptmenü bzw. Pause, Untermenü, dazu
//! Optionen › Steuerung), Rückfragen liegen im Bildschirm selbst; Home (View + Menu, Pos1) geht darum wie B eine Ebene zurück.
//! `update` ändert den Zustand (reine Logik, Tabellen-Tests), `draw` baut daraus nur die Texte und zeichnet.
//!
//! Spielende: game schließt das Spiel `view::EndDelay` Takte nach `Frame::outcome` und legt das Hauptmenü auf; das
//! zeigt den Ausgang aus dem Frame. Plätze und Einstellungen liest menu aus der Session (`seats`, `settings`).
//!
//! Rust: Die Screens halten den gemeinsamen Zustand als [`Shared`] (`Rc<RefCell<Menus>>`): `Screen::draw` nimmt `&self`,
//! `Font::draw` aber `&mut self`, und der Painter cachet Bilder. Eine Borrow-Dauer reicht nie über einen Aufruf von
//! `update` oder einem anderen Screen.

pub mod art;
pub mod backdrop;
pub mod controls;
pub mod draw;
pub mod hero;
pub mod keys;
pub mod layout;
pub mod licenses;
pub mod lobby;
pub mod main_screen;
pub mod options;
pub mod padtest;
pub mod padtest_read;
pub mod pause;
pub mod placeholder;
pub mod saves;
pub mod saves_preview;
pub mod scenic;
pub mod scenic_cards;
mod scenic_map;
mod scenic_saves;
mod scenic_table;
pub mod stress_presets;
pub mod table;
pub mod testing;
mod testing_text;
pub mod texts;
mod texts_data;
pub mod version;
pub mod worldpick;

#[cfg(test)]
mod art_tests;
#[cfg(test)]
mod controls_tests;
#[cfg(test)]
mod image_tests;
#[cfg(test)]
mod keys_tests;
#[cfg(test)]
mod layout_tests;
#[cfg(test)]
mod lobby_tests;
#[cfg(test)]
mod main_screen_tests;
#[cfg(test)]
mod options_tests;
#[cfg(test)]
mod padtest_tests;
#[cfg(test)]
mod paper_tests;
#[cfg(test)]
mod pause_tests;
#[cfg(test)]
mod saves_preview_tests;
#[cfg(test)]
mod saves_tests;
#[cfg(test)]
mod scenic_cards_tests;
#[cfg(test)]
mod seal_tests;
#[cfg(test)]
mod table_tests;
#[cfg(test)]
mod testing_tests;
#[cfg(test)]
mod testutil;
#[cfg(test)]
mod texts_tests;
#[cfg(test)]
mod worldpick_tests;

use std::cell::RefCell;
use std::path::Path;
use std::rc::Rc;

use self::draw::Painter;
use self::keys::Note;
use self::padtest_read::{NoPads, PadSource};
use crate::art::{Font, Library, WorldImages, WorldViews, load_font};
use crate::view::MAX_PLAYERS;
use crate::view::frame::Seat;
use crate::view::input::DeviceID;
use crate::view::keys::KeyTable;
use crate::view::screen::{Ground, IsleTable, MenuPages, Menus as MenusRole, Screen};
use crate::view::session::Session;
use crate::view::stress::StressStarter;

/// Menus hält, was die Bildschirme teilen: Zeichner, Tastenbelegung, Plätze des laufenden Spiels, Meldung fürs
/// Hauptmenü.
pub struct Menus {
    pub paint: Painter,
    /// Tastenbelegung (game baut sie aus input und hud); `None` = Seite ohne Zeilen
    pub keys: Option<KeyTable>,
    /// Zeilen der Seite „Lage der Insel“; `None` = Zeile im Pause-Menü ausgegraut
    pub isle: Option<IsleTable>,
    /// Plätze aus `Session::seats` beim letzten Update des Pause-Menüs
    pub seats: [Seat; MAX_PLAYERS],
    pub n_seats: usize,
    /// zeigt das nächste Hauptmenü (Fehler beim Verlassen)
    pub notice: Note,
    /// Versatz der Ortszeit zu UTC in Minuten für die Zeit der Spielstand-Zeilen (Standard 0; der Client setzt ihn)
    pub utc_offset_min: i64,

    /// Bilder je Welt (`data/paper.json › weltbilder`)
    pub worlds: WorldImages,
    /// gemalte Karten und Trophäen je Welt
    pub views: WorldViews,
    /// meldet, ob es ein gemaltes Bild gibt (`Library::still_has`; `None`: keins)
    pub painted: Option<Probe>,
    /// meldet, ob ein Weltbild ladbar ist (`Library::usable`; `None`: keins)
    pub usable: Option<Probe>,
    /// meldet, ob das Sheet eines Assets geladen ist (`None`: unbekannt, Bild gilt als da)
    pub has: Option<Probe>,

    /// liefert die Pads für den Tasten-Test (Standard: keine; Go: `readPads`)
    pub pads: Box<dyn PadSource>,

    /// startet den Stresstest der Seite Testing (Go: Rolle `view.StressStarter` der Session); `None`: nicht verfügbar
    pub starter: Option<Box<dyn StressStarter>>,
}

/// Eine Abfrage nach einem Asset (`usable`, `has`).
pub type Probe = Box<dyn Fn(&str) -> bool>;

/// Der gemeinsame Zustand der Screens.
pub type Shared = Rc<RefCell<Menus>>;

/// Baut den gemeinsamen Zustand: `lib` (Grafik) darf `None` sein, dann zeichnet die Pixel-Schrift; `keys` liefert die
/// Zeilen der Seite Tasten im Pause-Menü (B-807).
pub fn new_shared(lib: Option<Rc<RefCell<Library>>>, keys: Option<KeyTable>) -> Shared {
    let font: Option<Font> = match lib {
        Some(_) => None,
        None => load_font(Path::new(""), false).ok(),
    };
    let (mut usable, mut has, mut painted): (Option<Probe>, Option<Probe>, Option<Probe>) = (None, None, None);
    if let Some(l) = &lib {
        let (l1, l2, l3) = (Rc::clone(l), Rc::clone(l), Rc::clone(l));
        painted = Some(Box::new(move |a| l3.borrow().still_has(a)));
        usable = Some(Box::new(move |a| l1.borrow().usable(a)));
        has = Some(Box::new(move |a| {
            let l = l2.borrow();
            l.sheet(a, "idle").or_else(|| l.sheet(a, "stand")).is_some()
        }));
    }
    Rc::new(RefCell::new(Menus {
        paint: Painter::new(font, lib),
        keys,
        isle: None,
        seats: [Seat::default(); MAX_PLAYERS],
        n_seats: 0,
        notice: Note::default(),
        utc_offset_min: 0,
        worlds: WorldImages::from_data(),
        views: WorldViews::shared().clone(),
        painted,
        usable,
        has,
        pads: Box::new(NoPads),
        starter: None,
    }))
}

/// Liefert die Einstiege des Menüs (Go: `New`); `lib` (Grafik) darf `None` sein, dann zeichnet die Pixel-Schrift.
pub fn new(lib: Option<Rc<RefCell<Library>>>, keys: Option<KeyTable>) -> Box<dyn MenusRole> {
    Box::new(MenuSet {
        shared: new_shared(lib, keys),
    })
}

/// Wie [`new`], aber als [`MenuSet`] mit Zugriff auf die Seiten (`MenuPages`) und das Hauptmenü als eigener Typ.
pub fn new_set(lib: Option<Rc<RefCell<Library>>>, keys: Option<KeyTable>) -> MenuSet {
    MenuSet {
        shared: new_shared(lib, keys),
    }
}

/// MenuSet erfüllt `view::Menus` und `view::MenuPages` (Go: `*menus`).
pub struct MenuSet {
    shared: Shared,
}

impl MenuSet {
    /// Das Hauptmenü als eigener Typ; eine vorgemerkte Meldung (Fehler beim Verlassen) erscheint darin, einmal.
    pub fn main_screen(&mut self) -> main_screen::MainScreen {
        let mut sc = main_screen::new_main(&self.shared);
        sc.base.note = std::mem::take(&mut self.shared.borrow_mut().notice);
        sc
    }

    /// Setzt den Starter des Stresstests im gemeinsamen Zustand (B-1117); das Testing-Menü startet danach den Lauf.
    pub fn set_stress_starter(&mut self, st: Box<dyn StressStarter>) {
        self.shared.borrow_mut().set_stress_starter(st);
    }
}

impl MenusRole for MenuSet {
    fn set_stress_starter(&mut self, st: Box<dyn StressStarter>) {
        MenuSet::set_stress_starter(self, st);
    }

    fn set_isle(&mut self, t: IsleTable) {
        self.shared.borrow_mut().isle = Some(t);
    }

    fn set_ground(&mut self, g: Ground) {
        self.shared.borrow_mut().paint.ground = g;
    }

    /// Das Hauptmenü; eine vorgemerkte Meldung (Fehler beim Verlassen) erscheint darin.
    fn main(&mut self) -> Box<dyn Screen> {
        Box::new(self.main_screen())
    }

    /// Das Pause-Menü.
    fn pause(&mut self) -> Box<dyn Screen> {
        Box::new(pause::new_pause(&self.shared))
    }
}

impl MenuPages for MenuSet {
    /// Ein Untermenü für den Aufnahme-Modus: "saves", "options" (`in_game`: über der Pause), "lobby" (geführt von
    /// `by`), "keys" (Tastenbelegung), "isle" (Lage der Insel) oder "licenses"; `None` für andere Namen.
    fn page(&mut self, name: &str, in_game: bool, by: DeviceID) -> Option<Box<dyn Screen>> {
        let m = &self.shared;
        Some(match name {
            "saves" => Box::new(saves::new_saves(m)),
            "options" => Box::new(options::new_options(m, in_game)),
            "lobby" => Box::new(lobby::new_lobby(m, by)),
            "keys" => Box::new(table::new_keys(m)),
            "licenses" => Box::new(table::new_licenses(m)),
            "isle" => Box::new(table::new_isle(m, 0)),
            _ => return None,
        })
    }
}

impl Menus {
    /// Setzt die Quelle der Pads (der Client: `InputPads`, Tests: Schein-Quelle).
    pub fn set_pad_source(&mut self, p: Box<dyn PadSource>) {
        self.pads = p;
    }

    /// Setzt den Starter des Stresstests (game; Tests: Schein-Starter).
    pub fn set_stress_starter(&mut self, st: Box<dyn StressStarter>) {
        self.starter = Some(st);
    }

    /// Übernimmt die Plätze des laufenden Spiels aus der Session (ohne Listen zu halten).
    pub fn sync(&mut self, s: &dyn Session) {
        self.n_seats = 0;
        for st in s.seats() {
            if self.n_seats < MAX_PLAYERS {
                self.seats[self.n_seats] = st;
                self.n_seats += 1;
            }
        }
    }

    /// Der erste Spieler, der noch einen Platz hat (0 ohne Plätze).
    pub fn first_player(&self) -> usize {
        let first = self.seats[..self.n_seats].first();
        first.and_then(|s| usize::try_from(s.player).ok()).unwrap_or(0)
    }

    /// Liefert den Spieler des Geräts `d` aus den zuletzt übernommenen Plätzen (-1 ohne Platz).
    pub fn seat_of(&self, d: DeviceID) -> i64 {
        for st in &self.seats[..self.n_seats] {
            if st.device == d {
                return st.player;
            }
        }
        -1
    }
}
