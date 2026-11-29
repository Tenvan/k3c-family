//! Lesende Teile des früheren Asset-Studios im Bereich Assets (Port von `app_studio.go`): Sound und Quellen über
//! `studioview`. Ändern bleibt Sache der MCP-Tools `assets_*`. `StudioWeltSicht` liegt in `assets.rs`.

use super::App;
use crate::studioview::{self, Quellen, SoundEintrag};

#[cfg(test)]
#[path = "studio_tests.rs"]
mod tests;

impl App {
    /// Die Sound-Slots mit Status und Dateien (Methode `StudioSounds`).
    pub fn studio_sounds(&self) -> Result<Vec<SoundEintrag>, String> {
        self.wait();
        studioview::sounds(&self.root)
    }

    /// Eine Audiodatei unter `public/` als Data-URL zum Anhören (Methode `StudioSoundData`).
    pub fn studio_sound_data(&self, path: &str) -> Result<String, String> {
        self.wait();
        studioview::sound_data(&self.root, path)
    }

    /// Katalog und Recherche-Treffer (Methode `StudioSources`).
    pub fn studio_sources(&self) -> Result<Quellen, String> {
        self.wait();
        studioview::sources(&self.root)
    }
}
