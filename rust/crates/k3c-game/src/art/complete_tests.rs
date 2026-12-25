//! Prüfung der gemalten Grafik beim Start: Jede Lücke hat Namen und Grund, die Meldung ist eine Zeile.

use std::path::{Path, PathBuf};

use super::*;
use crate::art::packs_testutil::{piece, png, rider};
use crate::art::testutil::temp_dir;

fn root(name: &str) -> PathBuf {
    let root = temp_dir(name);
    ["gegner/wolf", "gegner/schleim"].iter().for_each(|id| piece(&root, id));
    root
}

/// Prüft die Stücke `names` (`gruppe/name`) gegen den Ordner.
fn found(root: &Path, names: &[&str]) -> Vec<Gap> {
    let mut wanted = BTreeMap::<String, Vec<String>>::new();
    for (group, name) in names.iter().filter_map(|n| n.split_once('/')) {
        wanted.entry(group.to_string()).or_default().push(name.to_string());
    }
    gaps(&Files::scan(root).unwrap().unwrap(), &wanted)
}

fn of(root: &Path, id: &str) -> PathBuf {
    root.join("gemalt").join(id)
}

#[test]
fn fehlendes_stueck_wird_genannt() {
    let root = root("vollstaendig-fehlt");
    let all = ["gegner/schleim", "gegner/wolf"];
    assert_eq!(found(&root, &all), []);
    std::fs::remove_dir_all(of(&root, "gegner/wolf")).unwrap();
    let one = found(&root, &all);
    assert_eq!(one, [Gap::new("gemalt/gegner/wolf", "fehlt")]);
    assert_eq!(
        report(&one),
        "Grafik fehlt: gemalt/gegner/wolf (fehlt). `task gen:gemalt` ausführen oder das Paket neu entpacken."
    );
    let three = [one[0].clone(), one[0].clone(), one[0].clone()];
    assert_eq!(
        report(&three),
        "Grafik fehlt: 3 Stücke, erstes gemalt/gegner/wolf (fehlt). `task gen:gemalt` ausführen oder das Paket neu entpacken."
    );
}

#[test]
fn leeres_bild_und_kaputtes_manifest_nennen_den_grund() {
    let root = root("vollstaendig-grund");
    let why = |root: &Path| found(root, &["gegner/wolf"]).pop().map(|g| g.why).unwrap_or_default();
    let dir = of(&root, "gegner/wolf");
    std::fs::write(dir.join("ruhe.png"), []).unwrap();
    assert_eq!(why(&root), "ruhe.png fehlt oder ist leer");
    std::fs::remove_file(dir.join("ruhe.png")).unwrap();
    assert_eq!(why(&root), "ruhe.png fehlt oder ist leer");
    std::fs::write(dir.join("manifest.json"), r#"{"animationen":"#).unwrap();
    assert!(why(&root).contains("manifest.json"), "{}", why(&root));
}

/// Normalen und Glut zählen wie die Farbe.
#[test]
fn reiter_zaehlt_beide_farben() {
    let root = root("vollstaendig-reiter");
    let id = "figuren/monarch";
    rider(&root, id);
    assert_eq!(found(&root, &[id]), []);
    for file in ["a.png", "b.png", "g.png"] {
        std::fs::write(of(&root, id).join(file), []).unwrap();
        let gap = found(&root, &[id]).pop().unwrap();
        assert_eq!(gap.why, format!("{file} fehlt oder ist leer"));
        png(&of(&root, id).join(file), 64, 64);
    }
    // ein Blatt mit nur einer Farbe
    piece(&root, id);
    let gap = found(&root, &[id]).pop().unwrap();
    assert!(gap.why.contains("@spieler1 fehlt"), "{}", gap.why);
}

#[test]
fn ohne_ordner_eine_meldung() {
    let root = temp_dir("vollstaendig-leer");
    let e = files(&root).unwrap_err();
    assert!(
        e.starts_with("Grafik fehlt: ") && e.contains("gemalt (Ordner fehlt)"),
        "{e}"
    );
    assert!(!e.contains("Stücke") && !e.contains('\n'), "{e}");
}

/// Fällt die Liste weg, darf die Prüfung nicht still bestehen.
#[test]
fn leere_liste_ist_ein_fehler() {
    let root = root("vollstaendig-ohne-liste");
    let gap = Gap::new("data/painted-packs.json", "ohne Stückliste");
    assert_eq!(found(&root, &[]), [gap]);
}

#[test]
fn fremdes_stueck_stoert_nicht() {
    let root = root("vollstaendig-fremd");
    std::fs::write(of(&root, "gegner/schleim").join("manifest.json"), "{").unwrap();
    assert_eq!(found(&root, &["gegner/wolf"]), []);
}

/// Die Tabellen des Repos sind heil, und eine kaputte steht mit ihrer Datei in der Meldung.
#[test]
fn kaputte_tabelle_ist_eine_luecke() {
    assert_eq!(data_gaps(), []);
    let gaps = k3c_data::painted_tables::with_table("cave", Err("Feld fehlt".to_string()), data_gaps);
    assert_eq!(gaps, [Gap::new("data/painted/cave.json", "Feld fehlt")]);
}

#[test]
fn effekt_ohne_seine_bewegung_ist_eine_luecke() {
    let root = temp_dir("vollstaendig-bewegung");
    piece(&root, "effekte/schein"); // trägt nur „ruhe“
    let files = Files::scan(&root).unwrap().unwrap();
    assert_eq!(
        still_effects(&files),
        [Gap::new("gemalt/effekte/schein", "ohne Bewegung idle")]
    );
}
