//! Tests der Welt-Skins (B-994/AC-01, AC-02; WN2.5): Auflösung mit und ohne Skin, fehlendes und unpassendes
//! Ersatz-Asset, Rig gegen Sheet, Varianten, Weltwechsel und die Prüfung gegen gemalte Blätter (B-1383). Die Welten-Dateien
//! prüft `game/skins_worlds_tests.rs`.

use std::path::Path;
use std::sync::Arc;

use k3c_sim::state::WorldValues;

use super::*;
use crate::art::packs_testutil::png;
use crate::art::testutil::temp_dir;

/// Grafik-Ordner mit gemalten Blättern, der sich nach dem Test selbst löscht.
pub struct PaintedDir(pub PathBuf);

impl PaintedDir {
    /// Je Asset ein Manifest mit seinen Bewegungen, alle auf einem Bild.
    pub fn new(name: &str, pieces: &[(&str, &[&str])]) -> PaintedDir {
        let root = temp_dir(name);
        for (asset, anims) in pieces {
            sheet(&root.join("gemalt").join(asset), anims, true);
        }
        PaintedDir(root)
    }

    pub fn probe(&self) -> FileProbe {
        FileProbe {
            painted: self.0.join("gemalt"),
        }
    }

    pub fn library(&self) -> RefCell<Library> {
        let cfg = Config {
            grafik_dir: self.0.clone(),
            font_path: "gibt-es-nicht.ttf".into(),
            ..Config::default()
        };
        RefCell::new(Library::new(cfg).expect("Bibliothek"))
    }
}

impl Drop for PaintedDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0); // ein Rest stört niemanden
    }
}

/// Schreibt Manifest und, mit `image`, das Bild eines Blatts.
fn sheet(dir: &Path, anims: &[&str], image: bool) {
    std::fs::create_dir_all(dir).expect("Ordner");
    if image {
        png(&dir.join("bild.png"), 4, 4);
    }
    let rows: Vec<String> = anims
        .iter()
        .map(|a| {
            format!(r#""{a}":{{"frames":1,"fps":1,"datei":"bild.png","rahmen":[-2,-4,4,4],"frameW":4,"frameH":4}}"#)
        })
        .collect();
    let text = format!(
        r#"{{"id":"x","rahmen":[-2,-4,4,4],"frameW":4,"frameH":4,"animationen":{{{}}}}}"#,
        rows.join(",")
    );
    std::fs::write(dir.join("manifest.json"), text).expect("Manifest");
}

/// Eine Welt mit dieser Skin-Tabelle.
pub fn world_of(pairs: &[(&str, &str)]) -> World {
    World {
        vals: Some(Arc::new(WorldValues {
            skins: table(pairs),
            ..WorldValues::default()
        })),
        ..World::default()
    }
}

/// Probe aus festen Tabellen (Asset → Animationen; Rigs).
#[derive(Default)]
pub struct FakeProbe {
    pub sheets: BTreeMap<&'static str, &'static [&'static str]>,
    pub rigs: BTreeSet<&'static str>,
}

impl Probe for FakeProbe {
    fn anims(&self, asset: &str) -> Option<BTreeSet<String>> {
        self.sheets
            .get(asset)
            .map(|a| a.iter().map(|s| (*s).to_string()).collect())
    }
    fn rig(&self, asset: &str) -> bool {
        self.rigs.contains(asset)
    }
}

const FIGURE: &[&str] = &["angriff", "idle", "lauf"];
const STAGES: &[&str] = &["stand", "stand.s2", "stand.s3"];

fn probe() -> FakeProbe {
    FakeProbe {
        sheets: BTreeMap::from([
            ("gegner/wolf", FIGURE),
            ("gegner/ninja", FIGURE),
            ("gegner/lahm", &["idle", "lauf"][..]),
            ("objekte/tanne", &["idle"][..]),
            ("objekte/tanne-hoch", &["idle"][..]),
            ("objekte/palme", &["idle"][..]),
            ("objekte/obelisk", &["idle"][..]),
            ("gebaeude-paper/turm", STAGES),
            ("gebaeude-paper/pagode", STAGES),
            ("gebaeude-paper/klein", &["stand"][..]),
        ]),
        rigs: BTreeSet::from(["gegner/wolf", "gegner/mit-rig"]),
    }
}

/// Wie die Figuren: Ruhe, Lauf, Angriff; Rig erlaubt.
fn figures(p: &FakeProbe) -> Rules<'_> {
    Rules {
        probe: p,
        takes: crate::art::skins::takes_all,
        variants: no_variants,
        need: FIGURE,
        rigs: true,
    }
}

fn tree_variants(base: &str) -> Vec<String> {
    if base == "objekte/tanne" {
        vec!["objekte/tanne-hoch".to_string(), "objekte/tanne-dunkel".to_string()]
    } else {
        Vec::new()
    }
}

/// Wie die Bauten: nur Sheets, Baum-Varianten.
fn props(p: &FakeProbe) -> Rules<'_> {
    Rules {
        probe: p,
        takes: crate::art::skins::takes_all,
        variants: tree_variants,
        need: &[],
        rigs: false,
    }
}

