//! Was zum Paket einer gemalten Ebene gehört: ihre Landschaft, die Gegner und Bosse ihrer Tiefe und, wenn die Insel dort ihren
//! Bau hat, der Endboss. Ein neues Blatt unter `gegner/` oder `bosse/` fällt über seine Art von selbst in sein Paket.

use std::sync::Arc;

use k3c_data::{Data, Source};

use crate::actors::catalog::{Catalog, load_catalog};
use crate::art::Painted;
use crate::art::packs::{Book, Lair, Need};
use crate::local::worlds::game_data;
use crate::world::{painted_pieces, painted_ready};

/// Kennt die Arten je Tiefe und ihre Blätter.
pub struct Planner {
    cat: Catalog,
    data: Arc<Data>,
}

impl Planner {
    pub fn open() -> Result<Planner, String> {
        Ok(Planner {
            cat: load_catalog(&Source::from_env()).map_err(|e| e.to_string())?,
            data: game_data().map_err(|e| e.to_string())?,
        })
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
            Lair::Usual => b.depth == depth,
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
        // Der Ersatz einer Welt kann ausfallen, dann zeigt sie die Basis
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
        Ok(out)
    }

    fn check(&self, level: &str, art: &Painted) -> Result<(), String> {
        painted_ready(level, art)
    }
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
#[path = "levels_painted_tests.rs"]
mod levels_painted_tests;
