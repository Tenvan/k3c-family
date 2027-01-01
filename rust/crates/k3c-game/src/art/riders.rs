//! Reiterblätter: König und Königin auf jedem Reittier, gemalt im Blau des ersten Spielers. Die Farbe der anderen legt das Bild
//! beim Zeichnen auf (`actors/livery.rs`). Geladen wird nur, was jemand reitet. Jede Welt kleidet beide anders: Das Spiel fragt
//! immer nach den Namen hier, welches Bild darunter liegt, entscheidet `pack_dress.rs` (B-1590).

use super::arms::arms_of;

/// Das übliche Pferd: Menü, Startfilm und wer noch nicht mitspielt.
pub const HORSE: &str = "figuren/monarch";
/// Dasselbe Pferd mit der Königin.
pub const QUEEN: &str = "figuren/monarchin";
/// Reittier (Katalog-ID aus data/mounts.json) → Reiterblätter von König und Königin.
const MOUNTS: [(&str, [&str; 2]); 11] = [
    ("sengokuHorse", ["figuren/monarch-rappe", "figuren/monarchin-rappe"]),
    ("camel", ["figuren/monarch-kamel", "figuren/monarchin-kamel"]),
    ("whiteHorse", ["figuren/monarch-schimmel", "figuren/monarchin-schimmel"]),
    ("unicorn", ["figuren/monarch-einhorn", "figuren/monarchin-einhorn"]),
    ("pegasus", ["figuren/monarch-pegasus", "figuren/monarchin-pegasus"]),
    ("stag", ["figuren/monarch-hirsch", "figuren/monarchin-hirsch"]),
    ("elephant", ["figuren/monarch-elefant", "figuren/monarchin-elefant"]),
    ("wolf", ["figuren/monarch-wolf", "figuren/monarchin-wolf"]),
    (
        "whiteWolf",
        ["figuren/monarch-weisser-wolf", "figuren/monarchin-weisser-wolf"],
    ),
    (
        "hellhound",
        ["figuren/monarch-hoellenhund", "figuren/monarchin-hoellenhund"],
    ),
    ("nightmare", ["figuren/monarch-albtraum", "figuren/monarchin-albtraum"]),
];

/// Wer auf dem Tier sitzt (B-1589).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Monarch {
    King,
    Queen,
}

impl Monarch {
    /// Der Monarch des Spielers auf Platz `index`: erst der König, dann die Königin; mit `queen_first` andersherum.
    pub fn of(index: i64, queen_first: bool) -> Monarch {
        if (index % 2 != 0) == queen_first {
            Monarch::King
        } else {
            Monarch::Queen
        }
    }

    /// Sein Blatt auf dem üblichen Pferd.
    pub fn horse(self) -> &'static str {
        match self {
            Monarch::King => HORSE,
            Monarch::Queen => QUEEN,
        }
    }

    /// Sein gemaltes Blatt zum Reittier `mount`; `None`: keines.
    pub fn sheet(self, mount: &str) -> Option<&'static str> {
        let (_, sheets) = MOUNTS.iter().find(|(id, _)| *id == mount)?;
        Some(sheets[usize::from(self == Monarch::Queen)])
    }

    /// Wen das Reiterblatt `sheet` zeigt.
    pub fn on(sheet: &str) -> Monarch {
        if sheet.starts_with(QUEEN) {
            Monarch::Queen
        } else {
            Monarch::King
        }
    }
}

/// Was mit dem Reiterblatt `sheet` lädt: der gehobene Arm seines Monarchen, und der Höllenhund zieht seine Glutspur in jede Ebene
/// mit (`fx/painted_embers.rs`).
pub fn trail_of(sheet: &str) -> impl Iterator<Item = &'static str> + use<> {
    let embers: &[&'static str] = if sheet.ends_with("-hoellenhund") {
        &["effekte/bodenfeuer", "effekte/glutriss"]
    } else {
        &[]
    };
    std::iter::once(arms_of(sheet)).chain(embers.iter().copied())
}

/// Ob `id` einen Monarchen oder seinen Arm zeigt, in welcher Welt auch immer; keiner ist gemeinsam, jeder kommt mit seinem Spieler.
pub(super) fn of_monarch(id: &str) -> bool {
    let parts = id.strip_prefix("figuren/").into_iter().flat_map(|n| n.split('-'));
    parts
        .into_iter()
        .any(|p| matches!(p, "monarch" | "monarchin" | "gesten"))
}

/// Kommt das Blatt `id` erst, wenn es jemand braucht? Monarchen, Begleiter (B-1333) und Zauber, die ein König gelernt hat; den
/// Feuerball werfen auch Feuergeister, er bleibt gemeinsam.
pub(super) fn on_demand(id: &str) -> bool {
    of_monarch(id) || id == "figuren/begleiter" || (id.starts_with("zauber/") && id != "zauber/feuerball")
}

/// Alle Reiterblätter.
pub fn rider_sheets() -> impl Iterator<Item = &'static str> {
    [HORSE, QUEEN]
        .into_iter()
        .chain(MOUNTS.iter().flat_map(|(_, sheets)| *sheets))
}

#[cfg(test)]
#[path = "riders_tests.rs"]
mod riders_tests;
