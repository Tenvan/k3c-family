//! Räumt beim Start des Spiels Spielstände weg, die nie mehr laden (B-1449): beschädigte und solche mit älterer
//! Major-Version, samt Sicherungen. Aufrufen darf das nur der Start des Spiels im Fenster, nie ein Lauf von
//! `k3c-game sim` und nie das Studio.
use std::fs::{read, read_dir, remove_dir, remove_file, symlink_metadata};
use std::path::Path;

use k3c_sim::island::{SaveAge, save_age};

use super::saves::{Saves, is_slot};

/// Ein weggeräumter Spielstand.
#[derive(Debug, Clone, PartialEq)]
pub struct Removed {
    /// Dateiname im Ordner der Spielstände
    pub name: String,
    /// beschädigt, sonst zu alt
    pub damaged: bool,
    /// Was sich nicht löschen ließ, sonst leer
    pub error: String,
}

/// Dateien dieses Namens gelten als Spielstand; mit `_` beginnen Einstellungen, mit `.` halb geschriebene Dateien.
fn is_save_name(name: &str) -> bool {
    name.ends_with(".json") && !name.starts_with(['_', '.'])
}

/// Die Spielstände direkt in `dir` mit ihrem Urteil, nach Name geordnet. Links und Dateien, die sich nicht lesen lassen,
/// fehlen: Was dort steht, ist nicht bekannt.
fn judged(dir: &Path) -> Vec<(String, SaveAge)> {
    let Ok(entries) = read_dir(dir) else {
        return Vec::new();
    };
    let mut out: Vec<(String, SaveAge)> = entries
        .flatten()
        .filter(|e| e.file_type().is_ok_and(|t| t.is_file()))
        .filter_map(|e| e.file_name().into_string().ok())
        .filter(|name| is_save_name(name))
        .filter_map(|name| read(dir.join(&name)).ok().map(|data| (name, save_age(&data))))
        .collect();
    out.sort_by(|a, b| a.0.cmp(&b.0));
    out
}

/// Ein Ordner, kein Link auf einen anderen.
fn is_real_dir(path: &Path) -> bool {
    symlink_metadata(path).is_ok_and(|m| m.is_dir() && !m.is_symlink())
}

impl Saves {
    /// Löscht beschädigte und veraltete Spielstände samt Sicherungen und nennt sie; alles andere bleibt unberührt.
    pub fn remove_unloadable(&self) -> Vec<Removed> {
        let unloadable = |age: &SaveAge| matches!(age, SaveAge::Damaged | SaveAge::Older);
        let gone = judged(&self.dir).into_iter().filter(|(_, age)| unloadable(age));
        gone.map(|(name, age)| {
            let error = self.remove_with_backups(&name).err();
            Removed {
                damaged: age == SaveAge::Damaged,
                error: error.map_or(String::new(), |e| e.to_string()),
                name,
            }
        })
        .collect()
    }

    /// Erst die Sicherungen, dann der Stand: Scheitert etwas, steht er beim nächsten Start noch da und kommt wieder dran.
    fn remove_with_backups(&self, name: &str) -> std::io::Result<()> {
        let slot = name.trim_end_matches(".json");
        let dir = self.backup_dir(slot);
        if is_slot(slot) && is_real_dir(&self.dir.join("backups")) && is_real_dir(&dir) {
            for (backup, age) in judged(&dir) {
                if age != SaveAge::Newer {
                    remove_file(dir.join(backup))?;
                }
            }
            let _ = remove_dir(&dir); // gelingt nur leer: eine neuere Sicherung oder Fremdes hält den Ordner
        }
        remove_file(self.dir.join(name))
    }
}
