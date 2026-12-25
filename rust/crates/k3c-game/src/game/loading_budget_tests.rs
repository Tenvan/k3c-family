//! AC-08: Was neben dem Spiel hochgeht, Papierblätter und gemalte Streifen zusammen, bleibt je Bild bei höchstens [`ROOM`].

use std::cell::RefCell;
use std::path::Path;
use std::time::Duration;

use k3c_platform::Frame as Batch;

use super::*;
use crate::art::packs::Packs;
use crate::art::packs_testutil::{Shelfmark, grafik, need, png};
use crate::art::{Config, Library};
use crate::game::levels::Loader;
use crate::game::levels::levels_tests::{AssetsOf, game_with};
use crate::game::{Args, LibLoader};

/// Blätter von 1000 × 1000 (knapp 4 MB) und eines, das allein über dem Budget eines Bilds liegt.
const PART: u64 = 1000 * 1000 * 4;
const OVER: u64 = 1500 * 1500 * 4;

/// Legt das Papierblatt `id` mit einer quadratischen Animation an.
fn paper(root: &Path, id: &str, side: u32) {
    let dir = root.join(id);
    std::fs::create_dir_all(&dir).unwrap();
    png(&dir.join("idle.png"), side, side);
    let text = format!(
        r#"{{"id":"{id}","rahmen":[-1,-1,2,2],"frameW":{side},"frameH":{side},"animationen":{{"idle":{{"frames":1,"fps":1,"datei":"idle.png"}}}}}}"#
    );
    std::fs::write(dir.join("manifest.json"), text).unwrap();
}

/// Ein Spiel, dessen Wald gemalt liegt, mit den Papierblättern `sheets` im Ordner.
fn game(name: &str, sheets: &[(&str, u32)], c: &mut Batch) -> (Game, Rc<RefCell<Library>>, Levels) {
    let root = grafik(name);
    sheets.iter().for_each(|(id, side)| paper(&root, id, *side));
    let mut lib = Library::new(Config {
        grafik_dir: root,
        font_path: "gibt-es-nicht.ttf".into(),
        ..Config::default()
    })
    .unwrap();
    let packs = Packs::open(
        &lib.config().grafik_dir,
        Box::new(Shelfmark::default()),
        film_need(), // was das Menü ohnehin verlangt, sonst lüde es nach
        c,
    )
    .unwrap();
    lib.painted = packs.as_ref().map(Packs::art);
    lib.packs = packs;
    let lib = Rc::new(RefCell::new(lib));
    let loader: Box<dyn Loader> = Box::new(LibLoader::new(lib.clone(), Default::default()));
    let mut g = game_with(loader, vec![Box::new(AssetsOf::of(&[]))], Args::default());
    g.film = None;
    let want = Levels::from([(
        "papier".to_string(),
        sheets.iter().map(|(id, _)| id.to_string()).collect(),
    )]);
    (g, lib, want)
}

fn pause() {
    std::thread::sleep(Duration::from_millis(5));
}

#[test]
fn papierblaetter_halten_das_budget_je_bild() {
    let c = &mut Batch::new();
    let sheets = [
        ("p/a", 1000),
        ("p/b", 1000),
        ("p/c", 1000),
        ("p/riese", 1500),
        ("p/d", 1000),
    ];
    let (mut g, lib, want) = game("budget-papier", &sheets, c);
    let ld = lib.borrow().begin_ahead(&want);
    g.load.beside.paper = Some((want, ld));
    let start = c.memory();
    let (mut before, mut alone) = (start, 0);
    for _ in 0..2000 {
        // Langsamer als das Lesen: So liegen in einem Bild auch mehrere Blätter bereit
        std::thread::sleep(Duration::from_millis(20));
        g.run_beside(c);
        let sent = c.memory() - before;
        before += sent;
        assert!(sent <= ROOM || sent == OVER, "{sent} Byte in einem Bild");
        alone += u64::from(sent == OVER);
        if g.load.beside.paper.is_none() {
            break;
        }
    }
    assert_eq!(
        (c.memory() - start, alone),
        (4 * PART + OVER, 1),
        "alles da, das große allein"
    );
}

