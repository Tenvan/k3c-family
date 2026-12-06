//! Port von `native/k3c-game/actors/levels.go`.
//!
//! Sheets je Level (view.AssetSource): nur die requisite-Figuren, die in der Welt vorkommen können, statt aller
//! (B-797-Review: der Kristallherz-Boss allein sind 6 MiB). Quelle sind die Daten: Gegner des Bioms (Portal, Nacht),
//! alle Gegner der Tiefe (enemies.json › depth: Elite, Händler-Überfall), Bosse der Tiefe (bosses.json, wie
//! engine/sim/boss_data.go nach World.Biome.Depth) und ihre Beschwörungen. Dev-Spawns beliebiger Arten deckt das nicht.

use std::collections::BTreeMap;

use k3c_sim::state::World as SimWorld;

use super::catalog::{BossEntry, Catalog, Look, skinned};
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
        let mut push = |l: Option<&Look>| {
            if let Some(l) = l.map(|l| skinned(l.clone(), skins))
                && l.sheet
            {
                out.push(l.asset);
            }
        };
        for k in kinds {
            push(self.enemies.get(k));
        }
        for l in self.level_bosses(w) {
            push(Some(l));
        }
        if let Some(b) = &w.lair_boss {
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

    /// Die Sheet-Assets der Bosse, die in der Welt w vorkommen können (Teilmenge von `level_sheets`; beim Ersatz-Boss
    /// das Sheet der Basisart). Fehlt eines, erscheint der Boss als Platzhalter (B-1322).
    pub fn boss_sheets(&self, w: &SimWorld, skins: Option<&Skins>) -> Vec<String> {
        self.level_bosses(w)
            .map(|l| skinned(l.clone(), skins))
            .filter(|l| l.sheet)
            .map(|l| l.asset)
            .collect()
    }

    /// Looks der Bosse der Tiefe und des Endbosses der Insel; der kann aus einer anderen Tiefe stammen als das Biom
    /// (B-981, B-993).
    fn level_bosses<'a>(&'a self, w: &'a SimWorld) -> impl Iterator<Item = &'a Look> {
        let depth = self.depth_bosses.get(&w.biome.depth).into_iter().flatten();
        depth
            .chain(w.lair_boss.as_ref().map(|b| &b.id))
            .filter_map(|id| self.bosses.get(id))
    }
}

#[cfg(test)]
#[path = "levels_tests.rs"]
mod levels_tests;
