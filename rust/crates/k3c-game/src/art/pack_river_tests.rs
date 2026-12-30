//! Eigener Fluss im Paket: Er lädt ohne das alte Ufer, und fehlt oder verdirbt ein Blatt, lädt die Ebene mit dem alten.

use std::path::{Path, PathBuf};

use k3c_platform::{Canvas, Frame};

use super::*;
use crate::art::packs::{Book, Need, Pack, Packs};
use crate::art::packs_testutil::{SHEET, Shelfmark, grafik, need, piece, piece_from};
use crate::art::painted::Painted;

/// [`Shelfmark`], dessen Höhle ihren Fels (hier das alte Ufer) gegen einen eigenen Fluss tauscht.
struct Riverside;

impl Book for Riverside {
    fn pieces(&self, need: &Need) -> Result<Vec<String>, String> {
        Shelfmark::default().pieces(need)
    }

    fn river(&self, need: &Need) -> Option<River> {
        let list = |s: &str| s.split(' ').map(String::from).collect();
        (need.level == "cave").then(|| River {
            own: list("fluss/ufer fluss/insel- licht/schein"),
            old: list("hoehle/fels licht/schein"),
        })
    }

    fn check(&self, need: &Need, art: &Painted) -> Result<(), String> {
        let has = |id| art.clip(id, "ruhe").is_some();
        let river = has("fluss/ufer") && has("fluss/insel-1");
        let whole = has("licht/schein") && (river || has("hoehle/fels"));
        (need.level != "cave" || whole)
            .then_some(())
            .ok_or("unvollständig".to_string())
    }
}

/// Die Höhle samt eigenem Fluss; seine Quellgruppe gehört laut `data/painted-packs.json` ohnehin zu ihrem Paket.
fn riverside(name: &str) -> PathBuf {
    let root = grafik(name);
    for id in ["fluss/ufer", "fluss/insel-1", "fluss/insel-2"] {
        piece_from(&root, id, "river-cave");
    }
    root
}

/// Lädt die Höhle ganz; danach darf nichts mehr zu tun sein.
fn cave(root: &Path, c: &mut Frame) -> Packs {
    let mut p = Packs::open(root, Box::new(Riverside), need("cave"), c)
        .unwrap()
        .expect("Ordner da");
    for _ in 0..3 {
        p.want(&[need("cave")], &[]);
        assert!(!p.run(c, None), "lädt immer wieder");
    }
    p
}

/// Welche der Stücke Ufer, Insel, altes Ufer und Licht geladen sind.
fn loaded(p: &Packs) -> [bool; 4] {
    ["fluss/ufer", "fluss/insel-1", "hoehle/fels", "licht/schein"].map(|id| p.art().clip(id, "ruhe").is_some())
}

const OWN: [bool; 4] = [true, true, false, true];
const OLD: [bool; 4] = [false, false, true, true];

#[test]
fn eigener_fluss_laedt_ohne_das_alte_ufer() {
    let c = &mut Frame::new();
    let p = cave(&riverside("fluss-ganz"), c);
    assert_eq!((p.state("cave"), loaded(&p)), (Pack::Ready, OWN));
    assert_eq!(c.memory(), 5 * SHEET, "Gemeinsames, Licht und drei Blätter Fluss");
}

/// Fehlt ein Stück ganz, liegt vom Fluss nichts im Speicher.
#[test]
fn unvollstaendiger_fluss_bleibt_auf_der_platte() {
    let root = riverside("fluss-halb");
    std::fs::remove_dir_all(root.join("gemalt/fluss/ufer")).unwrap();
    let c = &mut Frame::new();
    let p = cave(&root, c);
    assert_eq!((p.state("cave"), loaded(&p)), (Pack::Ready, OLD));
    assert_eq!(c.memory(), 3 * SHEET);
}

