//! Welches Reittier wo steht (B-1423): An der Oberfläche wechseln sich die Tiere der Welt von Insel zu Insel ab, in den Tiefen
//! nennt `depthMounts` das Tier. Je Stufe höchstens ein Gatter.
use std::sync::Arc;

use k3c_data::Data;
use k3c_rng::Rng;

use crate::boss::endboss::lair_x;
use crate::cargo::Bay;
use crate::island::Island;
use crate::merchant::merchant_x;
use crate::state::World;
use crate::state::mount_view::MountGate;
use crate::world::lava::lava_strips;
use crate::world::ship::harbor;
use crate::world::vein::is_vein;
use crate::world::{hub_of, vals};

/// Abstand des Gatters zum Rand der Welt in Units.
pub const EDGE_MARGIN_UNITS: f64 = 10.0;

/// So viel Platz bleibt hinter einer Mauer für das Lager frei (`island::houses`).
const STORAGE_ROOM: f64 = 14.0;

/// Wo das Gatter stehen darf (von, bis): nicht am Rand und nicht im Weckbereich des Endbosses oder dahinter.
pub fn span_of(w: &World, range: f64) -> (f64, f64) {
    let (lo, hi) = (
        EDGE_MARGIN_UNITS,
        (w.width_units - EDGE_MARGIN_UNITS).max(EDGE_MARGIN_UNITS),
    );
    let (Some(lair), Some(boss)) = (lair_x(w), w.lair_boss.as_ref()) else {
        return (lo, hi);
    };
    let away = boss.lair.trigger_units + range;
    if lair > w.hub_x {
        (lo, hi.min(lair - away).max(lo))
    } else {
        (lo.max(lair + away).min(hi), hi)
    }
}

/// Der Ort des Gatters (Units) zwischen `lo` und `hi`: deterministisch aus Insel-Seed und Tiefe, mindestens `min_dist` vom
/// Hub. Gibt es links und rechts vom Hub Platz, entscheidet die Länge der Streifen; passt keiner, steht das Gatter am weiter
/// entfernten Ende.
pub fn gate_x(seed: &str, depth: i64, (lo, hi): (f64, f64), hub_x: f64, min_dist: f64) -> f64 {
    let left = (hub_x - min_dist >= lo).then_some((lo, (hub_x - min_dist).min(hi)));
    let right = (hub_x + min_dist <= hi).then_some(((hub_x + min_dist).max(lo), hi));
    let len = |s: Option<(f64, f64)>| s.map_or(0.0, |(a, b)| (b - a).max(0.0));
    let total = len(left) + len(right);
    let mut rng = Rng::new(&format!("{seed}|mountGate|{depth}"));
    let r = rng.next();
    if total <= 0.0 {
        return match (left, right) {
            (Some((a, _)), _) => a,
            (_, Some((_, b))) => b,
            _ if (hub_x - lo).abs() >= (hi - hub_x).abs() => lo,
            _ => hi,
        };
    }
    let mut t = r * total;
    for (a, b) in [left, right].into_iter().flatten() {
        let l = (b - a).max(0.0);
        if t <= l {
            return a + t;
        }
        t -= l;
    }
    hi
}

/// Strecken, in denen das Gatter mit der Reichweite `range` stört: Am Gatter kauft die Zahltaste das Reittier, dort ließe sich
/// sonst nichts bauen, niemand anwerben und keine Stufe wechseln (B-1391, B-1423). Hinter jeder Mauer bleibt Platz fürs Lager;
/// auf Lava steht es nie. Bäume zählen nicht: Im Wald steht überall einer.
fn taken(w: &World, range: f64) -> Vec<(f64, f64)> {
    let v = vals(w);
    let reach = range + v.economy.pay_range_units;
    let sites = w.sites.iter().map(|s| {
        let inside = if s.kind == "wall" { STORAGE_ROOM } else { reach };
        let (left, right) = if s.x < w.hub_x {
            (reach, inside)
        } else {
            (inside, reach)
        };
        (s.x - left, s.x + right)
    });
    let marks = ["portal", "exit", "harbor", "chest"];
    let marks = w.level.entities.iter().filter(|e| marks.contains(&e.kind.as_str()));
    let veins = w.nodes.iter().filter(|n| is_vein(&v, n)).map(|n| n.x);
    let trade = ["buy", "sell"].map(|side| merchant_x(w, side)).into_iter();
    let trade = trade.filter(|_| w.biome.depth == hub_of(w).merchant.only_depth);
    let spots = marks
        .map(|e| e.x)
        .chain(w.camps.iter().map(|c| c.x))
        .chain(veins)
        .chain(trade);
    let hut = w.hermit.as_ref().and_then(|h| h.hut.as_ref());
    sites
        .chain(spots.map(|x| (x - reach, x + reach)))
        .chain(hut.map(|h| (h.x - h.range - range, h.x + h.range + range)))
        .chain(lava_strips(w).map(|(a, b)| (a - range, b + range)))
        .collect()
}

