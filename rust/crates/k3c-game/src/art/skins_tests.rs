//! Tests der Welt-Skins (B-994/AC-01, AC-02; WN2.5): Auflösung mit und ohne Skin, fehlendes und unpassendes
//! Ersatz-Asset, Rig gegen Sheet, Varianten und Weltwechsel. Die Welten-Dateien prüft `game/skins_worlds_tests.rs`.

use std::collections::{BTreeMap, BTreeSet};

use super::*;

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
