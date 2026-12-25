//! Einzeln geladene Bilder (B-1383): laden, zeigen, wieder freigeben, fehlende Dateien.

use k3c_platform::NullCanvas;

use super::packs::Packs;
use super::packs_testutil::{Shelfmark, grafik, need, piece};
use super::{Config, Library};

fn library(name: &str) -> (Library, NullCanvas) {
    let root = grafik(name);
    piece(&root, "weltbilder/standard");
    piece(&root, "weltbilder/kaputt");
    std::fs::remove_file(root.join("gemalt/weltbilder/kaputt/ruhe.png")).unwrap();
    let mut lib = Library::new(Config {
        font_path: "fehlt.ttf".into(),
        ..Config::default()
    })
    .unwrap();
    let mut c = NullCanvas::default();
    lib.packs = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), &mut c).unwrap();
    lib.stills.at_once = true;
    (lib, c)
}

#[test]
fn angefragtes_bild_wird_geladen_und_nach_gebrauch_freigegeben() {
    let (mut lib, mut c) = library("stills-frei");
    let id = "weltbilder/standard";
    assert!(
        lib.still_has(id) && lib.still_clip(id, "ruhe").is_none(),
        "noch nicht geladen"
    );
    lib.turn_stills(&mut c);
    assert!(lib.still(id, &mut c));
    assert!(lib.still_clip(id, "ruhe").is_some());
    lib.turn_stills(&mut c); // wurde im letzten Bild angefragt: bleibt
    assert_eq!(lib.stills_held().collect::<Vec<_>>(), [id]);
    lib.turn_stills(&mut c); // ein Bild ohne Anfrage
    assert_eq!(lib.stills_held().count(), 0, "freigegeben");
    assert!(lib.still_clip(id, "ruhe").is_none());
}

#[test]
fn fehlendes_bild_gilt_als_nicht_vorhanden() {
    let (mut lib, mut c) = library("stills-fehlt");
    assert!(!lib.still_has("weltbilder/nirgends"));
    assert!(!lib.still("weltbilder/kaputt", &mut c));
    assert!(!lib.still_has("weltbilder/kaputt"), "kaputt: der bisherige Weg gilt");
    assert_eq!(lib.stills_held().count(), 0);
}
