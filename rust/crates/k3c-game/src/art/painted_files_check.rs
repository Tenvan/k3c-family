//! Prüft ein gemaltes Stück beim Start: Manifest lesbar, jede Datei da und nicht leer. Pixel liest erst das Paket.

use super::{Files, Job};

impl Files {
    /// Was dem Stück `id` fehlt; `None`, wenn alles da liegt.
    pub fn flaw(&self, id: &str) -> Option<String> {
        match self.pieces.get(id) {
            None => Some("fehlt".to_string()),
            Some(Err(e)) => Some(e.clone()),
            Some(Ok(jobs)) => jobs.iter().find_map(|j| j.lost_file()),
        }
    }
}

impl Job {
    /// Die erste Datei der Bewegung, die fehlt oder leer ist.
    fn lost_file(&self) -> Option<String> {
        let r = &self.row;
        let mut names = [Some(&r.datei), r.normalen.as_ref(), r.glut.as_ref()]
            .into_iter()
            .flatten();
        let lost = names.find(|n| {
            let meta = std::fs::metadata(self.dir.join(n));
            !meta.is_ok_and(|m| m.is_file() && m.len() > 0)
        })?;
        Some(format!("{lost} fehlt oder ist leer"))
    }
}
