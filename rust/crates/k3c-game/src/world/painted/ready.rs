//! Was der Lader vor dem ersten Bild einer Ebene wissen muss: welche Stücke sie braucht und ob alle da sind.

use k3c_data::painted::Painted as Table;
use k3c_data::painted_tables::table;

use super::lava;
use super::pieces::Pieces;
use crate::art::Painted;

/// Prüft, ob Tabelle und alle Stücke einer Ebene da sind; der Fehler nennt Datei und Feld oder das erste fehlende Stück.
pub fn painted_ready(level: &str, art: &Painted) -> Result<(), String> {
    pieces(level, &*table(level)?, art).map(|_| ())
}

/// Die Stücke einer Ebene samt der Prüfung, ob ihr Biom mehr verlangt.
pub(super) fn pieces(level: &str, table: &Table, art: &Painted) -> Result<Pieces, String> {
    let p = Pieces::find(table, art)?;
    lava::check(level, &p.lava)?;
    Ok(p)
}

/// Alle Stücke einer Ebene als `gruppe/name`; mit Bindestrich am Ende sind es alle Spielarten, die so beginnen.
pub fn painted_pieces(level: &str) -> Result<Vec<String>, String> {
    table(level).map(|t| t.pieces())
}
