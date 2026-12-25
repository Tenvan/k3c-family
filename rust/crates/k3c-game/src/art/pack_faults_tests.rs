//! Kaputte Blätter: Ein einzelnes fehlt nur im Bild, eine kaputte Landschaft kostet die Ebene.

use std::collections::BTreeMap;
use std::path::Path;
use std::rc::Rc;

use k3c_platform::{Canvas, Frame};

use crate::art::packs::{Need, Pack, Packs};
use crate::art::packs_testutil::{Shelfmark, grafik, need, piece_from, png};
use crate::art::painted_files::Files;

fn in_world(level: &str, world: &str) -> Need {
    Need {
        world: Some(world.into()),
        ..need(level)
    }
}

/// Steht für das Tier am Gatter, das nur Welten haben (`Shelfmark`).
const OWN: &str = "gemalt/mine/stollen/ruhe.png";

#[test]
fn kaputtes_einzelstueck_kostet_nur_sich() {
    let root = grafik("faults-welt");
    std::fs::write(root.join(OWN), "kein Bild").unwrap();
    let c = &mut Frame::new();
    let mut p = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c)
        .unwrap()
        .expect("Ordner da");
    let before = c.memory();
    let mut visit = |n: &Need| {
        p.forget(&[]);
        p.want(std::slice::from_ref(n), &[]);
        p.run(c, None);
        let again = p.run(c, None);
        let (trees, own) = ("wald/baum-1", "mine/stollen");
        let there = [trees, own].map(|id| p.art().clip(id, "ruhe").is_some());
        (p.state(&n.level), there, again)
    };
    let whole = (Pack::Ready, [true, false], false);
    let nil = in_world("forest", "nil");
    assert_eq!(visit(&nil), whole, "alles da bis auf das eine Stück");
    assert_eq!(visit(&nil), whole, "kein neuer Versuch");
    assert_eq!(visit(&need("forest")), whole);
    assert_eq!(c.memory(), before);
    // Für die Ebene, deren Landschaft es ist, zählt es
    p.want(&[need("mine")], &[]);
    p.run(c, None);
    assert_eq!(
        (p.state("mine"), p.fault("mine")),
        (Pack::Broken, Some("mine/stollen fehlt"))
    );
}

/// Ist das Blatt kaputt, mit dem eine Welt ein Tier ersetzt, lädt das Tier selbst.
#[test]
fn kaputter_ersatz_laedt_das_grundtier() {
    let root = grafik("faults-ersatz");
    for id in ["gegner/wolf", "gegner/schakal"] {
        piece_from(&root, id, "forest-things");
    }
    let skins = BTreeMap::from([("gegner/wolf".to_string(), "gegner/schakal".to_string())]);
    let n = Need {
        skins: Rc::new(skins),
        ..need("forest")
    };
    let loaded = |root: &Path| {
        let c = &mut Frame::new();
        let p = Packs::open(root, Box::new(Shelfmark::default()), n.clone(), c).unwrap();
        let art = p.expect("Ordner da").art();
        ["gegner/wolf", "gegner/schakal"].map(|id| art.clip(id, "ruhe").is_some())
    };
    assert_eq!(loaded(&root), [false, true]);
    std::fs::write(root.join("gemalt/gegner/schakal/ruhe.png"), "kein Bild").unwrap();
    assert_eq!(loaded(&root), [true, false]);
}

