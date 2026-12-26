//! Was zum Paket einer gemalten Ebene gehört: ihre Landschaft, die Gegner und Bosse ihrer Tiefe und, wenn die Insel dort ihren
//! Bau hat, der Endboss. Ein neues Blatt unter `gegner/` oder `bosse/` fällt über seine Art von selbst in sein Paket.

use std::collections::BTreeMap;
use std::path::Path;
use std::sync::Arc;

use k3c_data::{Data, Source};

use crate::actors::catalog::{Catalog, load_catalog};
use crate::art::Painted;
use crate::art::packs::{Book, Lair, Need, River};
use crate::local::worlds::{game_data, worlds_fs, worlds_source};
use crate::props::boss_ground;
use crate::world::{painted_pieces, painted_ready, painted_river};

/// Kennt die Arten je Tiefe und ihre Blätter.
pub struct Planner {
    cat: Catalog,
    data: Arc<Data>,
    /// Reittier je Welt (`features.mount` der Welt-Dateien).
    mounts: BTreeMap<String, String>,
}

impl Planner {
    /// Mit den Welten, die das Spiel anbietet.
    pub fn open() -> Result<Planner, String> {
        Planner::open_in(worlds_fs().dir.as_deref())
    }

    /// Mit den Welten des Ordners `worlds`.
    pub fn open_in(worlds: Option<&Path>) -> Result<Planner, String> {
        Ok(Planner {
            cat: load_catalog(&Source::from_env()).map_err(|e| e.to_string())?,
            data: game_data().map_err(|e| e.to_string())?,
            mounts: worlds.map(mounts_in).unwrap_or_default(),
        })
    }

    /// Für Tests: mit den Welten unter `data/worlds`.
    #[cfg(test)]
    pub fn of_repo() -> Planner {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/worlds");
        Planner::open_in(Some(&dir)).unwrap()
    }

    /// Das eigene Reittier der Welt `world`.
    pub fn mount_of(&self, world: &str) -> Option<&String> {
        self.mounts.get(world)
    }

    /// Gegner der Ebene samt denen, die ihre Bosse rufen.
    fn enemies<'a>(&'a self, need: &'a Need, depth: i64) -> Vec<&'a String> {
        let mut out: Vec<&String> = self.cat.depth_kinds.get(&depth).into_iter().flatten().collect();
        for b in self.data.biomes.iter().filter(|b| b.id == need.level) {
            out.extend(b.enemies.portal.iter().chain(&b.enemies.night));
        }
        for b in self.lairs(need, depth) {
            let phases = b.phases.iter().filter_map(|p| p.ability.as_ref());
            out.extend(std::iter::once(&b.ability).chain(phases).map(|a| &a.enemy));
        }
        out
    }

    /// Endbosse, die in der Ebene stehen können.
    fn lairs<'a>(&'a self, need: &'a Need, depth: i64) -> impl Iterator<Item = &'a k3c_data::bosses::BossData> {
        self.data.bosses.end_bosses.iter().filter(move |b| match &need.lair {
            Lair::None => false,
            Lair::Boss(id) => b.id == *id,
            Lair::Usual | Lair::Guest => b.depth == depth,
        })
    }
}

impl Planner {
    /// Blätter der Gegner und Bosse einer Ebene.
    fn creatures(&self, need: &Need) -> Result<Vec<String>, String> {
        let biome = self.data.biomes.iter().find(|b| b.id == need.level);
        let depth = biome.ok_or_else(|| format!("Ebene {:?} unbekannt", need.level))?.depth;
        let bosses = self.data.bosses.bosses.iter().filter(|b| b.depth == depth);
        let bosses: Vec<_> = bosses.chain(self.lairs(need, depth)).collect();
        let mut looks: Vec<&str> = Vec::new();
        let kinds = self.enemies(need, depth);
        looks.extend(
            kinds
                .into_iter()
                .filter_map(|k| Some(self.cat.enemies.get(k)?.asset.as_str())),
        );
        looks.extend(
            bosses
                .iter()
                .filter_map(|b| Some(self.cat.bosses.get(&b.id)?.asset.as_str())),
        );
        // Fehlt der Ersatz einer Welt oder ist er kaputt, lädt die Basis (`Packs::pick`)
        let mut out: Vec<String> = looks.iter().filter_map(|a| need.skins.get(*a).cloned()).collect();
        out.extend(looks.into_iter().map(String::from));
        out.extend(bosses.iter().map(|b| own_sheet(&b.name)));
        Ok(out)
    }
}

impl Book for Planner {
    fn pieces(&self, need: &Need) -> Result<Vec<String>, String> {
        let mut out = painted_pieces(&need.level)?;
        out.extend(self.creatures(need)?);
        if matches!(need.lair, Lair::Boss(_) | Lair::Usual) {
            out.extend(boss_ground::sheets(&need.level)); // NW8.4: das Gebiet nur mit Bau
        }
        // Das Gatter mit dem Tier der Welt steht nur an der Oberfläche; ihre Reiter laden mit den Spielern
        let surface = self.data.biomes.iter().any(|b| b.id == need.level && b.depth == 0);
        let world = need.world.as_deref().filter(|_| surface);
        let mount = world.and_then(|w| self.mount_of(w));
        out.extend(mount.and_then(|id| self.cat.world_mounts.get(id)).cloned());
        Ok(out)
    }

    fn river(&self, level: &str) -> Option<River> {
        painted_river(level)
    }

    fn check(&self, level: &str, art: &Painted) -> Result<(), String> {
        painted_ready(level, art)
    }
}

/// Reittier je Welt aus den Dateien in `dir`. Eine unlesbare Welt fehlt hier; spielbar ist sie ohnehin nicht.
fn mounts_in(dir: &Path) -> BTreeMap<String, String> {
    let (Some(src), Ok(files)) = (worlds_source(Some(dir)), std::fs::read_dir(dir)) else {
        return BTreeMap::new();
    };
    files
        .filter_map(|e| {
            let id = e.ok()?.file_name().to_str()?.strip_suffix(".json")?.to_string();
            let raw = src.read(&format!("worlds/{id}.json")).ok()?;
            let mount = k3c_data::world::parse(&raw, &id).ok()?.features.mount?;
            Some((id, mount))
        })
        .collect()
}

/// Eigenes gemaltes Blatt eines Bosses: Der Ordner heißt wie er („Höhlen-Koloss“ → `bosse/hoehlen-koloss`).
fn own_sheet(name: &str) -> String {
    let mut out = String::from("bosse/");
    for c in name.to_lowercase().chars() {
        match c {
            'ä' => out.push_str("ae"),
            'ö' => out.push_str("oe"),
            'ü' => out.push_str("ue"),
            'ß' => out.push_str("ss"),
            ' ' => out.push('-'),
            c => out.push(c),
        }
    }
    out
}

#[cfg(test)]
#[path = "levels_painted_ground_tests.rs"]
mod levels_painted_ground_tests;

#[cfg(test)]
#[path = "levels_painted_list_tests.rs"]
mod levels_painted_list_tests;

#[cfg(test)]
#[path = "levels_painted_tests.rs"]
mod levels_painted_tests;

#[cfg(test)]
#[path = "levels_painted_spare_tests.rs"]
mod levels_painted_spare_tests;

#[cfg(test)]
#[path = "old_art_tests.rs"]
mod old_art_tests;
