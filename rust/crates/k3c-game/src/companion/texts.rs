//! Texte des Moduls, deutsch und englisch.

use crate::view::settings::LANGUAGE_ENGLISH;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Text {
    /// Name eines Spielers; `{n}` = seine Nummer
    Player,
    /// Wechsel während der Wartezeit
    Wait,
    /// Wechsel ohne zweiten Monarchen
    Alone,
    /// freier Controller: als Begleiter, als zweiter Monarch
    AsCompanion,
    AsMonarch,
}

pub fn tr(lang: &str, t: Text) -> &'static str {
    let (de, en) = match t {
        Text::Player => ("Spieler {n}", "Player {n}"),
        Text::Wait => ("Wechsel braucht noch einen Moment", "Switch not ready yet"),
        Text::Alone => ("Kein zweiter Monarch im Spiel", "No second monarch in the game"),
        Text::AsCompanion => ("als Begleiter mitspielen", "join as a companion"),
        Text::AsMonarch => ("als zweiter Monarch", "join as second monarch"),
    };
    if lang == LANGUAGE_ENGLISH { en } else { de }
}