/// Eine kaputte Tabelle kostet nur ihre Ebene; ist es die erste, beginnt das Spiel nicht.
#[test]
fn kaputte_tabelle_kostet_nur_ihre_ebene() {
    let root = grafik("faults-tabelle");
    let open = |torn, c: &mut Frame| {
        let book = Shelfmark {
            torn: vec![torn],
            ..Shelfmark::default()
        };
        Packs::open(&root, Box::new(book), need("forest"), c)
    };
    let c = &mut Frame::new();
    let mut p = open("cave", c).unwrap().expect("Ordner da");
    p.want(&[need("forest"), need("cave")], &[]);
    p.run(c, None);
    assert_eq!((p.state("forest"), p.state("cave")), (Pack::Ready, Pack::Broken));
    assert_eq!(p.fault("cave"), Some("Tabelle kaputt"));
    let c = &mut Frame::new();
    assert_eq!(open("forest", c).err().as_deref(), Some("Tabelle kaputt"));
    assert_eq!(c.memory(), 0, "alles frei");
    // Fehlt zugleich Gemeinsames, nennt der Fehler dieses Stück
    std::fs::write(root.join("gemalt/figuren/koenig/ruhe.png"), "kein Bild").unwrap();
    assert!(open("forest", c).err().is_some_and(|e| e.contains("koenig")));
    assert_eq!(c.memory(), 0, "alles frei");
}

/// Ein lesbares Manifest ohne eine Bewegung ist ein Fehler, den das Laden nennt; früher lud es das Stück endlos neu.
#[test]
fn gemeinsames_ohne_bewegung_nennt_seinen_namen() {
    let root = grafik("faults-leer");
    let path = root.join("gemalt/figuren/koenig/manifest.json");
    std::fs::write(path, r#"{"animationen":{}}"#).unwrap();
    assert!(
        Files::scan(&root).unwrap().unwrap().jobs("figuren/koenig").is_err(),
        "sonst hinge der Test"
    );
    let e = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), &mut Frame::new()).err();
    assert!(e.as_ref().is_some_and(|e| e.contains("koenig")), "{e:?}");
}

/// Auch ein Stück ohne Bewegung fehlt nur in seinen Ebenen, sie selbst sind bereit.
#[test]
fn ohne_bewegung_fehlt_nur_das_stueck() {
    let root = grafik("faults-gruppe");
    let dir = root.join("gemalt/objekte/ader");
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("manifest.json"), r#"{"quelle":"depths","animationen":{}}"#).unwrap();
    let c = &mut Frame::new();
    let mut p = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c)
        .unwrap()
        .expect("Ordner da");
    p.want(&[need("forest"), need("cave")], &[]);
    p.run(c, None);
    assert_eq!((p.state("forest"), p.state("cave")), (Pack::Ready, Pack::Ready));
    assert!(p.art().clip("objekte/ader", "ruhe").is_none());
    assert!(!p.run(c, None), "kein neuer Versuch");
}

/// Sind alle Bewegungen eines Stücks absichtlich ungezeigt (`unseen`), gibt es nichts zu laden und das Stück fehlt.
#[test]
fn ungezeigtes_stueck_fehlt_ohne_fehler() {
    let root = grafik("faults-ungezeigt");
    let dir = root.join("gemalt/objekte/setzling");
    std::fs::create_dir_all(&dir).unwrap();
    png(&dir.join("a.png"), 8, 8);
    let text = r#"{"animationen":{"wachsen":{"datei":"a.png","rahmen":[0,0,2,2],"frameW":8,"frameH":8}}}"#;
    std::fs::write(dir.join("manifest.json"), text).unwrap();
    let ids = |f: &Files| f.ids().any(|id| id == "objekte/setzling");
    assert!(!ids(&Files::scan(&root).unwrap().unwrap()), "sonst hinge der Test");
    let c = &mut Frame::new();
    let p = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c);
    assert_eq!(p.unwrap().expect("Ordner da").state("forest"), Pack::Ready);
}

/// Ist die Landschaft kaputt, hilft auch ein Weltwechsel nicht.
#[test]
fn kaputtes_grundstueck_sperrt_die_ebene_ueberall() {
    let root = grafik("faults-grund");
    std::fs::write(root.join("gemalt/hoehle/fels/ruhe.png"), "kein Bild").unwrap();
    let c = &mut Frame::new();
    let mut p = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c)
        .unwrap()
        .expect("Ordner da");
    for n in [in_world("cave", "nil"), need("cave"), in_world("cave", "sengoku")] {
        p.want(std::slice::from_ref(&n), &[]);
        p.run(c, None);
        assert_eq!(p.state("cave"), Pack::Broken, "{:?}", n.world);
    }
}
