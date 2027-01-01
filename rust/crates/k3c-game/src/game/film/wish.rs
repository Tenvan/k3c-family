//! Der Schalter `--film`: ob Startfilm und Kulisse laufen.

use super::tales;
use crate::game::Args;

/// Wunsch aus den Schaltern.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum FilmWish {
    /// ohne Angabe: Film und Kulisse beim gewöhnlichen Start im Fenster, sonst nichts
    #[default]
    Auto,
    /// `an`: auch in der Aufnahme (`--shots`)
    On,
    /// `kulisse`: gleich die Landschaft hinter dem Menü
    Backdrop,
    /// ID einer Welt mit eigenem Intro: startet dort ein neues Spiel samt Intro, auch in der Aufnahme
    World(&'static str),
    /// `aus`
    Off,
    /// ein anderes Wort (die Prüfung der Schalter lehnt es ab)
    Unknown,
}

impl FilmWish {
    pub fn parse(s: &str) -> FilmWish {
        match s {
            "" => FilmWish::Auto,
            "an" => FilmWish::On,
            "kulisse" => FilmWish::Backdrop,
            "aus" => FilmWish::Off,
            id => tales::of(id).map_or(FilmWish::Unknown, |t| FilmWish::World(t.world)),
        }
    }

    /// Ausdrücklich gewünscht: Eine Aufnahme startet dann kein Spiel.
    pub fn asked(self) -> bool {
        matches!(self, FilmWish::On | FilmWish::Backdrop)
    }

    /// Beginnt mit dem Film, nicht gleich mit der Kulisse.
    pub fn trailer(self) -> bool {
        self != FilmWish::Backdrop
    }

    /// Ob mit den Schaltern `a` ein Film läuft.
    pub fn plays(self, a: &Args) -> bool {
        match self {
            FilmWish::On | FilmWish::Backdrop => true,
            FilmWish::Off | FilmWish::Unknown | FilmWish::World(_) => false,
            FilmWish::Auto => ordinary(a),
        }
    }

    /// Welt, deren Intro ausdrücklich gewünscht ist.
    pub fn world(self) -> Option<&'static str> {
        match self {
            FilmWish::World(id) => Some(id),
            _ => None,
        }
    }

    /// Ob mit den Schaltern `a` vor einem neuen Spiel das Intro seiner Welt läuft.
    pub fn tells(self, a: &Args) -> bool {
        match self {
            FilmWish::World(_) => true,
            FilmWish::Off | FilmWish::Unknown => false,
            _ => ordinary(a),
        }
    }
}

/// Der gewöhnliche Start im Fenster: ohne Szene, Folge, Aufnahme und Messung.
fn ordinary(a: &Args) -> bool {
    let bare = !a.scene.direct() && a.scene.menu.is_empty() && !a.flow && !a.script;
    bare && a.shots.is_empty() && a.measure.seconds <= 0.0
}
