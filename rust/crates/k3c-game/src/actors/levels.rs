//! Port von `native/k3c-game/actors/levels.go`.
//!
//! Sheets je Level (view.AssetSource): nur die requisite-Figuren, die in der Welt vorkommen können, statt aller
//! (B-797-Review: der Kristallherz-Boss allein sind 6 MiB). Quelle sind die Daten: Gegner des Bioms (Portal, Nacht),
//! alle Gegner der Tiefe (enemies.json › depth: Elite, Händler-Überfall), Bosse der Tiefe (bosses.json, wie
//! engine/sim/boss_data.go nach World.Biome.Depth) und ihre Beschwörungen. Dev-Spawns beliebiger Arten deckt das nicht.

use std::collections::BTreeMap;

use k3c_sim::state::World as SimWorld;

use super::catalog::{BossEntry, Catalog, skinned};
use crate::art::skins::Skins;

type ByDepth = BTreeMap<i64, Vec<String>>;

/// byDepth ordnet die Gegner-Arten (Rohdaten aus enemies.json, Schlüssel ohne depth wie "notes" fallen weg) und die
/// Bosse samt Beschwörungen ihrer Tiefe zu.
pub fn by_depth(enemies: &BTreeMap<String, serde_json::Value>, bosses: &[BossEntry]) -> (ByDepth, ByDepth) {
    let (mut kinds, mut ids): (ByDepth, ByDepth) = Default::default();
    for (kind, raw) in enemies {
        if let Some(d) = raw
            .as_object()
            .and_then(|o| o.get("depth"))
            .and_then(serde_json::Value::as_i64)
        {
            kinds.entry(d).or_default().push(kind.clone());
        }
    }
    for b in bosses {
        ids.entry(b.depth).or_default().push(b.id.clone());
        let abilities = std::iter::once(&b.ability).chain(b.phases.iter().map(|p| &p.ability));
        for a in abilities.flatten() {
            if !a.enemy.is_empty() {
                kinds.entry(b.depth).or_default().push(a.enemy.clone());
            }
        }
    }
    (kinds, ids)
}

impl Catalog {
    /// LevelSheets nennt die Sheet-Assets der Figuren, die in der Welt w vorkommen können, sortiert und je einmal.
    /// Go: ohne Welt (`nil`) alle (`sheet_assets`); in Rust gibt es immer eine Welt, der Aufrufer nimmt sonst
    /// `sheet_assets`. Mit aktiven Welt-Skins steht das Sheet des Ersatzes statt des Basis-Sheets darin (B-994; nur
    /// die Assets der aktiven Welt).
    pub fn level_sheets(&self, w: &SimWorld, skins: Option<&Skins>) -> Vec<String> {
        let depth = w.biome.depth;
        let mut kinds: Vec<&String> = Vec::new();
        kinds.extend(&w.biome.enemies.portal);
        kinds.extend(&w.biome.enemies.night);
        if let Some(k) = self.depth_kinds.get(&depth) {
            kinds.extend(k);
        }
        let mut out: Vec<String> = Vec::new();
        let mut push = |l: Option<&super::catalog::Look>| {
            if let Some(l) = l.map(|l| skinned(l.clone(), skins))
                && l.sheet
            {
                out.push(l.asset);
            }
        };
        for k in kinds {
            push(self.enemies.get(k));
        }
        if let Some(ids) = self.depth_bosses.get(&depth) {
            for id in ids {
                push(self.bosses.get(id));
            }
        }
        // Der Endboss der Insel kann aus einer anderen Tiefe stammen als das Biom (B-981, B-993).
        if let Some(b) = &w.lair_boss {
            push(self.bosses.get(&b.id));
            let phases = b.phases.iter().filter_map(|p| p.ability.as_ref());
            for a in std::iter::once(&b.ability).chain(phases) {
                push(self.enemies.get(&a.enemy));
            }
        }
        for l in self.troops.values() {
            if l.sheet {
                out.push(l.asset.clone());
            }
        }
        out.sort_unstable();
        out.dedup();
        out
    }
}

#[cfg(test)]
#[path = "levels_tests.rs"]
mod levels_tests;
