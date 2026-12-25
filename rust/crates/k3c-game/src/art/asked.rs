//! Merkt für Tests, was das Zeichnen an alter Grafik nimmt (B-1383): angefragte Papierblätter und Rigs, Farbformen statt
//! Bildern und leere Stellen ohne gemaltes Blatt. In der gemalten Welt darf nichts davon vorkommen. Jeder Fund steht einmal da,
//! mit der Stelle, an der er zuerst kam ([`at`]). Dazu, welche Anzeigen zu sehen waren ([`show`]).

use std::cell::RefCell;
use std::collections::{BTreeMap, BTreeSet};
use std::panic::Location;

#[derive(Default)]
struct Notes {
    place: String,
    asked: BTreeMap<String, String>,
    shown: BTreeSet<&'static str>,
}

thread_local! {
    static NOTES: RefCell<Notes> = RefCell::default();
}

/// Alles Weitere fragt die Stelle `place`.
pub fn at(place: &str) {
    NOTES.with_borrow_mut(|n| place.clone_into(&mut n.place));
}

/// `what` (`gruppe/id › bewegung`) ist angefragt.
pub fn note(what: impl FnOnce() -> String) {
    NOTES.with_borrow_mut(|n| {
        let place = n.place.clone();
        n.asked.entry(what()).or_insert(place);
    });
}

/// Statt eines Bilds erscheint die Form `kind`; dabei steht die Quelldatei, die sie zeichnet.
#[track_caller]
pub fn form(kind: &str) {
    let file = Location::caller().file().replace('\\', "/");
    let file = file.rsplit_once("/src/").map_or(file.as_str(), |(_, f)| f);
    note(|| format!("Form {kind} aus {file}"));
}

/// Das Blatt `id › anim` fehlt, die Stelle bleibt leer oder bekommt eine Form.
pub fn lack(id: &str, anim: &str) {
    note(|| format!("{id} › {anim} fehlt"));
}

/// Die Funde seit dem letzten Aufruf: was → wo zuerst.
pub fn take() -> BTreeMap<String, String> {
    NOTES.with_borrow_mut(|n| std::mem::take(&mut n.asked))
}

/// Die Anzeige `what` ist im Bild.
pub fn show(what: &'static str) {
    NOTES.with_borrow_mut(|n| n.shown.insert(what));
}

/// Seit dem letzten Aufruf war genau die Anzeige `what` im Bild, keine andere darüber oder statt ihrer.
#[track_caller]
pub fn only(what: &'static str) {
    let (shown, place) = NOTES.with_borrow_mut(|n| (std::mem::take(&mut n.shown), n.place.clone()));
    assert_eq!(shown, BTreeSet::from([what]), "{place}");
}
