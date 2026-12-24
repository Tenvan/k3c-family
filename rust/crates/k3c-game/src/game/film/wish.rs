//! Der Schalter `--film`: ob Startfilm und Kulisse laufen.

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
            _ => FilmWish::Unknown,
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
            FilmWish::Off | FilmWish::Unknown => false,
            FilmWish::Auto => {
                let bare = !a.scene.direct() && a.scene.menu.is_empty() && !a.flow && !a.script;
                bare && a.shots.is_empty() && a.measure.seconds <= 0.0
            }
        }
    }
}
