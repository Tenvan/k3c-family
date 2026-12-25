//! Reiter in den Paketen: nur gerittene Farben, das alte Bild bis das neue liegt, kaputte Blätter.

use std::path::{Path, PathBuf};

use k3c_platform::{Canvas, Frame};

use crate::art::packs::{IDLE, Pack, Packs};
use crate::art::packs_testutil::{SHEET, Shelfmark, grafik, need, rider};
use crate::art::painted_files::Files;
use crate::art::riders::{HOME, HORSE, Rider};

const CAMEL: &str = "figuren/monarch-kamel";
/// Farbe ganz, Normalen und Glut in halber Auflösung.
const COLOR: u64 = SHEET;
const LIGHT: u64 = 2 * SHEET * 5 / 21;

fn stable(name: &str) -> PathBuf {
    let root = grafik(name);
    rider(&root, HORSE);
    rider(&root, CAMEL);
    root
}

fn open(root: &Path, c: &mut Frame) -> Packs {
    let packs = Packs::open(root, Box::new(Shelfmark::default()), need("forest"), c);
    packs.unwrap().expect("Ordner da")
}

/// Meldet `n` Takte lang dieselben Reiter und lädt je Takt höchstens `room` Byte.
fn ticks(p: &mut Packs, c: &mut Frame, n: u32, riders: &[Rider], room: Option<u64>) {
    for _ in 0..n {
        p.ride(riders);
        p.want(&[need("forest")], &[]);
        p.run(c, room.as_ref().map(|r| *r).as_mut());
    }
}

fn camel(second: bool) -> Rider {
    Rider { sheet: CAMEL, second }
}

#[test]
fn am_anfang_liegt_das_pferd_in_beiden_farben_und_kein_anderes() {
    let c = &mut Frame::new();
    let p = open(&stable("reiter-anfang"), c);
    let without = 4 * SHEET;
    assert_eq!(c.memory(), without + 2 * COLOR + LIGHT);
    let art = p.art();
    assert!(HOME.iter().all(|r| art.has_rider(r.sheet, r.second)) && p.seated(&HOME));
    assert!(!art.has_rider(CAMEL, false) && !art.has_rider(CAMEL, true));
    let clip = |anim| *art.clip(HORSE, anim).unwrap();
    assert_ne!(clip("hieb").tex, clip("hieb@spieler2").tex);
    assert!(clip("hieb").glow.is_some() && clip("hieb").glow == clip("hieb@spieler2").glow);
    assert_eq!(art.hit(HORSE, "hieb"), Some(0.5));
}

