//! Welche gemalten Blätter die Effekte und das Wetter brauchen. Liegt hier, weil `fx` sie zeichnet und `world` wissen muss,
//! ob seine eigenen Linien entfallen (die Fachmodule kennen einander nicht).

use std::rc::Rc;

use k3c_platform::Canvas;

use super::{Library, Painted};

/// Blätter, ohne die ein Effekt unsichtbar bliebe. Fehlt eines, zeigt die Stufe alle Effekte im Papierschnitt; Zauber
/// (`spells`) prüfen ihre Blätter selbst.
pub const NEEDED: [(&str, &str); 16] = [
    ("effekte/schein", "idle"),
    ("effekte/lichtfunke", "idle"),
    ("effekte/kein-ziel", "idle"),
    ("effekte/schwung", "idle"),
    ("effekte/balken", "rahmen"),
    ("effekte/bodenring", "idle"),
    ("effekte/funken", "schlag-1"),
    ("effekte/funken", "schlag-2"),
    ("effekte/sturz", "idle"),
    ("effekte/baustaub", "idle"),
    ("effekte/baufertig", "idle"),
    ("effekte/muenzglanz", "idle"),
    ("effekte/pfeil", "idle"),
    ("effekte/goblinpfeil", "idle"),
    ("effekte/splitter", "idle"),
    ("icons/muenze", "idle"),
];

/// Das erste fehlende Blatt der Effekte.
pub fn missing(art: &Painted) -> Option<&'static str> {
    NEEDED
        .iter()
        .find(|(id, a)| art.clip(id, a).is_none())
        .map(|(id, _)| *id)
}

/// Die gemalte Grafik der Stufe `level`, wenn sie samt allen Effekten geladen ist (`None`: Papierschnitt).
pub fn art_for(lib: &Library, level: &str) -> Option<Rc<Painted>> {
    lib.painted_level(level).filter(|a| missing(a).is_none())
}

/// Blätter von Flut und Taifun; fehlt eines, bleibt es bei Linien und Flächen.
pub const SHEETS: [(&str, &str); 6] = [
    ("effekte/flut-welle", "vorn"),
    ("effekte/flut-welle", "hinten"),
    ("effekte/flut-gischt", "idle"),
    ("effekte/regen-striche", "nah"),
    ("effekte/regen-striche", "fern"),
    ("effekte/wind-striche", "idle"),
];

/// Ob alle Blätter von Flut und Taifun geladen sind.
pub fn complete(art: &Painted) -> bool {
    SHEETS.iter().all(|(id, anim)| art.clip(id, anim).is_some())
}

/// Ob `fx` das Wetter dieser Ebene gemalt zeigt (dieselbe Bedingung wie für die Effekte).
pub fn covers(lib: &Library, level: &str, dst: &dyn Canvas) -> bool {
    dst.can_paint() && art_for(lib, level).is_some_and(|a| complete(&a))
}