fn table(pairs: &[(&str, &str)]) -> BTreeMap<String, String> {
    pairs
        .iter()
        .map(|(a, b)| ((*a).to_string(), (*b).to_string()))
        .collect()
}

#[test]
fn ohne_skin_bleibt_alles_basis() {
    let p = probe();
    let mut s = Skins::default();
    s.prepare(&BTreeMap::new(), &figures(&p));
    assert!(!s.active(&BTreeMap::new()), "leere Tabelle ist nie aktiv");
    assert_eq!(s.get("gegner/wolf"), None);
}

#[test]
fn passender_skin_wird_angenommen_ersatz_ohne_rig_als_sheet() {
    let p = probe();
    let raw = table(&[("gegner/wolf", "gegner/ninja")]);
    let mut s = Skins::default();
    s.prepare(&raw, &figures(&p));
    assert!(s.active(&raw));
    let ninja = s.get("gegner/wolf").expect("Ninja ersetzt den Wolf");
    assert_eq!(
        (ninja.asset, ninja.sheet),
        ("gegner/ninja", true),
        "Ninja hat kein Rig: Sheet"
    );
    let rig = resolve(&table(&[("gegner/wolf", "gegner/mit-rig")]), &figures(&p));
    assert_eq!(rig.get("gegner/wolf").map(|t| t.sheet), Some(false), "mit Rig: als Rig");
    let bau = resolve(&table(&[("gebaeude-paper/turm", "gebaeude-paper/pagode")]), &props(&p));
    assert_eq!(
        bau.get("gebaeude-paper/turm").map(|t| t.asset),
        Some("gebaeude-paper/pagode")
    );
}

#[test]
fn fehlendes_oder_unpassendes_ersatz_asset_faellt_zurueck() {
    let p = probe();
    let raw = table(&[
        ("gegner/wolf", "gegner/gibt-es-nicht"),
        ("gegner/goblin", "gegner/lahm"), // ohne „angriff“: ganze Art bleibt Basis
    ]);
    let r = resolve(&raw, &figures(&p));
    assert_eq!(r.get("gegner/wolf"), None, "fehlendes Asset");
    assert_eq!(r.get("gegner/goblin"), None, "Gegner ohne Angriff");
    let raw = table(&[
        ("gebaeude-paper/turm", "gebaeude-paper/klein"), // ohne Stufen-Bilder
        ("objekte/tanne", "objekte/palme"),
        ("objekte/felsen", "objekte/mit-rig"), // Bauten nehmen kein Rig
    ]);
    let r = resolve(&raw, &props(&p));
    assert_eq!(r.get("gebaeude-paper/turm"), None, "Gebäude ohne Stufen");
    assert_eq!(r.get("objekte/felsen"), None, "Rig statt Sheet");
    assert_eq!(
        r.get("objekte/tanne").map(|t| t.asset),
        Some("objekte/palme"),
        "das passende Paar bleibt"
    );
}

#[test]
fn varianten_erben_den_skin_der_art_eigener_eintrag_gewinnt() {
    let p = probe();
    let r = resolve(&table(&[("objekte/tanne", "objekte/palme")]), &props(&p));
    for v in ["objekte/tanne-hoch", "objekte/tanne-dunkel"] {
        assert_eq!(r.get(v).map(|t| t.asset), Some("objekte/palme"), "{v}");
    }
    let raw = table(&[
        ("objekte/tanne", "objekte/palme"),
        ("objekte/tanne-hoch", "objekte/obelisk"),
    ]);
    let r = resolve(&raw, &props(&p));
    assert_eq!(r.get("objekte/tanne-hoch").map(|t| t.asset), Some("objekte/obelisk"));
    let r = resolve(&table(&[("objekte/tanne", "objekte/palme")]), &figures(&p));
    assert_eq!(
        r.get("objekte/tanne-hoch"),
        None,
        "ohne Varianten-Regel keine Varianten"
    );
}

