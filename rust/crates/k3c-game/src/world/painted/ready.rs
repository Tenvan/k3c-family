//! Was der Lader vor dem ersten Bild einer Ebene wissen muss: welche Stücke sie braucht und ob alle da sind.

use std::rc::Rc;

use k3c_data::painted::{Painted as Table, sheet_of};
use k3c_data::painted_tables::table;
use k3c_platform::log;

use super::lava;
use super::pieces::Pieces;
use crate::art::Painted;
use crate::art::packs::River;

/// Tabelle, nach der die Ebene in der Welt `world` gemalt wird (leer = Königswald).
pub(super) fn table_in(level: &str, world: &str) -> Result<Rc<Table>, String> {
    table(sheet_of(level, world))
}

/// Prüft, ob Tabelle und alle Stücke einer Ebene da sind, mit ihrem eigenen Fluss oder dem bisherigen; der Fehler nennt Datei und Feld oder das erste fehlende Stück.
pub fn painted_ready(level: &str, world: &str, art: &Painted) -> Result<(), String> {
    let table = table_in(level, world)?;
    let river = table.flowing().is_some_and(|own| pieces(level, &own, art).is_ok());
    if river {
        Ok(())
    } else {
        pieces(level, &table, art).map(|_| ())
    }
}

/// Die Stücke einer Ebene samt der Prüfung, ob ihr Biom mehr verlangt.
pub(super) fn pieces(level: &str, table: &Table, art: &Painted) -> Result<Pieces, String> {
    let p = Pieces::find(table, art)?;
    lava::check(level, &p.lava)?;
    Ok(p)
}

/// Tabelle und Stücke, mit denen die Ebene zeichnet: mit ihrem eigenen Fluss, und wenn dem ein Bild fehlt, mit dem bisherigen.
pub(super) fn flowing(level: &str, table: Rc<Table>, art: &Painted) -> Result<(Rc<Table>, Pieces), String> {
    if let Some(own) = table.flowing() {
        match pieces(level, &own, art) {
            Ok(p) => return Ok((Rc::new(own), p)),
            Err(e) => log::warn(
                "🤒 Eigener Fluss der Ebene fehlt, der bisherige statt dessen",
                &[("ebene", &level), ("err", &e)],
            ),
        }
    }
    pieces(level, &table, art).map(|p| (table, p))
}

/// Alle Stücke einer Ebene als `gruppe/name`, ohne ihren eigenen Fluss; mit Bindestrich am Ende sind es alle Spielarten, die so
/// beginnen.
pub fn painted_pieces(level: &str, world: &str) -> Result<Vec<String>, String> {
    table_in(level, world).map(|t| t.pieces())
}

/// Die Stücke der Ebene mit und ohne eigenen Fluss; `None`, wenn sie keinen hat oder ihre Tabelle nicht zu lesen ist.
pub fn painted_river(level: &str, world: &str) -> Option<River> {
    let table = table_in(level, world).ok()?;
    let own = table.flowing()?.pieces();
    Some(River {
        own,
        old: table.pieces(),
    })
}
