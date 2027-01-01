//! Package art lädt die Grafik des Spiels: die gemalten Ebenen (`public/grafik/gemalt`, `packs`), einzelne Bilder (`stills`) und
//! die Schriften. Fachmodule holen hier ihre Bilder; kein Fachmodul liest Dateien selbst.

pub mod arms;
#[cfg(test)]
pub mod asked;
mod background;
pub mod boss_ground;
pub mod brush;
pub mod chartpack;
pub mod cloak;
pub(crate) mod complete;
mod datafile;
#[cfg(test)]
pub mod dry;
pub mod effect_sheets;
pub mod flashes;
mod font;
#[cfg(test)]
mod font_tests;
pub mod gauge;
pub mod gilt;
pub mod ink;
mod library;
mod outline;
#[cfg(test)]
mod outline_tests;
mod pack_dress;
mod pack_homes;
mod pack_load;
mod pack_need;
mod pack_river;
pub mod packs;
#[cfg(test)]
pub mod packs_testutil;
mod painted;
pub(crate) mod painted_files;
mod png;
pub mod pngio;
#[cfg(test)]
pub mod record;
mod regrid;
mod riders;
pub mod skins;
pub mod spelltime;
mod stills;
#[cfg(test)]
mod stills_tests;
#[cfg(test)]
pub mod testutil;
mod voyage;
#[cfg(test)]
mod voyage_tests;
mod worldview;
#[cfg(test)]
mod worldview_tests;

use std::fmt;

/// Spiel-Pixel je Unit; Höhen in data/paper.json stehen in Spiel-Pixeln.
pub const UNIT_PX: f64 = 32.0;

pub use font::{Font, LINE_SPACING, load_font};
pub use library::{
    Config, DEFAULT_FONT_PATH, DEFAULT_GRAFIK_DIR, Library, PLAIN_FONT_PATH, TITLE_FONT_PATH, default_config,
    repo_config,
};
pub use outline::{OUTLINE4, OUTLINE8, OutlineCache, outline_pad, outline_stroke, scale_alpha};
pub use painted::{Clip, Painted, STILL};
pub use png::read_png;
#[cfg(test)]
pub use riders::trail_of;
pub use riders::{HORSE, Monarch, QUEEN, rider_sheets};
pub use stills::Stills;
pub use voyage::voyage_seconds;
pub use worldview::{
    DESIGN, LAYERS, STAND, STANDARD_WORLD, View, WorldViews, crop, draw_bar, draw_view, place, shift, stamp_on,
};

/// Fehler beim Laden der Schrift; die Meldung nennt immer den Pfad.
#[derive(Debug)]
pub enum ArtError {
    Missing(String),
    Broken(String),
}

impl fmt::Display for ArtError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Missing(m) => write!(f, "fehlende Grafik: {m}"),
            Self::Broken(m) => write!(f, "{m}"),
        }
    }
}

impl std::error::Error for ArtError {}
