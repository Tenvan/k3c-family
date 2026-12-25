//! Ort der Lager (B-1391, materialien-gebaeude.md § 3.2): Auf jeder Seite der Burg steht ein Lager, direkt burgseitig der
//! äußersten gebauten Mauer, als letztes Gebäude. Ohne gebaute Mauer steht der Platz dort, wo er hinter der innersten Mauer
//! stünde. Der Ort folgt nur aus dem Level und den gebauten Mauern und steht nicht im Zustand; Stufe, HP und Zahlstand
//! bleiben am Gebäude. Nur mit nativen Regeln, sonst bleibt das eine Lager aus data/hub.json (Go).
//!
//! Mauern und Türme (auch noch nicht gebaute Plätze) zählen zur Wehranlage: Sie dürfen zwischen Lager und Mauer stehen,
//! wenn dort kein Platz ist, ein anderes Gebäude nur, wenn es keine Lücke für das Lager lässt.

use std::sync::OnceLock;

use k3c_data::Source;
use k3c_data::hub::{HubData, HubSite};
use k3c_data::sizes::{self, SiteWidths};
use k3c_level::rules::Rules;

use super::Island;
use crate::state::common::{outer_wall, sign};
use crate::state::{Site, World};
use crate::unit::spot::effect_x;
use crate::world::vals;

const KIND: &str = "storage";
const SIDES: [f64; 2] = [-1.0, 1.0];
/// Breite einer Platzart ohne Eintrag in data/sizes.json.
const DEFAULT_WIDTH: f64 = 6.0;
/// So nah am Lager steht, wer gerade daran baut.
const AT_SITE: f64 = 1.0;
/// Bis zu diesem Abstand zur Mauer nimmt das Lager einen Platz mit freier Lücke nach allen Seiten.
const NEAR_WALL: f64 = 10.0;
const EPS: f64 = 1e-9;

fn widths() -> &'static SiteWidths {
    static TABLE: OnceLock<SiteWidths> = OnceLock::new();
    TABLE.get_or_init(|| {
        let raw = Source::Embedded.read(sizes::FILE).ok();
        raw.and_then(|r| sizes::load(&r).ok())
            .map(|s| s.sites)
            .unwrap_or_default()
    })
}

fn half_width(kind: &str) -> f64 {
    let fallback = if kind.starts_with("stairs") { 0.0 } else { DEFAULT_WIDTH };
    widths().widths.get(kind).copied().unwrap_or(fallback) / 2.0
}

/// Der äußerste freie Abstand vor `slot` für ein Gebäude der Seite: Zahlabstand zu allen anderen Zielen, Treppen doppelt.
fn free_slot(h: &HubData, r: &Rules, side: f64, slot: f64) -> Option<f64> {
    let gap = r.pay_gap_units;
    let sites = h.sites.iter().chain(&h.island_sites);
    let sites = sites.map(|s| {
        (
            s.offset_units * side,
            if s.kind.starts_with("stairs") { 2.0 * gap } else { gap },
        )
    });
    let trade = [h.merchant.buy_offset_units, h.merchant.sell_offset_units].map(|x| (x * side, gap));
    let taken: Vec<(f64, f64)> = sites
        .chain(trade)
        .chain([(r.site_placement.zone1_tower_units, gap)])
        .collect();
    let steps = (1..).map(|i| slot - f64::from(i) * gap).take_while(|d| *d >= 2.0 * gap);
    steps
        .into_iter()
        .find(|d| taken.iter().all(|(at, need)| (at - d).abs() >= *need))
}

/// Die hub.json `h` für die nativen Regeln: ein Lager je Seite auf dem Platz direkt vor der innersten Mauer. Wer dort
/// steht (Heilplatz links, Rüstkammer rechts), rückt auf den nächsten freien Platz zur Burg; links ist das der alte Platz
/// des Lagers. Die Plätze des Levels ändern sich dadurch nicht, sein Generator sieht dieselben belegten Stellen.
pub(super) fn with_storages(h: &HubData, r: &Rules) -> HubData {
    let mut h = h.clone();
    let Some(i) = h.island_sites.iter().position(|s| s.kind == KIND) else {
        return h;
    };
    let storage = h.island_sites.remove(i);
    let slot = r.site_placement.zone1_wall_units - r.pay_gap_units;
    for side in SIDES {
        let near = |s: &HubSite| (s.offset_units * side - slot).abs() < r.pay_gap_units;
        let to = free_slot(&h, r, side, slot);
        let blocking = h.sites.iter_mut().chain(&mut h.island_sites).find(|s| near(s));
        if let (Some(s), Some(d)) = (blocking, to) {
            s.offset_units = side * d;
        }
        let offset_units = side * slot;
        h.island_sites.push(HubSite {
            offset_units,
            ..storage.clone()
        });
    }
    h
}

/// Was dem Lager im Weg steht, in Units von der Burg nach außen.
#[derive(Clone, Copy)]
struct Spot {
    at: f64,
    half: f64,
    /// Ein Gebäude, das nicht zur Wehranlage gehört: Das Lager steht weiter außen als dieses.
    building: bool,
}

