//! NW8.3: Das Paket der Seekarte lädt nur auf Anfrage, gehört zu keiner Ebene und wird danach frei.

use k3c_platform::{Canvas, Frame};

use super::KEEP;
use crate::art::packs::{Packs, ROOM};
use crate::art::packs_testutil::{SHEET, Shelfmark, grafik, need, piece_from};
use crate::art::{Config, Library};

#[test]
fn laedt_auf_anfrage_und_wird_danach_frei() {
    let root = grafik("chartpack");
    piece_from(&root, "seekarte/meer", "seachart");
    piece_from(&root, "seekarte/insel-oase", "seachart");
    let c = &mut Frame::new();
    let mut lib = Library::new(Config::default()).expect("Bibliothek");
    lib.packs = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c).expect("Pakete");
    let base = c.memory();
    lib.stills.at_once = false;
    assert!(!lib.stills.chart.held(), "ohne Anfrage liegt nichts von der Karte");
    let mut frames = 0;
    while !lib.chart_request(c) {
        lib.turn_stills(c);
        std::thread::sleep(std::time::Duration::from_millis(2));
        frames += 1;
        assert!(frames < 2000, "lädt nicht fertig");
    }
    assert_eq!(c.memory() - base, 2 * SHEET);
    assert!(lib.stills.chart.clip("seekarte/meer", "ruhe").is_some());
    for _ in 0..KEEP {
        lib.turn_stills(c);
    }
    assert!(lib.stills.chart.ready(), "kurz ohne Anfrage bleibt es");
    lib.turn_stills(c);
    assert!(!lib.stills.chart.held());
    assert_eq!(c.memory(), base);
}

/// Die Karte lädt aus dem Budget des Aufrufers: ohne Rest nichts, sonst bleibt der Rest übrig.
#[test]
fn laedt_aus_dem_budget_des_aufrufers() {
    let root = grafik("chartpack-budget");
    piece_from(&root, "seekarte/meer", "seachart");
    let c = &mut Frame::new();
    let mut lib = Library::new(Config::default()).expect("Bibliothek");
    lib.packs = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c).expect("Pakete");
    lib.stills.at_once = false;
    c.take_strips().for_each(drop); // der Wald vom Öffnen
    for _ in 0..50 {
        lib.turn_stills(c);
        let mut room = 0;
        assert!(!lib.chart_share(c, &mut room));
        lib.chart_request(c); // spätere Anfragen des Bilds haben auch nur den Rest
        std::thread::sleep(std::time::Duration::from_millis(2));
    }
    assert_eq!(c.take_strips().count(), 0, "ohne Rest wird nichts hochgeladen");
    let mut left = ROOM;
    for _ in 0..2000 {
        lib.turn_stills(c);
        left = ROOM;
        if lib.chart_share(c, &mut left) {
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(2));
    }
    let sent: u64 = c.take_strips().map(|(_, s)| s.bytes()).sum();
    assert!(lib.stills.chart.ready() && sent > 0);
    assert_eq!(left, ROOM - sent);
}
