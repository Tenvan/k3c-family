//! Plätze im Hub nach der Breite der gemalten Häuser (B-1437, nur mit den nativen Regeln): Die Insel rückt die Häuser ihrer
//! hub.json je Tiefe auseinander (`spread_hub`), `create_world` stellt danach Turm und Mauer der ersten Zone hinter sie
//! (`make_room`) und räumt dort Bäume und Felsen (`clear_ground`). Alles geschieht einmal beim Anlegen, nichts je Takt.
//! Der Generator selbst sieht weiter die Plätze der hub.json, darum bleibt das übrige Level alter Spielstände gleich.

use std::sync::OnceLock;

use k3c_data::biome::Biome;
use k3c_data::hub::{HubData, HubSite};
use k3c_data::sizes::{self, SiteWidths};
use k3c_data::{Source, hub_layout};
use k3c_level::hub_room::{self, Ground};
use k3c_level::lines::HubSite as LevelSite;
use k3c_level::rules::Rules;
use k3c_level::types::Layout;

use super::Options;
use crate::state::common::sign;
use crate::state::data::has_depth;
use crate::state::save::key;
use crate::state::{World, WorldValues};

/// Die Breiten der gemalten Häuser aus data/sizes.json, einmal gelesen.
pub(crate) fn widths() -> &'static SiteWidths {
    static TABLE: OnceLock<SiteWidths> = OnceLock::new();
    TABLE.get_or_init(|| {
        let raw = Source::Embedded.read(sizes::FILE).ok();
        raw.and_then(|r| sizes::painted_widths(&r).ok()).unwrap_or_default()
    })
}

/// Go: `HubData.LevelSites`: die Hub- und Insel-Plätze für den Generator, in Dateireihenfolge (sites, dann islandSites).
pub fn level_sites(h: &HubData) -> Vec<LevelSite> {
    h.sites
        .iter()
        .chain(&h.island_sites)
        .map(|s| LevelSite {
            kind: s.kind.clone(),
            offset_units: s.offset_units,
        })
        .collect()
}

/// Steht der Hub-Platz auf der Stufe der Tiefe `depth`? Produktion steht nur mit nativen Regeln allein oben (ECO1.6).
pub(super) fn stands(s: &HubSite, depth: i64, biomes: &[Biome], native: bool) -> bool {
    let reached = depth >= s.from_depth && (!s.needs_deeper || has_depth(biomes, depth + 1));
    reached && !(native && s.top_only && depth > 0)
}

/// Die hub.json `h` der Stufe mit auseinandergerückten Häusern. `hall` ist der Platz des Bauwerks, das auf dieser Stufe
/// steht (Einsiedler), und rückt mit.
pub(crate) fn spread_hub(h: &HubData, depth: i64, biomes: &[Biome], hall: Option<&mut HubSite>) -> HubData {
    let mut h = h.clone();
    hub_layout::spread(&mut h, widths(), &|s| stands(s, depth, biomes, true), hall);
    h
}

/// Die Plätze, um die der Generator würfelt, und die auseinandergerückte hub.json der Stufe. Kandidat oder hub.json der
/// Welt: Level und Stufe rechnen mit denselben Plätzen (B-983). Hat die Insel ihre Häuser schon gerückt, würfelt der
/// Generator weiter um die Plätze der hub.json, und `make_room` rückt Mauern und Türme danach.
pub(super) fn sites_for<'a>(opts: &'a Options, v: &WorldValues) -> (Vec<LevelSite>, Option<&'a HubData>) {
    let spread = opts.hub.as_deref().filter(|_| opts.spread && v.native_rules);
    let hub = opts.hub.as_deref().filter(|_| spread.is_none());
    (level_sites(hub.unwrap_or(&v.hub)), spread)
}

/// Stellt die Mauer- und Turm-Plätze des Levels hinter die Häuser von `h`; ohne `h` bleibt alles.
pub(super) fn make_room(l: &mut Layout, h: Option<&HubData>, depth: i64, biomes: &[Biome], rules: &Rules) {
    let Some(h) = h else {
        return;
    };
    let ground = hub_layout::ground(h, widths(), &|s| stands(s, depth, biomes, true));
    let ground = ground.map(|g| Ground {
        tower: g.tower,
        wall: g.wall,
    });
    hub_room::make_room(l, ground, rules);
}

/// Bis zu diesem Abstand zur Burg liegt die Seite von `x` auf freiem Baugrund; 0, wenn dort kein Platz gerückt ist.
fn cleared_to(w: &World, x: f64) -> f64 {
    let side = sign(x - w.hub_x);
    let out = |at: f64| (at - w.hub_x) * side;
    let moved = w.level.moved.iter().any(|m| out(m.to) > 0.0);
    let far = w.level.free_ground.iter().map(|g| out(*g)).fold(0.0, f64::max);
    if moved { far + super::lines::clear_radius() } else { 0.0 }
}

/// Liegt `x` auf dem Baugrund vor der gerückten ersten Mauer? Dort wächst nichts.
pub(crate) fn on_cleared_ground(w: &World, x: f64) -> bool {
    (x - w.hub_x).abs() < cleared_to(w, x)
}

/// Räumt Bäume und Felsen vom gerückten Baugrund, damit die erste Mauer wie bisher sofort zu bauen ist. Erst nach dem Wald:
/// So zieht er dieselben Würfel wie vorher, und gefällte Bäume alter Spielstände bleiben gefällt. Die Wächter-Bäume der
/// Landstreicher-Lager bleiben.
pub(super) fn clear_ground(w: &mut World) {
    if w.level.moved.is_empty() {
        return;
    }
    w.level.free_ground = k3c_level::sites::free_ground(&w.level.sites);
    let mut nodes = std::mem::take(&mut w.nodes);
    nodes.retain(|n| !matches!(n.kind.as_str(), "tree" | "rock") || guards_camp(w, n.x) || !on_cleared_ground(w, n.x));
    w.nodes = nodes;
}

/// Steht an `x` ein Wächter-Baum eines Landstreicher-Lagers (`unit::camp_guard`)?
pub(super) fn guards_camp(w: &World, x: f64) -> bool {
    w.camps.iter().any(|c| (c.x - x).abs() < super::forest::CLEARING_RADIUS)
}

/// Der Platz eines gespeicherten Bauplatzes, der an `x` nicht mehr steht: Mauern und Türme nennt das Level
/// (`Layout::moved`), jedes Haus gibt es je Seite einmal. Eine Taverne am Ort eines Landstreicher-Lagers ist keine des
/// Hubs. Ruinen bleiben, wo sie stehen.
pub(crate) fn moved_site(w: &World, kind: &str, x: f64) -> Option<usize> {
    if !super::vals(w).native_rules {
        return None;
    }
    let old = key(kind, x);
    if matches!(kind, "wall" | "tower") {
        let to = w.level.moved.iter().find(|m| key(&m.kind, m.from) == old)?.to;
        return w.sites.iter().position(|s| s.kind == kind && s.x == to);
    }
    let camp = |e: &k3c_level::types::Entity| e.kind == "recruitCamp" && key(kind, e.x) == old;
    if !widths().widths.contains_key(kind) || w.level.entities.iter().any(camp) {
        return None;
    }
    let side = sign(x - w.hub_x);
    w.sites
        .iter()
        .position(|s| s.kind == kind && !s.ruin && sign(s.x - w.hub_x) == side)
}

#[cfg(test)]
#[path = "hub_room_tests.rs"]
mod hub_room_tests;
