//! B-1464: Der Projektstatus folgt der Arbeit: Bekommt ein Projekt Arbeit, wird es aktiv; ist sein letzter Sprint
//! erledigt und kein Ticket mehr offen, wird es erledigt. Läuft nach der eigentlichen Änderung; ein Fehler hier meldet
//! sie nicht als gescheitert.

use std::collections::BTreeMap;
use std::path::Path;

use super::edit::head_fields;
use super::planning::{Data, load};
use super::projects::{find_project, set_project};
use super::store::ChangeSet;
use super::store_resolve::resolve;

/// Sammelprojekt der Abnahmen: wird nie von selbst erledigt.
const NEVER_DONE: &str = "ABN";

/// Was die Änderung an der Arbeit des Projekts bedeutet.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Work {
    /// Neuer Sprint oder neues Ticket: weckt ein erledigtes Projekt, ein ruhendes bleibt ruhend.
    Planned,
    Arrives,
    SprintDone,
}

/// Die Bedeutung einer Feldänderung: Sprint aktiv oder Session in Arbeit bringt Arbeit, ein erledigter Sprint nimmt sie.
pub fn work_of(kind: &str, values: &BTreeMap<String, String>) -> Option<Work> {
    match (kind, values.get("Status")?.as_str()) {
        ("sprint", "aktiv") | ("session", "in Arbeit") => Some(Work::Arrives),
        ("sprint", "erledigt") | ("ticket", "erledigt" | "verworfen") => Some(Work::SprintDone),
        _ => None,
    }
}

/// Das Projekt eines Tickets, Sprints oder einer Session (`NW18.1` gehört zu `NW18`).
pub fn project_of(root: &Path, id: &str) -> Option<String> {
    if id.starts_with("B-") {
        let text = std::fs::read_to_string(root.join("docs").join(resolve(root, id).ok()?.rel)).ok()?;
        return head_fields(&text).remove("Projekt").filter(|p| p != "–");
    }
    let sprint = id.split('.').next().unwrap_or(id);
    let data = load(root).ok()?;
    data.projects
        .iter()
        .find(|p| p.sprints.iter().any(|s| s == sprint))
        .map(|p| p.id.clone())
}

fn next_status(data: &Data, id: &str, work: Work) -> Option<&'static str> {
    let p = find_project(&data.projects, id)?;
    match work {
        Work::Planned => (p.status == "erledigt").then_some("aktiv"),
        Work::Arrives => (p.status != "aktiv").then_some("aktiv"),
        Work::SprintDone => {
            let open_sprint = p
                .sprints
                .iter()
                .any(|s| data.sprints.iter().any(|x| &x.id == s && x.status != "erledigt"));
            let open_ticket = data
                .tickets
                .iter()
                .any(|t| t.project == id && t.status != "erledigt" && t.status != "verworfen");
            (p.status == "aktiv" && id != NEVER_DONE && !p.sprints.is_empty() && !open_sprint && !open_ticket)
                .then_some("erledigt")
        }
    }
}

/// Zieht den Status von `project` nach; liefert die Meldung für die Antwort, wenn sich etwas geändert hat.
/// Der Aufrufer hält die Schreibsperre.
pub fn follow_project(root: &Path, project: &str, work: Work) -> Option<String> {
    let status = next_status(&load(root).ok()?, project, work)?;
    let write = || -> Result<(), String> {
        let mut c = ChangeSet::new(root);
        let values = [("Status".to_owned(), status.to_owned())].into();
        set_project(&mut c, &resolve(root, project)?, &values)?;
        c.apply()
    };
    Some(match write() {
        Ok(()) => format!("Projekt {project} ist jetzt {status}"),
        Err(e) => format!("Projekt {project} ließ sich nicht auf {status} setzen: {e}"),
    })
}

#[cfg(test)]
#[path = "project_status_tests.rs"]
mod tests;
