//! Tabellen der gemalten Ebenen, je Faden einmal gelesen. Hier fragen Welt und Gegenstände, was eine Ebene selbst malt.

use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

use crate::Source;
use crate::painted::{Painted, file, load};

type Loaded = Result<Rc<Painted>, String>;

thread_local! {
    static TABLES: RefCell<BTreeMap<String, Loaded>> = const { RefCell::new(BTreeMap::new()) };
}

fn read(level: &str) -> Loaded {
    let raw = Source::from_env().read(&file(level)).map_err(|e| e.to_string())?;
    load(level, &raw).map(Rc::new).map_err(|e| e.to_string())
}

/// Fragt die Tabelle einer Ebene, ohne sie zu kopieren (läuft je Bild, darf nichts anlegen).
fn ask<R>(level: &str, f: impl FnOnce(&Loaded) -> R) -> R {
    TABLES.with_borrow_mut(|t| {
        if let Some(l) = t.get(level) {
            return f(l);
        }
        f(t.entry(level.to_string()).or_insert_with(|| read(level)))
    })
}

/// Tabelle der Ebene; der Fehler nennt Datei und Feld.
pub fn table(level: &str) -> Loaded {
    ask(level, Loaded::clone)
}

/// Führt `f` auf diesem Faden mit einer anderen Tabelle der Ebene aus (Tests, wie `look::with_profile`).
pub fn with_table<R>(level: &str, table: Loaded, f: impl FnOnce() -> R) -> R {
    let old = TABLES.with_borrow_mut(|t| t.insert(level.to_string(), table));
    let r = f();
    TABLES.with_borrow_mut(|t| match old {
        Some(o) => t.insert(level.to_string(), o),
        None => t.remove(level),
    });
    r
}

/// Ob die gemalte Ebene die Bäume der Simulation selbst zeichnet; sonst bleiben sie Objekte (Wurzeln der Höhle).
pub fn paints_trees(level: &str) -> bool {
    ask(level, |l| l.as_ref().is_ok_and(|t| t.trees))
}

/// Ob die gemalte Ebene ihre Decke selbst zeichnet, samt Tropfsteinen und Stützbalken.
pub fn paints_ceiling(level: &str) -> bool {
    ask(level, |l| l.as_ref().is_ok_and(|t| t.ceiling))
}
