//! Hilfen für Tests: Temp-Ordner liegen im Repo (Regel „Schreiben nur im Repo“).

use std::fs;
use std::path::{Path, PathBuf};

/// Wurzel des Checkouts, vier Ebenen über dem Crate.
pub(crate) fn checkout_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .ancestors()
        .nth(4)
        .expect("Crate liegt vier Ebenen unter der Wurzel")
        .to_path_buf()
}

/// Frischer Temp-Ordner unter `K3C_TMP`, sonst `<Repo>/.work/tmp`; er wird beim Fallenlassen gelöscht.
pub(crate) fn tempdir() -> tempfile::TempDir {
    let base = std::env::var_os("K3C_TMP")
        .filter(|v| !v.is_empty())
        .map_or_else(|| checkout_root().join(".work").join("tmp"), PathBuf::from);
    fs::create_dir_all(&base).expect("Temp-Basis anlegen");
    tempfile::Builder::new()
        .prefix("k3c-ticket-")
        .tempdir_in(base)
        .expect("Temp-Ordner anlegen")
}
