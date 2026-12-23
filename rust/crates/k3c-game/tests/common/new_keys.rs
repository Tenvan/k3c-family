//! B-1337: Das Tastatur-Profil `pfeile` belegt seit dem Orakel die Aktionen wie `wasd` (Leertaste, linke Hand).

/// Glyph-Schlüssel, Beschriftung und Kappe.
type Glyph<'a> = (&'a str, &'a str, &'a str);

const WIDE: &str = "icons/taste-kappe-breit";
const NARROW: &str = "icons/taste-kappe";
const NEW: [(&str, Glyph); 7] = [
    ("confirm", ("key:SPACE", "Leertaste", WIDE)),
    ("attack", ("key:E", "E", NARROW)),
    ("skill1", ("key:Q", "Q", NARROW)),
    ("skill2", ("key:R", "R", NARROW)),
    ("skill3", ("key:T", "T", NARROW)),
    ("skill4", ("key:Z", "Z", NARROW)),
    ("skillMenu", ("key:K", "K", NARROW)),
];

/// Was der Hinweis zeigen soll: die neue Taste, sonst der Stand `go` des Orakels.
pub fn want<'a>(profile: &str, action: &str, go: Glyph<'a>) -> Glyph<'a> {
    let new = NEW.iter().find(|(a, _)| profile == "pfeile" && *a == action);
    new.map_or(go, |(_, g)| *g)
}
