//! B-1464: Regeln des Projektstatus.

use std::collections::BTreeMap;

use super::super::create_fixtures::{new_project, new_sprint};
use super::super::edit::set;
use super::super::fixtures::{repo, values};
use super::super::projects::{find_project, load_projects};
use super::{Work, work_of};

fn status(v: &str) -> BTreeMap<String, String> {
    [("Status".to_owned(), v.to_owned())].into()
}

#[test]
fn aktiver_sprint_und_session_in_arbeit_bringen_arbeit() {
    assert_eq!(work_of("sprint", &status("aktiv")), Some(Work::Arrives));
    assert_eq!(work_of("session", &status("in Arbeit")), Some(Work::Arrives));
    assert_eq!(work_of("sprint", &status("erledigt")), Some(Work::SprintDone));
    assert_eq!(work_of("ticket", &status("erledigt")), Some(Work::SprintDone));
    assert_eq!(work_of("session", &status("fertig")), None);
}

#[test]
fn letzter_sprint_erledigt_und_neuer_sprint_reaktiviert() {
    let tmp = repo();
    let root = tmp.path();
    new_project(root, "GRA", "grafik");
    new_sprint(root, "GR1", &[("Projekt", "GRA")]);
    let out = set(root, "GR1", &values(&[("Status", "erledigt")])).expect("set");
    assert!(out.contains("Projekt GRA ist jetzt erledigt"), "{out}");
    new_sprint(root, "GR2", &[("Projekt", "GRA")]);
    let projects = load_projects(root);
    assert_eq!(find_project(&projects, "GRA").expect("GRA").status, "aktiv");
}

#[test]
fn neues_ticket_laesst_ein_ruhendes_projekt_ruhen() {
    let tmp = repo();
    let root = tmp.path();
    new_project(root, "GRA", "grafik");
    set(root, "GRA", &values(&[("Status", "ruht")])).expect("set");
    new_sprint(root, "GR1", &[("Projekt", "GRA")]);
    assert_eq!(find_project(&load_projects(root), "GRA").expect("GRA").status, "ruht");
}
