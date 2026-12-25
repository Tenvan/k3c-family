//! B-1276, B-1330: Ein Ticket nennt nur vorhandene Sprints und ist mit Projekt und Sprint gleich eingeplant.

use std::path::Path;

use super::create::create;
use super::create_fixtures::{new_doc, new_project};
use super::edit::set;
use super::fixtures::{doc, rel_repo, snapshot, sprint, values};

const UNKNOWN: &str = "unbekannter Sprint \"ZZ9\"";

fn ticket(root: &Path, fields: &[(&str, &str)]) -> Result<String, String> {
    let mut all = vec![("Domäne", "DEV"), ("Typ", "Idee"), ("Prio", "mittel")];
    all.extend(fields);
    create(root, &new_doc("ticket", "", "neu", "Ganz anderes Thema", &all))
}

#[test]
fn unbekannter_sprint_schreibt_nichts() {
    let tmp = rel_repo();
    let root = tmp.path();
    new_project(root, "WZG", "werkzeuge");
    sprint(root, "ZZ90", "WZG"); // ein längerer Name zählt nicht
    let before = snapshot(root);
    let changed = set(root, "B-002", &values(&[("Sprint", "ZZ9")]));
    assert_eq!(changed, Err(UNKNOWN.to_owned()));
    let created = ticket(root, &[("Projekt", "WZG"), ("Sprint", "ZZ9")]);
    assert_eq!(created, Err(UNKNOWN.to_owned()));
    assert!(ticket(root, &[("Sprint", "ZZ90-s")]).is_err(), "Ordnername statt ID");
    assert_eq!(snapshot(root), before);
}

#[test]
fn vorhandener_erledigter_und_kein_sprint_gehen() {
    let tmp = rel_repo();
    let root = tmp.path();
    sprint(root, "X1", "–");
    sprint(root, "X2", "–");
    let sprints = root.join("docs/sprints");
    std::fs::create_dir_all(sprints.join("erledigt")).expect("Ordner");
    std::fs::rename(sprints.join("geplant/X2-s"), sprints.join("erledigt/X2-s")).expect("erledigt");
    for value in ["X1", "X2", "–"] {
        set(root, "B-002", &values(&[("Sprint", value)])).expect(value);
        let text = doc(root, "backlog/B-002-t.md");
        assert!(text.contains(&format!("- **Sprint:** {value}\n")), "{text}");
    }
}

#[test]
fn mit_projekt_und_sprint_ist_es_eingeplant() {
    let tmp = rel_repo();
    let root = tmp.path();
    new_project(root, "WZG", "werkzeuge");
    sprint(root, "X1", "WZG");
    let planned = [("Projekt", "WZG"), ("Sprint", "X1")];
    let open = [("Projekt", "WZG"), ("Sprint", "X1"), ("Status", "offen")];
    let loose = [("Projekt", "WZG")];
    let cases = [
        (&planned[..], "eingeplant", "X1"),
        (&open[..], "eingeplant", "X1"),
        (&loose[..], "offen", "–"),
    ];
    for (i, (fields, status, sprint)) in cases.into_iter().enumerate() {
        ticket(root, fields).expect("anlegen");
        let nr = format!("B-{:03}", i + 5);
        let text = doc(root, &format!("backlog/{nr}-neu.md"));
        assert!(text.contains(&format!("- **Status:** {status}\n")), "{text}");
        let index = doc(root, "backlog/README.md");
        let row = format!("| [{nr}]({nr}-neu.md) | DEV | Idee | mittel | {status} | {sprint} |");
        assert!(index.contains(&row), "{index}");
    }
}
