//! Grafik-Bibliothek: Schrift, gemalte Ebenen und einzeln geladene Bilder. Hochladen und Freigeben brauchen die
//! Zeichenfläche (`&mut dyn Canvas`).

use std::path::{Path, PathBuf};
use std::rc::Rc;

use k3c_platform::Canvas;

use super::packs::Packs;
use super::painted::Shelf;
use super::{ArtError, Font, Painted, Stills, load_font};

/// Pfade relativ zur Repo-Wurzel (Aufruf über `task rust:game:run`).
pub const DEFAULT_GRAFIK_DIR: &str = "public/grafik";
/// Text, Menüs und Anzeige; Titel und Auswahl in der kräftigeren Schwester (`tools/lettering`).
pub const DEFAULT_FONT_PATH: &str = "public/schrift/k3c-feder.ttf";
pub const TITLE_FONT_PATH: &str = "public/schrift/k3c-feder-titel.ttf";
/// Go Regular: Schrift der Tests und der Messläufe ([`repo_config`]).
pub const PLAIN_FONT_PATH: &str = "public/schrift/k3c.ttf";
/// Umgebungsvariable des Grafik-Ordners für [`repo_config`].
const GRAFIK_ENV: &str = "K3C_GRAFIK_DIR";

/// Config sagt, woher die Grafik kommt. `strict_font`: fehlende Schrift bricht ab (`default_config`: an, die Schrift liegt
/// eingecheckt unter public/schrift).
#[derive(Debug, Clone, Default, PartialEq)]
pub struct Config {
    pub grafik_dir: PathBuf,
    pub font_path: PathBuf,
    /// Titelschrift; leer = wie `font_path`
    pub title_path: PathBuf,
    pub strict_font: bool,
}

/// Liefert die Pfade im Repo.
pub fn default_config() -> Config {
    Config {
        grafik_dir: DEFAULT_GRAFIK_DIR.into(),
        font_path: DEFAULT_FONT_PATH.into(),
        title_path: TITLE_FONT_PATH.into(),
        strict_font: true,
    }
}

/// Pfade im Repo `root` für Läufe ohne festen Arbeitsordner (Tests, Messungen, Replay): der Grafik-Ordner aus
/// `K3C_GRAFIK_DIR`, sonst `public/grafik`, und eine Schrift für alles.
pub fn repo_config(root: &Path) -> Config {
    let given = std::env::var(GRAFIK_ENV).ok().filter(|s| !s.is_empty());
    Config {
        grafik_dir: given.map_or_else(|| root.join(DEFAULT_GRAFIK_DIR), PathBuf::from),
        font_path: root.join(PLAIN_FONT_PATH),
        title_path: PathBuf::new(),
        strict_font: true,
    }
}

/// Library hält die Schriften dauerhaft und den jüngsten Stand der gemalten Grafik. Nicht nebenläufig: Laden und Zeichnen
/// laufen im Hauptfaden.
pub struct Library {
    pub font: Font,
    /// Titel, Überschriften und Auswahl
    pub title: Font,

    pub(super) cfg: Config,
    /// Gemalte Grafik (Entscheidung 015), der jüngste Stand; `None`, solange nichts geladen ist.
    pub painted: Option<Rc<Painted>>,
    /// Lädt die gemalten Ebenen (nur die geteilte Bibliothek).
    pub packs: Option<Packs>,
    /// Liest den Stand der geteilten Bibliothek mit (nur die Bibliothek der Welt).
    pub shelf: Option<Shelf>,
    /// Einzeln geladene Bilder (`stills.rs`)
    pub stills: Stills,
}

impl Library {
    /// Öffnet die Bibliothek und lädt die Schrift.
    pub fn new(cfg: Config) -> Result<Self, ArtError> {
        let font = load_font(&cfg.font_path, cfg.strict_font)?;
        let plain = cfg.title_path.as_os_str().is_empty();
        let title = load_font(if plain { &cfg.font_path } else { &cfg.title_path }, cfg.strict_font)?;
        Ok(Self {
            font,
            title,
            cfg,
            painted: None,
            packs: None,
            shelf: None,
            stills: Stills::default(),
        })
    }

    /// Lädt an den gemalten Ebenen weiter, höchstens `room` Byte, mit `None` alles.
    pub fn run_packs(&mut self, c: &mut dyn Canvas, room: Option<&mut u64>) {
        if let Some(p) = self.packs.as_mut()
            && p.run(c, room)
        {
            self.painted = Some(p.art());
        }
    }

    /// Die Konfiguration, mit der die Bibliothek geöffnet wurde.
    pub fn config(&self) -> &Config {
        &self.cfg
    }
}
