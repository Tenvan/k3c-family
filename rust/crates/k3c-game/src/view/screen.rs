//! Port von `native/k3c-game/view/screen.go`: Menü-Bildschirme und ihre Einstiege.

use k3c_platform::Canvas;

use super::cell::Cell;
use super::frame::{Cue, Frame};
use super::input::{DeviceID, Input};
use super::session::Session;
use super::stress::StressStarter;

/// Ebene über allen Fenster-Aufrufen für Rückfragen; Blenden liegen noch eine höher. Goldschrift zeichnet mit eigenen
/// Ausschnitten und läge sonst über allem, was auf ihrer Ebene nach ihr kommt.
pub const Z_ASK: u32 = 900;
/// Ebene der Blenden über das ganze Fenster.
pub const Z_VEIL: u32 = Z_ASK + 1;

/// StepKind sagt game, was nach `Screen::update` geschieht.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum StepKind {
    /// Screen bleibt oben
    #[default]
    Stay,
    /// `Step::next` oben auflegen (Untermenü)
    Push,
    /// obersten Screen durch `Step::next` ersetzen
    Replace,
    /// obersten Screen schließen (zurück); leerer Stapel mit aktivem Spiel = weiterspielen
    Pop,
    /// alle Screens schließen, Spiel läuft (nach Session.New, Continue oder Load)
    Play,
    /// Programm beenden (game ruft vorher Session.Close)
    Quit,
    /// B-1462: das Intro spielen (das Menü bleibt darunter liegen)
    Intro,
}

/// Step ist das Ergebnis eines `Screen::update`.
#[derive(Default)]
pub struct Step {
    pub kind: StepKind,
    /// für Push und Replace
    pub next: Option<Box<dyn Screen>>,
    /// z. B. Move, Confirm; game legt sie in den nächsten Frame
    pub cues: Vec<Cue>,
}

/// Screen ist ein Menü-Bildschirm (menu). Er bekommt die Eingabe aller Geräte, solange er oben liegt, und bedient die
/// Session selbst (Neues Spiel, Laden, Löschen …). Gezeichnet wird er nach `Layer::OVERLAY` über das ganze Fenster; im
/// Pause-Menü liegt darunter das stehende Spiel des Frames.
pub trait Screen {
    fn update(&mut self, input: &Input, s: &mut dyn Session) -> Step;
    /// `c` = Fenster-Zelle
    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell);
    /// Die Seite zeigt jede Controller-Taste nur an (Controller-Info): dann schaltet der Stick-Klick kein Vollbild um.
    fn holds_pads(&self) -> bool {
        false
    }
}

/// Eine Zeile der Seite „Lage der Insel“; `goods` = Vorrat (rechte Hälfte), sonst Insel.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct IsleRow {
    pub label: String,
    pub value: String,
    pub goods: bool,
}

/// Was eine Marke der Inselkarte zeigt.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum IsleSign {
    Castle,
    Portal,
    /// Treppe oder Ausgang
    Stairs,
    Enemy,
    /// König des Spielers `index` (0 blau, 1 weinrot); `own` = der Spieler der Seite, `down` = gefallen
    King {
        index: i64,
        own: bool,
        down: bool,
    },
}

/// Eine Marke der Inselkarte: Lage 0 bis 1 über die Breite der Stufe. Spätere liegen über früheren.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct IsleMark {
    pub sign: IsleSign,
    pub pos: f64,
}

/// Inhalt der Seite „Lage der Insel“: Zeilen und Karte.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct IslePage {
    pub rows: Vec<IsleRow>,
    pub marks: Vec<IsleMark>,
}

/// Baut die Seite für einen Spieler in einer Sprache (game: aus `hud::isle`, das `menu` nicht kennt).
pub type IsleTable = Box<dyn Fn(&Frame, usize, &str) -> IslePage>;

/// Worauf die Menüseiten liegen; game sagt es vor jedem Bild.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub enum Ground {
    /// deckender dunkler Grund über das ganze Fenster
    #[default]
    Dark,
    /// eine gemalte Welt dahinter; `rise` (0 … 1) blendet die Seite ein
    World { rise: f64 },
}

/// Menus liefert die Einstiege des Menüs: Main beim Start und nach Spielende, Pause bei Menu im Spiel. game ruft
/// `Session::pause(true)` beim Auflegen des Pause-Screens und `pause(false)`, sobald der Stapel leer ist (Pop, Play).
pub trait Menus {
    fn main(&mut self) -> Box<dyn Screen>;
    fn pause(&mut self) -> Box<dyn Screen>;
    /// Gibt dem Menü den Starter des Stresstests (game, nach dem Bau der Schleife; B-1117). Ein Menü ohne Testing-Seite
    /// ignoriert ihn.
    fn set_stress_starter(&mut self, _st: Box<dyn StressStarter>) {}
    /// Gibt der Pause die Quelle der Seite „Lage der Insel“.
    fn set_isle(&mut self, _t: IsleTable) {}
    /// Sagt den Seiten, worauf sie liegen.
    fn set_ground(&mut self, _g: Ground) {}
}

/// MenuPages ist eine optionale Rolle von Menus für den Aufnahme-Modus (--menu): `page` liefert das Untermenü `name`
/// ("saves", "options", "lobby", "keys", "licenses"; sonst `None`), `in_game` = über dem Pause-Menü, `by` = bedienendes
/// Gerät. game legt es über Main bzw. Pause auf; im Spiel führt der Weg dorthin über die Menü-Einträge.
pub trait MenuPages {
    fn page(&mut self, name: &str, in_game: bool, by: DeviceID) -> Option<Box<dyn Screen>>;
}
