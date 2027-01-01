//! Musik-Zustände und Übergangstabelle (Port von `native/k3c-game/audio/music.go`, seit B-1338 mit Morgen, Warnung und
//! Entwarnung). Das Blenden selbst macht `deck`.
//!
//! Ablauf eines Angriffs: Die Warnung setzt sofort ein, der leise Kampf folgt nach sechs Takten Musik im selben Puls, beim
//! Tod des letzten Gegners löst die Entwarnung die Spannung und führt in das Stück der Tageszeit zurück.

use super::danger::Danger;
use super::deck::Change;
use super::tuning::Times;
use crate::view::frame::Tone;

/// Takt von Listen (game.TPS, 30 Hz; `game` ist nach der Importregel nicht erreichbar).
pub const TPS: i64 = 30;

/// Ein Musikzustand; `None` = noch keiner bzw. Lücke. Die Reihenfolge indiziert `MUSIC_SLOTS`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum MusicState {
    #[default]
    None,
    Dawn,
    Day,
    Dusk,
    Night,
    /// Ein Angriff kommt, die Gegner sind noch nicht zu sehen.
    Warning,
    Battle,
    /// Der letzte Gegner ist gefallen.
    Clear,
    Depth,
    Boss,
    Lobby,
    Defeat,
    Ending,
    /// Das Fest nach dem Sieg über den Endboss (RU62.13): ersetzt Tages- und Nachtmusik bis zur Abfahrt.
    Festival,
}

/// Bildet jeden Zustand (Index = `MusicState as usize`) auf genau einen Musik-Slot ab. Unter Tage und beim Fest wählt der
/// Planer das Stück der Ebene (`depths::LEVELS`) bzw. der Welt; hier steht der Rückfall.
pub const MUSIC_SLOTS: [&str; 14] = [
    "",
    "music:morgen",
    "music:tag",
    "music:abend",
    "music:nacht",
    "music:warnung",
    "music:kampf",
    "music:entwarnung",
    "music:tiefe:cave",
    "music:boss",
    "music:lobby",
    "music:niederlage",
    "music:ende",
    "music:fest",
];

/// `festival_slot`: das Festmusik-Stück der Welt, über den Himmels-Effekt gewählt (`music:fest:<welt>`); unbekannter Effekt
/// und Welt ohne eigenes Stück: der Rückfall `music:fest` (RU62.13, data/sounds.json).
pub fn festival_slot(effect: &str) -> &'static str {
    match effect {
        "lanterns" => "music:fest:sengoku",
        "torches" => "music:fest:nil",
        _ => "music:fest",
    }
}

impl MusicState {
    /// Der Musik-Slot des Zustands ("" für `None`).
    pub fn slot(self) -> &'static str {
        MUSIC_SLOTS[self as usize]
    }

    /// Dauer eines einmaligen Stücks in Sekunden; `None` = Schleife.
    pub fn length(self, times: &Times) -> Option<f64> {
        match self {
            MusicState::Warning => Some(times.warning_length),
            MusicState::Clear => Some(times.clear_length),
            _ => None,
        }
    }

    /// Ob das Stück nur vom Ort und der Tageszeit abhängt.
    pub fn calm(self) -> bool {
        use MusicState::{Dawn, Day, Depth, Dusk, Night};
        matches!(self, Dawn | Day | Dusk | Night | Depth)
    }

    /// Ob gerade Gefahr klingt.
    pub fn tense(self) -> bool {
        matches!(self, MusicState::Warning | MusicState::Battle | MusicState::Boss)
    }
}

/// Auszug, den der Automat braucht. `victory` setzt das Spiel bisher nie; der Automat kennt es, damit die Priorität
/// vollständig bleibt.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct MusicView<'a> {
    pub lobby: bool,
    pub phase: &'a str,
    pub danger: Danger,
    /// Gegner sind schon im Bild: für eine Warnung ist es zu spät
    pub sighted: bool,
    /// die Gefahr endete, weil kein Gegner mehr übrig ist (nicht, weil die Spieler weggeritten sind)
    pub cleared: bool,
    pub depth: i64,
    /// Biom der Stufe, deren Tiefe gilt
    pub biome: &'a str,
    /// ein lebender Boss ist im Bild
    pub boss: bool,
    pub victory: bool,
    /// der Startfilm statt eines Spiels: Das Horn klingt auch zu Gegnern im Bild
    pub film: bool,
    /// Vorgabe des Startfilms
    pub tone: Tone,
    /// Himmels-Effekt des laufenden Fests (`lanterns`, `torches`), "" ohne Fest (RU62.13)
    pub festival: &'a str,
}