/// Plätze (auch unbezahlte) und feste Dinge des Levels auf der Seite `side`, ohne das Lager `own`. Ein Landstreicher-Lager
/// zählt als die Taverne, die dort einmal steht (`unit::camp_guard`), so springt das Lager nicht, wenn es fällt.
fn spots(w: &World, side: f64, own: i64) -> Vec<Spot> {
    let out = |x: f64| (x - w.hub_x) * side;
    let sites = w.sites.iter().filter(|s| s.id != own).map(|s| Spot {
        at: out(s.x),
        half: half_width(&s.kind),
        building: s.kind != "wall" && s.kind != "tower" && !s.kind.starts_with("stairs"),
    });
    let things = w.level.entities.iter().filter_map(|e| {
        let camp = e.kind == "recruitCamp" && w.biome.depth == 0;
        let fixed = matches!(e.kind.as_str(), "chest" | "portal" | "exit" | "lair" | "harbor");
        (camp || fixed).then(|| Spot {
            at: out(e.x),
            half: if camp { half_width("tavern") } else { 0.0 },
            building: camp,
        })
    });
    let lava = w.level.chunks.iter().filter(|c| c.kind == "lava").map(|c| Spot {
        at: out(c.start_units + w.level.chunk_width_units / 2.0),
        half: w.biome.lava.width_units / 2.0,
        building: false,
    });
    // Am Gatter kauft die Zahltaste das Reittier: Seine Reichweite und die des Lagers berühren sich nicht
    let gate = w.mount_gate.iter().map(|g| Spot {
        at: out(g.x),
        half: g.range + AT_SITE,
        building: false,
    });
    let all = sites.chain(things).chain(lava).chain(gate);
    all.filter(|s| s.at > 0.0).collect()
}

/// Der äußerste Platz zwischen `from` und der Mauer bei `wall`, der zu allem den Abstand `need` hält.
fn outermost(all: &[Spot], from: f64, wall: f64, need: impl Fn(&Spot) -> f64) -> Option<f64> {
    let ends = all.iter().filter(|s| s.at <= wall).map(|s| s.at - need(s));
    let fits = |c: &f64| *c >= from && all.iter().all(|s| (s.at - c).abs() >= need(s) - EPS);
    ends.filter(fits).max_by(f64::total_cmp)
}

/// Abstand des Lagers der Seite `side` von der Burg; `None` ohne Mauer-Platz oder ohne freie Stelle.
fn place(w: &World, side: f64, own: i64) -> Option<f64> {
    let t = widths();
    let half = half_width(KIND);
    let out = |x: f64| (x - w.hub_x) * side;
    let first = || {
        let walls = w.sites.iter().filter(|s| s.kind == "wall").map(|s| out(s.x));
        walls.filter(|d| *d > 0.0).min_by(f64::total_cmp)
    };
    let wall = outer_wall(w, side).map(|s| out(s.x)).or_else(first)?;
    let all = spots(w, side, own);
    let castle = t.castle / 2.0 + t.gap + half;
    let last = all
        .iter()
        .filter(|s| s.building && s.at < wall)
        .map(|s| s.at)
        .fold(castle, f64::max);
    // Mit freier Lücke zwischen den Bildern, wenn das nah genug an der Mauer geht, sonst nur mit getrennten Zahlzielen
    let wide = |s: &Spot| t.pay_gap.max(half + t.gap + s.half);
    let tight = |s: &Spot| t.pay_gap.max(s.half + AT_SITE);
    let search = |from: f64| {
        let near = outermost(&all, from, wall, wide).filter(|d| wall - d <= NEAR_WALL);
        near.or_else(|| outermost(&all, from, wall, tight))
    };
    search(last).or_else(|| search(castle))
}

/// Das Lager der Seite `side` (Index in `w.sites`); Ruinen aus dem Level bleiben, wo sie stehen.
pub(crate) fn storage_on(w: &World, side: f64) -> Option<usize> {
    on_side(w, KIND, side)
}

fn on_side(w: &World, kind: &str, side: f64) -> Option<usize> {
    let own = |s: &Site| s.kind == kind && !s.ruin && sign(s.x - w.hub_x) == side;
    w.sites.iter().position(own)
}

/// Der Platz eines gespeicherten Gebäudes, das nicht mehr dort steht: Ein Lager zieht mit den Mauern um, Heilplatz und
/// Rüstkammer haben ihm Platz gemacht (`with_storages`).
pub(crate) fn moved_site(w: &World, kind: &str, x: f64) -> Option<usize> {
    let moves = matches!(kind, "storage" | "healer" | "armory") && vals(w).native_rules;
    moves.then(|| on_side(w, kind, sign(x - w.hub_x))).flatten()
}

/// Steht gerade jemand am Lager und baut, baut aus oder repariert? Dann zieht es erst danach um.
fn busy(w: &World, si: usize) -> bool {
    let s = &w.sites[si];
    let here = |t: &crate::state::Troop| {
        let working = |j: &crate::state::Job| (j.r#type == "build" || j.r#type == "repair") && j.site_id == s.id;
        (effect_x(t) - s.x).abs() < AT_SITE && t.job.as_ref().is_some_and(working)
    };
    w.troops.iter().any(here)
}

/// Stellt die Lager der Stufe an ihren Ort; Träger suchen den Abgabeort in jedem Takt neu (`storage::deposit_point`).
pub(crate) fn settle(w: &mut World) {
    if !vals(w).native_rules {
        return;
    }
    for side in SIDES {
        let Some(si) = storage_on(w, side).filter(|&si| !busy(w, si)) else {
            continue;
        };
        if let Some(d) = place(w, side, w.sites[si].id) {
            w.sites[si].x = w.hub_x + side * d;
        }
    }
}

/// Einmal je Sekunde: Mauern werden fertig oder fallen, die Lager ziehen nach.
pub(super) fn step_storage_place(isl: &mut Island, dt: f64) {
    for w in &mut isl.stages {
        if w.time.floor() != (w.time - dt).floor() {
            settle(w);
        }
    }
}

#[cfg(test)]
#[path = "storage_place_tests.rs"]
mod storage_place_tests;

#[cfg(test)]
#[path = "storage_save_tests.rs"]
mod storage_save_tests;
