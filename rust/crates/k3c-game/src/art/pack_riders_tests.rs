//! Reiter in den Paketen: nur gerittene Tiere, das alte Bild bis das neue liegt, kaputte Blätter.

use std::path::{Path, PathBuf};

use k3c_platform::{Canvas, Frame};

use crate::art::packs::{IDLE, Need, Pack, Packs};
use crate::art::packs_testutil::{SHEET, Shelfmark, grafik, need, piece, rider};
use crate::art::painted_files::Files;
use crate::art::riders::{HORSE, QUEEN};

const CAMEL: &str = "figuren/monarch-kamel";
/// Farbe ganz, Normalen und Glut in halber Auflösung.
const RIDER: u64 = SHEET + 2 * SHEET * 5 / 21;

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
fn ticks(p: &mut Packs, c: &mut Frame, n: u32, riders: &[&'static str], room: Option<u64>) {
    for _ in 0..n {
        p.ride(riders);
        p.want(&[need("forest")], &[]);
        p.run(c, room.as_ref().map(|r| *r).as_mut());
    }
}

/// B-1373: Beide Spieler teilen das Blatt, seine Maske färbt den zweiten.
#[test]
fn am_anfang_liegt_das_pferd_einmal_und_kein_anderes() {
    let c = &mut Frame::new();
    let p = open(&stable("reiter-anfang"), c);
    assert_eq!(c.memory(), 4 * SHEET + RIDER);
    let art = p.art();
    assert!(art.has(HORSE) && p.seated(&[HORSE]) && !art.has(CAMEL));
    let clip = art.clip(HORSE, "hieb").unwrap();
    assert!(clip.glow.is_some() && art.has_cloth(HORSE, clip));
    assert_eq!(art.hit(HORSE, "hieb"), Some(0.5));
    let tree = art.clip("wald/baum-1", "ruhe").unwrap();
    assert!(
        !art.has_cloth("wald/baum-1", tree),
        "ohne Maske bleibt alles, wie es ist"
    );
}

/// B-1422: Die Glutspur kommt mit dem Höllenhund, egal in welcher Ebene, und geht mit ihm.
#[test]
fn hoellenhund_bringt_seine_glutspur_mit() {
    const HOUND: &str = "figuren/monarch-hoellenhund";
    const TRAIL: [&str; 2] = ["effekte/bodenfeuer", "effekte/glutriss"];
    let root = stable("reiter-glutspur");
    [HOUND, TRAIL[0], TRAIL[1]].iter().for_each(|id| rider(&root, id));
    let c = &mut Frame::new();
    let mut p = open(&root, c);
    let held = |p: &Packs| TRAIL.iter().filter(|t| p.stable.ids.contains(**t)).count();
    assert_eq!(held(&p), 0);
    ticks(&mut p, c, 200, &[HOUND], Some(SHEET));
    assert_eq!(held(&p), 2);
    assert!(TRAIL.iter().all(|t| p.art().has(t)));
    ticks(&mut p, c, IDLE + 2, &[HORSE], None);
    assert_eq!(held(&p), 0);
}

/// Beide steigen um: Das alte Bild bleibt, bis das neue ganz liegt, und noch die Frist danach.
#[test]
fn umsteigen_behaelt_das_alte_bild() {
    let c = &mut Frame::new();
    let mut p = open(&stable("reiter-umsteigen"), c);
    let before = c.memory();
    let now = [CAMEL];
    let mut frames = 0;
    while !p.seated(&now) {
        ticks(&mut p, c, 1, &now, Some(4096));
        let art = p.art();
        assert_eq!(art.has(CAMEL), p.seated(&now), "erscheint erst ganz");
        assert!(art.has(HORSE), "das alte Bild liegt noch");
        assert_eq!(p.state("forest"), Pack::Ready, "die Ebene bleibt im Bild");
        frames += 1;
        assert!(frames < IDLE, "wird nie fertig");
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    assert!(frames > 3, "häppchenweise");
    assert_eq!(c.memory(), before + RIDER);
    ticks(&mut p, c, IDLE, &now, None);
    assert!(!p.art().has(HORSE));
    assert_eq!(c.memory(), before, "das alte Tier ist frei");
    ticks(&mut p, c, IDLE, &[], None);
    assert_eq!(c.memory(), 4 * SHEET, "alles frei");
}

/// B-1590: In Ägypten reitet der Pharao unter dem Namen des Königs; beim Wechsel der Welt bleibt das alte Bild, bis das neue liegt.
/// Ist seines kaputt, reitet der König.
#[test]
fn jede_welt_kleidet_den_monarchen() {
    const PHARAOH: &str = "figuren/nil-monarch";
    let nile = Need {
        world: Some("nil".into()),
        ..need("forest")
    };
    for torn in [false, true] {
        let root = stable(&format!("reiter-welt-{torn}"));
        piece(&root, "mine/stollen");
        rider(&root, PHARAOH);
        if torn {
            std::fs::write(root.join("gemalt").join(PHARAOH).join("a.png"), "kein Bild").unwrap();
        }
        let c = &mut Frame::new();
        let mut p = open(&root, c);
        assert!(p.pieces.contains_key(HORSE) && !p.pieces.contains_key(PHARAOH));
        let mut frames = 0;
        while frames < 3 || !p.seated(&[HORSE]) || !p.stable.former.is_empty() {
            p.ride(&[HORSE]);
            p.want(std::slice::from_ref(&nile), &[]);
            p.run(c, Some(&mut 4096));
            assert!(p.art().has(HORSE), "nie ohne Bild");
            frames += 1;
            assert!(frames < IDLE, "wird nie fertig");
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        p.run(c, None);
        assert_eq!(
            (p.pieces.contains_key(PHARAOH), p.pieces.contains_key(HORSE)),
            (!torn, torn)
        );
        ticks(&mut p, c, 2, &[HORSE], None);
        assert!(
            p.pieces.contains_key(HORSE) && !p.pieces.contains_key(PHARAOH),
            "wieder daheim"
        );
    }
}

/// B-1589: Das Kamel der Königin gibt es nur in Ägypten. Ist es kaputt, reitet sie ihr Pferd, auch wenn niemand sonst eines hält.
#[test]
fn koenigin_ohne_ihr_tier_nimmt_das_pferd() {
    const HERS: &str = "figuren/monarchin-kamel";
    const NILE: &str = "figuren/nil-monarchin-kamel";
    let root = stable("reiter-koenigin");
    rider(&root, QUEEN);
    rider(&root, NILE);
    std::fs::write(root.join("gemalt").join(NILE).join("a.png"), "kein Bild").unwrap();
    let nile = Need {
        world: Some("nil".into()),
        ..need("forest")
    };
    let c = &mut Frame::new();
    let mut p = open(&root, c);
    for _ in 0..IDLE + 5 {
        p.ride(&[CAMEL, HERS]);
        p.want(std::slice::from_ref(&nile), &[]);
        p.run(c, None);
    }
    assert!(p.seated(&[CAMEL, HERS]), "wartet für immer");
    let art = p.art();
    assert!(art.has(CAMEL) && art.has(QUEEN) && !art.has(HERS));
    assert!(!art.has(HORSE), "das Pferd des Königs ist frei");
}

/// Neben einem großen Bild geht das alte Tier sofort, aber erst, wenn das neue ganz liegt.
#[test]
fn absatteln_wartet_auf_das_neue_tier() {
    let c = &mut Frame::new();
    let mut p = open(&stable("reiter-absatteln"), c);
    let now = [CAMEL];
    p.ride(&now);
    p.unsaddle(&now);
    p.run(c, Some(&mut 0));
    assert!(p.art().has(HORSE), "das Kamel lädt noch");
    p.run(c, None);
    p.ride(&now);
    p.unsaddle(&now);
    p.run(c, None);
    assert!(p.art().has(CAMEL) && !p.art().has(HORSE));
}

/// Lädt ein Tier noch, während sein Spieler schon wieder abgestiegen ist, zählt ein kaputtes Blatt trotzdem: Sonst wartete der
/// nächste Ritt für immer.
#[test]
fn kaputtes_blatt_zaehlt_auch_nach_dem_absteigen() {
    for file in ["a.png", "n.png"] {
        let root = stable(&format!("reiter-abgestiegen-{file}"));
        std::fs::write(root.join("gemalt").join(CAMEL).join(file), "kein Bild").unwrap();
        let c = &mut Frame::new();
        let mut p = open(&root, c);
        ticks(&mut p, c, 1, &[HORSE, CAMEL], Some(0)); // beginnt zu laden
        p.ride(&[HORSE]);
        p.unsaddle(&[HORSE]);
        p.run(c, None); // der Fehler trifft ein, niemand hält das Kamel
        ticks(&mut p, c, 2, &[CAMEL], None);
        assert!(p.seated(&[CAMEL]), "{file}: wartet für immer");
        assert!(
            !p.art().has(CAMEL) && p.art().has(HORSE),
            "das übliche Pferd steht bereit"
        );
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
    ticks(&mut p, c, 2, &[CAMEL], None);
    assert!(p.seated(&[CAMEL]) && p.art().has(HORSE));
}

/// Ein kaputtes Reiterblatt kostet nur diesen Reiter und lädt nicht jeden Takt neu; er behält das übliche Pferd, auch wenn es
/// niemand mehr wünscht (`loading_riders.rs` nennt nur das eigene Tier).
#[test]
fn kaputter_reiter_betrifft_nur_sich() {
    let root = stable("reiter-kaputt");
    let c = &mut Frame::new();
    let mut p = open(&root, c);
    let before = c.memory();
    std::fs::write(root.join("gemalt").join(CAMEL).join("a.png"), "kein Bild").unwrap();
    ticks(&mut p, c, IDLE + 5, &[CAMEL], None);
    assert!(p.seated(&[CAMEL]) && !p.art().has(CAMEL) && p.art().has(HORSE));
    assert_eq!((c.memory(), p.state("forest")), (before, Pack::Ready));
    p.ride(&[CAMEL]);
    assert!(!p.run(c, None), "kein neuer Versuch");
}

/// Ein Tier, das es auf der Platte nicht gibt, hält niemanden auf.
#[test]
fn fehlendes_tier_haelt_nichts_auf() {
    let c = &mut Frame::new();
    let root = grafik("reiter-fehlt");
    rider(&root, HORSE);
    let mut p = open(&root, c);
    ticks(&mut p, c, 1, &[HORSE, CAMEL], None);
    assert!(p.seated(&[HORSE, CAMEL]) && p.art().has(HORSE));
}

/// Ohne das übliche Pferd gibt es keine gemalte Grafik.
#[test]
fn kaputtes_pferd_nennt_seinen_namen() {
    let root = stable("reiter-pferd");
    std::fs::write(root.join("gemalt").join(HORSE).join("a.png"), "kein Bild").unwrap();
    let c = &mut Frame::new();
    let e = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c).err();
    assert!(e.is_some_and(|e| e.contains(HORSE)));
    assert_eq!(c.memory(), 0);
}

/// Ein neuer Wunsch wartet nicht auf ein großes Ebenen-Paket: Er lädt daneben und liegt zuerst.
#[test]
fn wunsch_ueberholt_das_ebenen_paket() {
    const SPELL: &str = "zauber/meteor";
    let root = stable("reiter-ueberholt");
    piece(&root, SPELL);
    for i in 0..40 {
        piece(&root, &format!("wald/baum-{i}"));
    }
    let c = &mut Frame::new();
    let mut p = Packs::open(&root, Box::new(Shelfmark::default()), need("cave"), c)
        .unwrap()
        .unwrap();
    let both = [need("forest"), need("cave")];
    let go = |p: &mut Packs, c: &mut Frame, wish: &[&'static str]| {
        p.ride(wish);
        p.want(&both, &[]);
        let mut room = SHEET / 2;
        p.run(c, Some(&mut room));
        std::thread::sleep(std::time::Duration::from_millis(1));
    };
    go(&mut p, c, &[HORSE]);
    assert_eq!(p.state("forest"), Pack::Loading);
    let mut frames = 0;
    while !p.art().has(SPELL) {
        go(&mut p, c, &[HORSE, SPELL]);
        frames += 1;
        assert!(frames < 2000, "kommt nie");
        assert_eq!(p.state("forest"), Pack::Loading, "der Zauber wartet auf den Wald");
    }
    while p.state("forest") == Pack::Loading {
        go(&mut p, c, &[HORSE, SPELL]);
    }
    let all = c.memory();
    p.free_all(c);
    assert!(all > 40 * SHEET && c.memory() == 0, "nichts bleibt doppelt liegen");
}
