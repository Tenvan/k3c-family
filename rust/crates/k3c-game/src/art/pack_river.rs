//! Eigener Fluss im Ebenen-Paket (B-1413): Seine Bilder und das Ufer, das er ersetzt, liegen nie zugleich im Speicher.
//! Entschieden wird beim Zusammenstellen des Pakets, und noch einmal, wenn sich ein Flussblatt beim Laden als kaputt erweist.

use std::collections::BTreeSet;

use super::painted_files::Files;

/// Die Stücke einer Ebene in ihren beiden Fassungen, Namen wie bei `Book::pieces`.
#[derive(Clone, Debug, Default)]
pub struct River {
    /// mit dem eigenen Fluss
    pub own: Vec<String>,
    /// mit dem bisherigen
    pub old: Vec<String>,
}

impl River {
    /// Wählt den eigenen Fluss, wenn alle seine Stücke da sind und er nicht als kaputt gilt (`torn`), sonst den bisherigen, und
    /// streicht die Stücke des anderen aus `ids`. Liefert, was nur der eigene braucht; leer heißt: der bisherige.
    pub fn settle(&self, ids: &mut BTreeSet<String>, files: &Files, torn: bool) -> BTreeSet<String> {
        let only: Vec<String> = self.own.iter().filter(|n| !self.old.contains(n)).cloned().collect();
        let whole = only.iter().all(|n| !files.matching(std::slice::from_ref(n)).is_empty());
        let (own, old) = (files.matching(&self.own), files.matching(&self.old));
        let river: BTreeSet<String> = own.difference(&old).cloned().collect();
        if torn || !whole {
            ids.retain(|id| !river.contains(id));
            return BTreeSet::new();
        }
        ids.retain(|id| own.contains(id) || !old.contains(id));
        ids.extend(river.iter().cloned());
        river
    }
}

#[cfg(test)]
#[path = "pack_river_tests.rs"]
mod pack_river_tests;
