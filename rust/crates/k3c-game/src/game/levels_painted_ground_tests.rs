//! NW8.4: Die Blätter eines Endboss-Gebiets gehören nur zum Paket der Stufe mit Bau und werden beim Verlassen frei.

use std::collections::BTreeSet;

use k3c_platform::{Canvas, Frame};

use super::*;
use crate::art::packs::{IDLE, Packs};
use crate::art::packs_testutil::{SHEET, grafik, need, piece_from};

/// Der echte Planer; die Prüfung der Ebene entfällt, die kleine Welt hat nur die Gebiete.
struct OnlyPieces(Planner);

impl Book for OnlyPieces {
    fn pieces(&self, need: &Need) -> Result<Vec<String>, String> {
        self.0.pieces(need)
    }

    fn check(&self, _level: &str, _art: &Painted) -> Result<(), String> {
        Ok(())
    }
}

fn with_lair(level: &str) -> Need {
    Need {
        lair: Lair::Usual,
        ..need(level)
    }
}

fn ground(planner: &Planner, n: &Need) -> BTreeSet<String> {
    let ids = planner.pieces(n).unwrap().into_iter();
    ids.filter(|id| id.starts_with("bossplatz/")).collect()
}

#[test]
fn nur_die_stufe_mit_bau_nennt_ihr_gebiet() {
    let planner = Planner::open().unwrap();
    for level in ["forest", "cave", "mine", "ironhold", "crystal"] {
        assert!(ground(&planner, &need(level)).is_empty(), "{level}: ohne Bau");
        let own: BTreeSet<String> = boss_ground::sheets(level).collect();
        assert!(own.len() >= 7, "{level}: {}", own.len());
        assert_eq!(ground(&planner, &with_lair(level)), own, "{level}: genau seine");
    }
}

#[test]
fn gebiet_laedt_mit_dem_bau_und_wird_frei() {
    let root = grafik("bossplatz-pakete"); // bringt ein gemeinsames Stück mit
    for level in ["forest", "cave"] {
        for id in boss_ground::sheets(level) {
            piece_from(&root, &id, &format!("bossground-{level}"));
        }
    }
    let c = &mut Frame::new();
    let book = Box::new(OnlyPieces(Planner::open().unwrap()));
    let mut p = Packs::open(&root, book, need("forest"), c).unwrap().expect("Ordner da");
    let shared = c.memory();
    assert_eq!(shared, SHEET, "ohne Bau lädt nichts vom Gebiet");
    p.want(&[with_lair("forest")], &[]);
    p.run(c, None);
    let own: BTreeSet<String> = boss_ground::sheets("forest").collect();
    assert_eq!(
        c.memory() - shared,
        own.len() as u64 * SHEET,
        "genau das Gebiet des Walds"
    );
    assert!(own.iter().all(|id| p.art().clip(id, "ruhe").is_some()));
    for _ in 0..IDLE {
        p.want(&[need("cave")], &[]);
        p.run(c, None);
    }
    assert_eq!(c.memory(), shared, "nach dem Verlassen frei");
}

/// Der Film stellt seinen Häuptling in eine Lichtung weit weg vom Ort des Baus: Das Gebiet stünde nicht dahinter, also lädt
/// es nicht.
#[test]
fn startfilm_laedt_den_haeuptling_ohne_sein_gebiet() {
    let planner = Planner::open().unwrap();
    let need = k3c_data::look::with_profile("k2c", crate::game::loading::beside::film_need).expect("Film");
    let ids = planner.pieces(&need).unwrap();
    assert!(ids.iter().any(|id| id == "bosse/wald-haeuptling"), "{ids:?}");
    assert!(ground(&planner, &need).is_empty());
}