/// Ein zu großes Blatt nimmt das ganze Bild: Die gemalte Ebene bekommt in ihm keinen Streifen.
#[test]
fn nach_einem_grossen_blatt_wartet_das_gemalte() {
    let c = &mut Batch::new();
    let (mut g, lib, want) = game("budget-summe", &[("p/riese", 1500)], c);
    let mut ld = lib.borrow().begin_ahead(&want);
    lib.borrow_mut()
        .packs
        .as_mut()
        .unwrap()
        .want(&[film_need(), need("cave")], &[]);
    c.take_strips().for_each(drop); // der Wald vom Öffnen
    // Ohne Platz lesen, bis das Blatt und die Streifen der Höhle bereitliegen; unter Last dauert das
    let before = c.memory();
    for _ in 0..12_000 {
        assert!(!ld.step_ahead(&mut lib.borrow_mut(), &mut 0, c).unwrap());
        lib.borrow_mut().run_packs(c, Some(&mut 0));
        if ld.waiting() && c.memory() > before {
            break;
        }
        pause();
    }
    assert_eq!(c.take_strips().count(), 0);
    g.load.beside.paper = Some((want, ld));
    g.run_beside(c);
    assert!(g.load.beside.paper.is_none(), "das große Blatt ist da");
    assert_eq!(c.take_strips().count(), 0, "daneben nichts Gemaltes");
    g.run_beside(c);
    let painted: u64 = c.take_strips().map(|(_, s)| s.bytes()).sum();
    assert!(painted > 0 && painted <= ROOM, "im nächsten Bild: {painted}");
}

/// Über der Hälfte des Wartenden lädt sein Ladebild (`loading_view.rs`): Es teilt sich das Bild mit seiner Ebene, damit der
/// andere Spieler flüssig weiterspielt, und erscheint trotzdem bald.
#[test]
fn ladebild_teilt_das_budget_mit_der_ebene() {
    let c = &mut Batch::new();
    let (mut g, lib, _) = game("budget-ladebild", &[], c);
    let dir = lib.borrow().config().grafik_dir.join("gemalt");
    // Beide aus drei Blättern von je 5 MiB
    big(&dir.join("weltbilder/cave"), &["hinten", "mitte", "vorn"]);
    big(&dir.join("hoehle/fels"), &["ruhe", "a", "b"]);
    let packs = Packs::open(dir.parent().unwrap(), Box::new(Shelfmark::default()), need("forest"), c);
    lib.borrow_mut().packs = packs.unwrap();
    let start = |lib: &Rc<RefCell<Library>>, c: &mut Batch| {
        let mut lib = lib.borrow_mut();
        lib.packs.as_mut().unwrap().want(&[need("forest"), need("cave")], &[]);
        lib.run_packs(c, Some(&mut 0));
        lib.still("weltbilder/cave", c);
    };
    // Beginnt, wenn von beiden das erste Blatt gelesen ist und auf Platz wartet
    let before = c.memory();
    for _ in 0..12_000 {
        start(&lib, c);
        if c.memory() - before >= 2 * BIG {
            break;
        }
        pause();
    }
    c.take_strips().for_each(drop);
    let mut both = 0;
    for _ in 0..12_000 {
        g.run_pending_load(c);
        let level: u64 = c.take_strips().map(|(_, s)| s.bytes()).sum();
        let done = lib.borrow_mut().still("weltbilder/cave", c);
        let picture: u64 = c.take_strips().map(|(_, s)| s.bytes()).sum();
        assert!(level + picture <= ROOM, "{level} + {picture} Byte in einem Bild");
        both += u32::from(level > 0 && picture > 0);
        let ready = lib
            .borrow()
            .packs
            .as_ref()
            .is_some_and(|p| p.state("cave") == Pack::Ready);
        if done && ready {
            assert!(both > 0, "keiner wartet auf den anderen");
            return;
        }
        pause();
    }
    panic!("wird nie fertig");
}

/// Ein großes Blatt samt Verkleinerungen.
const BIG: u64 = 1000 * 1000 * 4;

/// Legt ein Stück mit großen Blättern an.
fn big(dir: &Path, anims: &[&str]) {
    std::fs::create_dir_all(dir).unwrap();
    let row = |a: &&str| {
        png(&dir.join(format!("{a}.png")), 1000, 1000);
        format!(r#""{a}":{{"datei":"{a}.png","rahmen":[0,0,9,9],"frameW":1000,"frameH":1000}}"#)
    };
    let rows: Vec<String> = anims.iter().map(row).collect();
    std::fs::write(
        dir.join("manifest.json"),
        format!(r#"{{"animationen":{{{}}}}}"#, rows.join(",")),
    )
    .unwrap();
}