/// Ein Blatt ist genannt, aber nicht lesbar: Die Ebene bleibt gemalt, mit dem alten Fluss, und versucht es nicht wieder.
#[test]
fn kaputtes_flussblatt_kostet_nur_den_fluss() {
    type Harm = fn(&Path);
    let cases: [(&str, Harm); 3] = [
        ("ohne-png", |d| std::fs::remove_file(d.join("ruhe.png")).unwrap()),
        ("kein-png", |d| std::fs::write(d.join("ruhe.png"), "kein Bild").unwrap()),
        ("manifest", |d| std::fs::write(d.join("manifest.json"), "{").unwrap()),
    ];
    for (name, harm) in cases {
        let root = riverside(&format!("fluss-{name}"));
        harm(&root.join("gemalt/fluss/ufer"));
        let c = &mut Frame::new();
        let mut p = cave(&root, c);
        assert_eq!((p.state("cave"), loaded(&p)), (Pack::Ready, OLD), "{name}");
        assert_eq!(c.memory(), 3 * SHEET, "{name}: der Rest des Flusses ist frei");
        // Auch nach Verlassen und Wiederkehr bleibt es dabei
        p.forget(&[]);
        p.run(c, None);
        p.want(&[need("cave")], &[]);
        p.run(c, None);
        assert_eq!((p.state("cave"), loaded(&p)), (Pack::Ready, OLD), "{name}");
    }
}

/// Lesbar, aber ohne die verlangte Bewegung: Erst die Prüfung der Ebene merkt es.
#[test]
fn fluss_ohne_bewegung_faellt_auch_zurueck() {
    let root = riverside("fluss-bewegung");
    let path = root.join("gemalt/fluss/ufer/manifest.json");
    let text = std::fs::read_to_string(&path).unwrap();
    std::fs::write(&path, text.replace("\"ruhe\"", "\"lauf\"")).unwrap();
    let p = cave(&root, &mut Frame::new());
    assert_eq!((p.state("cave"), loaded(&p)), (Pack::Ready, OLD));
}

/// Fehlt der Landschaft etwas, das kein Fluss ersetzt, oder auch das alte Ufer, ist die Ebene kaputt. Hier ist sie die erste:
/// Das Spiel beginnt nicht, und der Speicher ist frei.
#[test]
fn andere_schaeden_nehmen_die_ebene_zurueck() {
    for (name, bad) in [
        ("licht", vec!["licht/schein"]),
        ("beide", vec!["fluss/ufer", "hoehle/fels"]),
    ] {
        let root = riverside(&format!("fluss-{name}"));
        for id in bad {
            std::fs::write(root.join("gemalt").join(id).join("ruhe.png"), "kein Bild").unwrap();
        }
        let c = &mut Frame::new();
        let e = Packs::open(&root, Box::new(Riverside), need("cave"), c).err();
        assert_eq!((e.as_deref(), c.memory()), (Some("unvollständig"), 0), "{name}");
    }
}

/// Was beide Fassungen brauchen, bleibt immer, auch wenn die eine es als Familie nennt und die andere einzeln.
#[test]
fn geteiltes_bleibt() {
    let root = riverside("fluss-geteilt");
    piece(&root, "hoehle/halm-1");
    let files = Files::scan(&root).unwrap().expect("Ordner da");
    let list = |s: &str| s.split(' ').map(String::from).collect::<Vec<_>>();
    let river = River {
        own: list("fluss/ufer hoehle/halm-"),
        old: list("hoehle/fels hoehle/halm-1"),
    };
    for (torn, want) in [
        (false, ["fluss/ufer", "hoehle/halm-1"]),
        (true, ["hoehle/fels", "hoehle/halm-1"]),
    ] {
        let mut ids: BTreeSet<String> = list("hoehle/fels hoehle/halm-1").into_iter().collect();
        let own = river.settle(&mut ids, &files, torn);
        assert_eq!(ids.into_iter().collect::<Vec<_>>(), want);
        assert_eq!(own.len(), usize::from(!torn));
    }
}