/// Zustands-Automat. Priorität: Lobby > Niederlage > Sieg > Fest > Boss > Gefahr > Entwarnung > Tiefe > Tageszeit;
/// Niederlage (`castle_fallen`) und Sieg bleiben, bis die Lobby wieder läuft. `since` = Sekunden im Zustand `prev`. Eine
/// unbekannte Phase ist eine Lücke (Stille).
pub fn next_music_state(
    (prev, since): (MusicState, f64),
    v: &MusicView<'_>,
    castle_fallen: bool,
    times: &Times,
) -> MusicState {
    if v.lobby {
        return MusicState::Lobby;
    }
    if prev == MusicState::Defeat || castle_fallen {
        return MusicState::Defeat;
    }
    if prev == MusicState::Ending || v.victory {
        return MusicState::Ending;
    }
    if !v.festival.is_empty() {
        return MusicState::Festival;
    }
    if v.boss {
        return MusicState::Boss;
    }
    if v.danger != Danger::None {
        return in_danger((prev, since), v, times);
    }
    if (prev.tense() && v.cleared) || (prev == MusicState::Clear && since < times.back_after) {
        return MusicState::Clear;
    }
    calm(v)
}

/// Warnung oder Kampf: Das Horn kündigt nur Angriffe an, eine Wache am Weg bringt gleich den leisen Kampf. Wer vom Boss
/// wegreitet oder nach ihm noch seine Helfer vor sich hat, steht schon im Kampf und hört kein neues Horn.
fn in_danger((prev, since): (MusicState, f64), v: &MusicView<'_>, times: &Times) -> MusicState {
    match prev {
        MusicState::Warning if since < times.battle_after => MusicState::Warning,
        MusicState::Warning | MusicState::Battle | MusicState::Boss => MusicState::Battle,
        _ if v.danger == Danger::Attack && (v.film || !v.sighted) => MusicState::Warning,
        _ => MusicState::Battle,
    }
}

fn calm(v: &MusicView<'_>) -> MusicState {
    if v.depth > 0 {
        return MusicState::Depth;
    }
    time_of_day(v.phase)
}

/// Das Stück der Tageszeit; eine unbekannte Phase ist eine Lücke.
pub fn time_of_day(phase: &str) -> MusicState {
    match phase {
        "dawn" => MusicState::Dawn,
        "day" => MusicState::Day,
        "dusk" => MusicState::Dusk,
        "night" => MusicState::Night,
        _ => MusicState::None,
    }
}

/// Die Zeiten des Wechsels von `from` nach `to`.
pub fn change(from: MusicState, to: MusicState, times: &Times) -> Change {
    use MusicState::{Battle, Boss, Clear, Defeat, Lobby, None, Warning};
    match (from, to) {
        (None, _) => times.first,
        (_, Warning) => times.warning,
        // Der Kampf schleicht sich unter die Warnung, sie klingt zu Ende.
        (Warning, Battle) => Change {
            out: f64::INFINITY,
            ..times.battle
        },
        (_, Battle | Boss) => times.battle,
        (_, Clear) => times.clear,
        (Clear, _) => times.back,
        (_, Defeat) => times.defeat,
        (Warning | Battle | Boss | Lobby, _) | (_, Lobby) => times.menu,
        _ => times.daytime,
    }
}

/// Der laufende Musikzustand mit seiner Dauer.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Score {
    pub state: MusicState,
    /// Takte im Zustand
    age: i64,
}

impl Score {
    /// Rechnet den Zustand des nächsten Takts und liefert den vorigen.
    #[allow(clippy::cast_precision_loss)]
    pub fn step(&mut self, v: &MusicView<'_>, castle_fallen: bool, times: &Times) -> MusicState {
        let prev = self.state;
        self.age += 1;
        let since = self.age as f64 / TPS as f64;
        self.state = match v.tone {
            Tone::World | Tone::Feast => next_music_state((prev, since), v, castle_fallen, times),
            Tone::Duel => MusicState::Battle,
            Tone::Boss => MusicState::Boss,
            // Die Musik des Menüs läuft schon unter dem Titel an
            Tone::Ending if prev.tense() || (prev == MusicState::Clear && since < times.back_after) => {
                MusicState::Clear
            }
            Tone::Ending => MusicState::Lobby,
        };
        if self.state != prev {
            self.age = 0;
        }
        prev
    }
}
