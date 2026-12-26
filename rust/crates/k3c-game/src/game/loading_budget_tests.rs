//! AC-08: Was neben dem Spiel hochgeht, Ebenen und Ladebild zusammen, bleibt je Bild bei höchstens [`ROOM`].

use std::cell::RefCell;
use std::path::Path;
use std::time::Duration;

use k3c_platform::Frame as Batch;

use super::*;
use crate::art::Library;
use crate::art::packs::Packs;
use crate::art::packs_testutil::{Shelfmark, grafik, need, png};
use crate::game::Args;
use crate::game::levels::levels_tests::{game_with, painted};

fn pause() {
    std::thread::sleep(Duration::from_millis(5));
}

/// Über der Hälfte des Wartenden lädt sein Ladebild (`loading_view.rs`): Es teilt sich das Bild mit seiner Ebene, damit der
/// andere Spieler flüssig weiterspielt, und erscheint trotzdem bald.
#[test]
fn ladebild_teilt_das_budget_mit_der_ebene() {
    let c = &mut Batch::new();
    // Der Wald liegt schon, wie ihn das Menü verlangt, sonst lüde es ihn nach
    let lib = painted(grafik("budget-ladebild"), film_need(), c);
    let mut g = game_with(Some(Rc::clone(&lib)), Args::default());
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
