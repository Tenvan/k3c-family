//! Reiterblätter: der Monarch auf jedem Reittier, gemalt im Blau des ersten Spielers. Die Farbe der anderen legt das Bild beim
//! Zeichnen auf (`actors/livery.rs`), darum liegt jedes Tier nur einmal, egal wer es reitet. Geladen wird nur, was jemand reitet.

/// So beginnen die Kennungen aller Reiter; keiner ist gemeinsam, jeder kommt mit seinem Spieler.
pub(super) const RIDERS: &str = "figuren/monarch";
/// Das übliche Pferd: Menü, Startfilm und wer noch nicht mitspielt.
pub const HORSE: &str = "figuren/monarch";
/// Reittier (Katalog-ID aus data/mounts.json) → Reiterblatt.
const MOUNTS: [(&str, &str); 11] = [
    ("sengokuHorse", "figuren/monarch-rappe"),
    ("camel", "figuren/monarch-kamel"),
    ("whiteHorse", "figuren/monarch-schimmel"),
    ("unicorn", "figuren/monarch-einhorn"),
    ("pegasus", "figuren/monarch-pegasus"),
    ("stag", "figuren/monarch-hirsch"),
    ("elephant", "figuren/monarch-elefant"),
    ("wolf", "figuren/monarch-wolf"),
    ("whiteWolf", "figuren/monarch-weisser-wolf"),
    ("hellhound", "figuren/monarch-hoellenhund"),
    ("nightmare", "figuren/monarch-albtraum"),
];

/// Gemaltes Reiterblatt zum Reittier `mount`; `None`: keines.
pub fn rider_sheet(mount: &str) -> Option<&'static str> {
    MOUNTS.iter().find(|(id, _)| *id == mount).map(|(_, sheet)| *sheet)
}

/// Was mit dem Reiterblatt `sheet` lädt: Der Höllenhund zieht seine Glutspur in jede Ebene mit (`fx/painted_embers.rs`).
pub fn trail_of(sheet: &str) -> &'static [&'static str] {
    match sheet {
        "figuren/monarch-hoellenhund" => &["effekte/bodenfeuer", "effekte/glutriss"],
        _ => &[],
    }
}

/// Kommt das Blatt `id` erst, wenn es jemand braucht? Reiter, Begleiter (B-1333) und Zauber, die ein König gelernt hat; den
/// Feuerball werfen auch Feuergeister, er bleibt gemeinsam.
pub(super) fn on_demand(id: &str) -> bool {
    id.starts_with(RIDERS) || id == "figuren/begleiter" || (id.starts_with("zauber/") && id != "zauber/feuerball")
}

/// Alle Reiterblätter.
pub fn rider_sheets() -> impl Iterator<Item = &'static str> {
    std::iter::once(HORSE).chain(MOUNTS.iter().map(|(_, sheet)| *sheet))
}
