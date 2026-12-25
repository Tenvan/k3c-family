//! Kaputte Blätter: Was nur eine Welt braucht, kostet die Ebene nur in dieser Welt.

use k3c_platform::Frame;

use crate::art::packs::{Need, Pack, Packs};
use crate::art::packs_testutil::{Shelfmark, grafik, need, png};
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
fn kaputtes_weltstueck_sperrt_die_ebene_nur_in_seiner_welt() {
    let root = grafik("faults-welt");
    std::fs::write(root.join(OWN), "kein Bild").unwrap();
    let c = &mut Frame::new();
    let mut p = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c)
        .unwrap()
        .expect("Ordner da");
    let mut visit = |n: &Need| {
        p.forget(&[]);
        p.want(std::slice::from_ref(n), &[]);
        p.run(c, None);
        let again = p.run(c, None);
        (p.state(&n.level), again)
    };
    let nil = in_world("forest", "nil");
    assert_eq!(visit(&nil), (Pack::Broken, false));
    assert_eq!(
        visit(&nil),
        (Pack::Broken, false),
        "kein neuer Versuch in derselben Welt"
    );
    assert_eq!(
        visit(&need("forest")),
        (Pack::Ready, false),
        "ohne die Welt ist alles heil"
    );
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

/// Gehört das Stück einer Quellgruppe, kostet es nur deren Ebenen.
#[test]
fn ohne_bewegung_sperrt_nur_die_ebenen_der_gruppe() {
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
    assert_eq!((p.state("forest"), p.state("cave")), (Pack::Ready, Pack::Broken));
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

/// Ist ein Stück kaputt, das jede Welt braucht, hilft auch ein Weltwechsel nicht.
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