/// Spieler 2 steigt um: nur seine Farbe lädt, sein altes Bild bleibt, bis das neue ganz liegt, und noch die Frist danach.
#[test]
fn umsteigen_laedt_eine_farbe_und_behaelt_das_alte_bild() {
    let c = &mut Frame::new();
    let mut p = open(&stable("reiter-umsteigen"), c);
    let before = c.memory();
    let now = [HOME[0], camel(true)];
    let mut frames = 0;
    while !p.seated(&now) {
        ticks(&mut p, c, 1, &now, Some(4096));
        let art = p.art();
        assert_eq!(art.has_rider(CAMEL, true), p.seated(&now), "erscheint erst ganz");
        assert!(art.has_rider(HORSE, true), "das alte Bild liegt noch");
        assert_eq!(p.state("forest"), Pack::Ready, "die Ebene bleibt im Bild");
        frames += 1;
        assert!(frames < IDLE, "wird nie fertig");
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    assert!(frames > 3, "häppchenweise");
    assert_eq!(c.memory(), before + COLOR + LIGHT);
    assert!(!p.art().has_rider(CAMEL, false), "Spieler 1 reitet es nicht");
    assert!(
        p.art().clip(CAMEL, "hieb").is_some(),
        "Maße der Bewegung stehen trotzdem fest"
    );
    ticks(&mut p, c, IDLE, &now, None);
    assert!(!p.art().has_rider(HORSE, true) && p.art().has_rider(HORSE, false));
    assert_eq!(c.memory(), before + LIGHT, "die alte Farbe ist frei");
}

/// Neben einem großen Bild geht das alte Tier sofort, aber erst, wenn das neue ganz liegt.
#[test]
fn absatteln_wartet_auf_das_neue_tier() {
    let c = &mut Frame::new();
    let mut p = open(&stable("reiter-absatteln"), c);
    let now = [HOME[0], camel(true)];
    p.ride(&now);
    p.unsaddle(&now);
    p.run(c, Some(&mut 0));
    assert!(p.art().has_rider(HORSE, true), "das Kamel lädt noch");
    p.run(c, None);
    p.ride(&now);
    p.unsaddle(&now);
    p.run(c, None);
    assert!(p.art().has_rider(CAMEL, true) && !p.art().has_rider(HORSE, true));
    assert!(p.art().has_rider(HORSE, false), "Spieler 1 reitet weiter");
}

/// Lädt ein Tier noch, während sein Spieler schon wieder abgestiegen ist, zählt ein kaputtes Blatt trotzdem: Sonst wartete der
/// nächste Ritt für immer. Kaputtes Licht trifft beide Farben.
#[test]
fn kaputtes_blatt_zaehlt_auch_nach_dem_absteigen() {
    for (name, file, other) in [("farbe", "b.png", true), ("licht", "n.png", false)] {
        let root = stable(&format!("reiter-abgestiegen-{name}"));
        std::fs::write(root.join("gemalt").join(CAMEL).join(file), "kein Bild").unwrap();
        let c = &mut Frame::new();
        let mut p = open(&root, c);
        ticks(&mut p, c, 1, &[HOME[0], camel(true)], Some(0)); // beginnt zu laden
        p.ride(&HOME);
        p.unsaddle(&HOME);
        p.run(c, None); // der Fehler trifft ein, niemand hält das Kamel
        for second in [true, false] {
            let now = [camel(second)];
            ticks(&mut p, c, 2, &now, None);
            assert!(p.seated(&now), "{name}, Farbe 2 {second}: wartet für immer");
            let rides = !second && other;
            assert_eq!(p.art().has_rider(CAMEL, second), rides, "{name}, Farbe 2 {second}");
            assert!(
                rides || p.art().has_rider(HORSE, second),
                "das übliche Pferd steht bereit"
            );
        }
    }
}

/// Ein Reiter ohne eine einzige Bewegung gilt als kaputt; das Laden kommt trotzdem ans Ende.
#[test]
fn reiter_ohne_bewegung_haelt_das_laden_nicht_auf() {
    let root = stable("reiter-leer");
    let text = r#"{"animationen":{}}"#;
    std::fs::write(root.join("gemalt").join(CAMEL).join("manifest.json"), text).unwrap();
    assert!(
        Files::scan(&root).unwrap().unwrap().jobs(CAMEL).is_err(),
        "sonst hinge der Test"
    );
    let c = &mut Frame::new();
    let mut p = open(&root, c);
    let now = [HOME[0], camel(true)];
    ticks(&mut p, c, 2, &now, None);
    assert!(p.seated(&now) && p.art().has_rider(HORSE, true));
}

/// Die zweite Farbe nutzt das Licht, das für die erste schon liegt, auch wenn diese danach geht.
#[test]
fn zweite_farbe_leiht_das_licht() {
    let c = &mut Frame::new();
    let mut p = open(&stable("reiter-licht"), c);
    ticks(&mut p, c, IDLE, &[camel(false)], None);
    let one = c.memory();
    assert_eq!(one, 4 * SHEET + COLOR + LIGHT);
    ticks(&mut p, c, 1, &[camel(false), camel(true)], None);
    assert_eq!(c.memory(), one + COLOR);
    let glow = p.art().clip(CAMEL, "hieb@spieler2").unwrap().glow;
    assert!(glow.is_some() && glow == p.art().clip(CAMEL, "hieb").unwrap().glow);
    ticks(&mut p, c, IDLE, &[camel(true)], None);
    assert_eq!((c.memory(), p.art().has_rider(CAMEL, false)), (one, false));
    ticks(&mut p, c, IDLE, &[], None);
    assert_eq!(c.memory(), 4 * SHEET, "alles frei");
}

/// Ein kaputtes Reiterblatt kostet nur diesen Reiter und lädt nicht jeden Takt neu; er behält das übliche Pferd seiner Farbe,
/// auch wenn es niemand mehr wünscht (`loading_riders.rs` nennt nur das eigene Tier).
#[test]
fn kaputter_reiter_betrifft_nur_sich() {
    for (name, file) in [("farbe", "b.png"), ("licht", "n.png")] {
        let root = stable(&format!("reiter-kaputt-{name}"));
        let c = &mut Frame::new();
        let mut p = open(&root, c);
        let before = c.memory();
        std::fs::write(root.join("gemalt").join(CAMEL).join(file), "kein Bild").unwrap();
        let now = [HOME[0], camel(true)];
        ticks(&mut p, c, 1, &now, None);
        assert!(p.seated(&now) && !p.art().has_rider(CAMEL, true), "{name}");
        ticks(&mut p, c, IDLE + 5, &now, None);
        assert!(p.seated(&now) && p.art().has_rider(HORSE, true), "{name}: Pferd bleibt");
        assert_eq!((c.memory(), p.state("forest")), (before, Pack::Ready), "{name}");
        p.ride(&now);
        assert!(!p.run(c, None), "{name}: kein neuer Versuch");
    }
}

/// Ohne das übliche Pferd gibt es keine gemalte Grafik.
#[test]
fn kaputtes_pferd_nennt_seinen_namen() {
    let root = stable("reiter-pferd");
    std::fs::write(root.join("gemalt").join(HORSE).join("a.png"), "kein Bild").unwrap();
    let c = &mut Frame::new();
    let e = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c).err();
    assert!(e.is_some_and(|e| e.contains("monarch@spieler1")));
    assert_eq!(c.memory(), 0);
}