#[test]
fn weltwechsel_tauscht_die_skins() {
    let p = probe();
    let a = table(&[("gegner/wolf", "gegner/ninja")]);
    let b = table(&[("objekte/tanne", "objekte/palme")]);
    let mut s = Skins::default();
    s.prepare(&a, &props(&p));
    s.prepare(&b, &props(&p));
    assert!(s.active(&b) && !s.active(&a));
    assert_eq!(s.get("gegner/wolf"), None, "von der alten Welt bleibt nichts");
    assert_eq!(s.get("objekte/tanne").map(|t| t.asset), Some("objekte/palme"));
    s.prepare(&BTreeMap::new(), &props(&p));
    assert_eq!(s.pairs().count(), 0, "Welt ohne Skins: alles Basis");
}

#[test]
fn turmblatt_folgt_der_welt_nur_wenn_es_geladen_ist() {
    use crate::art::Clip;
    let clip = Clip {
        tex: k3c_platform::TexId(0),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 1.0,
        h: 1.0,
        columns: 1,
        foot: (0.0, 0.0),
        density: 1.0,
        stride: 0.0,
    };
    let japan = world_of(&[(TOWER, "gebaeude-paper/pagode")]);
    let painted = Painted::of([("gebaeude-paper/pagode", "stand", clip)]);
    assert_eq!(tower_sheet(&japan, &painted), "gebaeude-paper/pagode");
    assert_eq!(tower_sheet(&japan, &Painted::of([(TOWER, "stand", clip)])), TOWER);
    assert_eq!(tower_sheet(&World::default(), &painted), TOWER);
}

/// B-1383: Ein Ersatz gilt nur gemalt. Papierblatt, Rig, fehlendes Bild und kaputtes Manifest zählen nicht.
#[test]
fn datei_probe_nimmt_nur_gemalte_blaetter() {
    let dir = PaintedDir::new("probe", &[("gegner/skorpion", FIGURE), ("objekte/leer", &[])]);
    sheet(&dir.0.join("gegner/ninja"), FIGURE, true);
    sheet(&dir.0.join("gemalt/objekte/ohne-bild"), &["idle"], false);
    std::fs::create_dir_all(dir.0.join("gemalt/objekte/kaputt")).expect("Ordner");
    std::fs::write(dir.0.join("gemalt/objekte/kaputt/manifest.json"), "{").expect("Manifest");
    let probe = dir.probe();
    let want = FIGURE.iter().map(|a| (*a).to_string()).collect();
    assert_eq!(probe.anims("gegner/skorpion"), Some(want));
    for none in [
        "gegner/ninja",
        "gegner/zombie",
        "objekte/leer",
        "objekte/ohne-bild",
        "objekte/kaputt",
    ] {
        assert_eq!(probe.anims(none), None, "{none}");
        assert!(!probe.rig(none), "{none}");
    }
}

/// Ohne Asset-Liste: Die Auflösung folgt der Welt, die gerade läuft. Eine Welt ohne Wertesatz lässt sie stehen.
#[test]
fn aufloesung_folgt_der_laufenden_welt() {
    let dir = PaintedDir::new("folgt", &[("gegner/skorpion", FIGURE), ("gegner/mumie", FIGURE)]);
    let lib = dir.library();
    let rules: fn(&dyn Probe) -> Rules<'_> = crate::actors::skin_rules;
    let get = |s: &Skins| s.get("gegner/wolf").map(|t| (t.asset, t.sheet));
    let mut s = Skins::default();
    s.follow([&world_of(&[("gegner/wolf", "gegner/skorpion")])], &lib, rules);
    assert_eq!(get(&s), Some(("gegner/skorpion", true)));
    s.follow([&World::default()], &lib, rules);
    assert_eq!(get(&s), Some(("gegner/skorpion", true)));
    let next = [World::default(), world_of(&[("gegner/wolf", "gegner/mumie")])];
    s.follow(&next, &lib, rules);
    assert_eq!(get(&s), Some(("gegner/mumie", true)));
    s.follow([&world_of(&[])], &lib, rules);
    assert_eq!(get(&s), None);
}