/// Der freie Platz nächst `x` außerhalb von `taken`; reicht er nicht, zählt der Mindestabstand zum Hub nicht mehr. `None`: Es
/// gibt keinen.
fn nearest_free(w: &World, x: f64, range: f64, min_dist: f64, taken: &[(f64, f64)]) -> Option<f64> {
    let (lo, hi) = span_of(w, range);
    let nearest = |min: f64| {
        let ends = taken.iter().flat_map(|(a, b)| [*a, *b]);
        [x, w.hub_x - min, w.hub_x + min]
            .into_iter()
            .chain(ends)
            .filter(|c| (lo..=hi).contains(c) && (c - w.hub_x).abs() >= min)
            .filter(|c| taken.iter().all(|(a, b)| *c <= *a || *c >= *b))
            .min_by(|a, b| (a - x).abs().total_cmp(&(b - x).abs()))
    };
    nearest(min_dist).or_else(|| nearest(0.0))
}

impl Island {
    /// Rückt die Gatter von allem ab, was dort schon steht; Aufruf, wenn alle Plätze der Stufen stehen. Ohne freien Platz hat die
    /// Stufe kein Gatter: Sonst zahlte jemand versehentlich für ein Reittier.
    pub fn clear_mount_gates(&mut self, data: &Data) {
        let min = data.mounts.mount_gate.min_hub_distance_units;
        let (dock, bays) = self.bay_strips(data.mounts.mount_gate.range_units);
        for (wi, w) in self.stages.iter_mut().enumerate() {
            let Some(mut g) = w.mount_gate.take() else { continue };
            let mut taken = taken(w, g.range);
            if wi == dock {
                taken.extend(&bays);
            }
            if let Some(x) = nearest_free(w, g.x, g.range, min, &taken) {
                g.x = x;
                w.mount_gate = Some(g);
            } else {
                eprintln!(
                    "🤒 Kein Platz für das Reittier-Gatter insel={} tiefe={} tier={}",
                    self.id, w.biome.depth, g.mount
                );
            }
        }
    }

    /// Stufe des Hafens und die Strecken seiner Ladeplätze, wie die Fracht sie rechnet; ohne Fracht keine.
    fn bay_strips(&self, range: f64) -> (usize, Vec<(f64, f64)>) {
        let (Some(cfg), Some((wi, si))) = (self.cargo.cfg.as_ref(), harbor(self)) else {
            return (0, Vec::new());
        };
        let (ship, reach) = (self.stages[wi].sites[si].x, cfg.bay_range_units + range);
        let at = Bay::ALL.map(|bay| ship + bay.offset(cfg));
        (wi, at.map(|x| (x - reach, x + reach)).to_vec())
    }

    /// Stellt die Reittiere der Insel auf (Aufruf beim Bauen der Insel): Katalog in alle Stufen, je Stufe ihr Gatter. Ohne
    /// native Regeln gilt nur die Ausdauer aus den Daten.
    pub fn enable_mounts(&mut self, data: &Data) {
        for w in &mut self.stages {
            w.stamina.clone_from(&data.mounts.stamina); // B-1388: in jeder Welt aus mounts.json, nicht aus dem Code
        }
        if !self.values().native_rules {
            return;
        }
        let number = self.world.islands.iter().position(|d| d.id == self.island_id);
        let own = &self.world.features.mounts;
        let own = own.get(number.unwrap_or(0) % own.len().max(1));
        let cfg = Arc::new(data.mounts.clone());
        let gate = &cfg.mount_gate;
        for w in &mut self.stages {
            w.mounts_cfg = Some(Arc::clone(&cfg));
            let depth = w.biome.depth;
            let id = if depth == 0 { own } else { cfg.depth_mounts.get(&depth) };
            let Some(entry) = id.and_then(|id| cfg.entry(id)) else {
                continue;
            };
            let span = span_of(w, gate.range_units);
            w.mount_gate = Some(MountGate {
                x: gate_x(&self.seed, depth, span, w.hub_x, gate.min_hub_distance_units),
                range: gate.range_units,
                price: entry.price,
                mount: entry.id.clone(),
                sprite: entry.sprite.clone(),
                ..MountGate::default()
            });
        }
    }
}
