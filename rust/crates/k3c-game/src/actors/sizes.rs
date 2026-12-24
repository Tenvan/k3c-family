//! Größenstufen für Figuren (LA1.1): Höhe der Truppen, Gegner und Bosse aus `data/sizes.json`, damit ihre sichtbare
//! Höhe Stufe × Monarchenhöhe ist. Gebäude und Objekte skaliert die Library (`art/scales.rs`). Der Monarch bleibt der
//! Bezugswert und behält seine Höhe.

use k3c_data::Fehler;
use k3c_data::sizes::Sizes;

use super::catalog::{BOSS_ASSETS, BossEntry, Catalog, Look, UNIT_PX};

/// Stufe der gemalten Endbosse; das Papierblatt eines solchen Bosses behält die Höhe der Stufe `PAPER_BOSS`, die Papierwelten
/// bleiben, wie sie sind.
const END_BOSS: &str = "endboss";
const PAPER_BOSS: &str = "boss";

/// Letzter Schritt des Katalogs: Größenstufen (Profil mit `sizes`), danach die Ersatz-Bosse, deren Bezug die endgültige
/// Höhe der Basisart ist.
pub fn finish(c: &mut Catalog, read: &dyn Fn(&str) -> Result<String, Fehler>, bosses: &[BossEntry], stand_in: f64) {
    if k3c_data::look::current().sizes
        && let Some(z) = read("sizes.json").ok().and_then(|raw| k3c_data::sizes::load(&raw).ok())
    {
        apply(c, &z);
    }
    scale_stand_ins(c, bosses, stand_in);
}

/// Setzt die Höhe jedes Bosses ohne eigenes Asset auf `factor` mal die Höhe seiner Basisart (B-993).
fn scale_stand_ins(c: &mut Catalog, bosses: &[BossEntry], factor: f64) {
    for b in bosses {
        if BOSS_ASSETS.iter().any(|(id, _)| *id == b.id) {
            continue;
        }
        if let Some(base) = c.enemies.get(&b.base).map(|l| l.height)
            && let Some(l) = c.bosses.get_mut(&b.id)
        {
            l.height = base * factor;
        }
    }
}

/// Setzt die Höhe jedes Looks mit Stufe; Bosse nur, wenn sie ein eigenes Boss-Asset haben (Endbosse ohne eigenes Asset
/// richten sich nach der Basisart, `scale_stand_ins`).
pub fn apply(c: &mut Catalog, sizes: &Sizes) {
    for l in c.troops.values_mut().chain(c.enemies.values_mut()) {
        set(l, sizes);
    }
    for l in c.bosses.values_mut().filter(|l| l.asset.starts_with("bosse/")) {
        set(l, sizes);
    }
}

fn set(l: &mut Look, sizes: &Sizes) {
    let of = sizes.assets.get(&l.asset);
    let px = match (of, sizes.stages.get(PAPER_BOSS)) {
        (Some(a), Some(s)) if a.stage == END_BOSS => Some(s.m * sizes.reference_px / a.visible),
        _ => sizes.frame_px(&l.asset),
    };
    if let Some(px) = px {
        l.height = px / UNIT_PX;
    }
}

#[cfg(test)]
#[path = "sizes_tests.rs"]
mod tests;
