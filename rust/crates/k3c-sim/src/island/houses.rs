//! Orte der Häuser im Hub (B-1437, materialien-gebaeude.md § 3.2), nur native Regeln: Häuser haben keinen Bauplatz. Ihr Ort
//! folgt allein aus Level, Welt, Hub-Stufe und den Mauern und Türmen der Stufe und steht nicht im Spielstand.
//!
//! Je Seite füllen die freigeschalteten Häuser in der Reihenfolge ihrer Hub-Stufe die Lücken von der Burg nach außen,
//! höchstens bis zur äußersten Mauer (ohne Mauer: bis zum innersten Mauer-Platz). Das Lager steht als letztes Haus direkt
//! vor dieser Mauer (B-1391). Ein Haus ohne Platz ist nicht da (`house_move.rs`).
//!
//! Zahlziele: Ein freier Mauer- oder Turm-Platz hält kein Haus auf. Verkauft das Haus Waren, hält seine Mitte aber 2 Units
//! Abstand zu ihm, wenn die Lücke das hergibt; die Münze geht immer an das nähere Ziel (`economy::find_pay_target`).

use std::sync::OnceLock;

use k3c_data::Source;
use k3c_data::sizes::{self, PaintedWidths};

use crate::building::ruin::kind_hub_level;
use crate::building::special::{is_special, takes_press};
use crate::state::common::sign;
use crate::state::links::is_vein;
use crate::state::{Site, World};
use crate::unit::ninja::DOJO;
use crate::world::{hub_of, vals};

/// Die Häuser jeder Welt, dazu Ninja-Dojo und besondere Bauten einer Welt (`is_house`): Sie entstehen und steigen mit der Hub-Stufe, niemand kauft sie (B-1448).
pub const HOUSES: [&str; 8] = [
    "workshop", "bowyer", "storage", "tavern", "barracks", "healer", "smithy", "armory",
];
/// Häuser mit Waren am Regal, also mit einem Zahlziel.
const SHOPS: [&str; 5] = ["workshop", "bowyer", "smithy", "armory", DOJO];
pub(crate) const SIDES: [f64; 2] = [-1.0, 1.0];
const LAST: &str = "storage";
/// Breite einer Platzart ohne Eintrag in data/sizes.json.
const DEFAULT_WIDTH: f64 = 6.0;
const CHEST_WIDTH: f64 = 2.0;
const VEIN_WIDTH: f64 = 3.0;
/// Abstand der Mitte eines Ladens zu einem freien Mauer- oder Turm-Platz, wenn die Lücke ihn hergibt.
const PLOT_APART: f64 = 2.0;
const EPS: f64 = 1e-9;

pub fn is_house(kind: &str) -> bool {
    HOUSES.contains(&kind) || is_world_house(kind)
}

/// Ein Haus, das nur manche Welten haben: Seinen Platz gibt ihm die Welt-Datei (`hubSite`, B-1431, B-1418).
pub fn is_world_house(kind: &str) -> bool {
    kind == DOJO || is_special(kind)
}

pub(crate) fn painted() -> &'static PaintedWidths {
    static TABLE: OnceLock<PaintedWidths> = OnceLock::new();
    TABLE.get_or_init(|| sizes::from_source(&Source::Embedded).unwrap_or_default().painted)
}

/// Halbe Breite des Bilds einer Platzart in der Welt der Stufe.
pub(super) fn half_width(w: &World, kind: &str) -> f64 {
    painted().width(&w.world_id, kind).unwrap_or(DEFAULT_WIDTH) / 2.0
}

/// Steht hier eine Mauer oder ein Turm? Was seit dem letzten Morgen gefallen ist, zählt noch: So rückt kein Haus im Kampf.
fn stands(w: &World, s: &Site) -> bool {
    s.state == "built" || w.fallen.contains(&s.x)
}

fn is_defence(s: &Site) -> bool {
    s.kind == "wall" || s.kind == "tower"
}

/// Was einem Haus im Weg steht, in Units von der Burg nach außen.
#[derive(Debug, Clone, Copy)]
struct Spot {
    at: f64,
    half: f64,
}

/// Der freie Raum einer Seite: Hindernisse, freie Mauer- und Turm-Plätze, Grenzen und die Abstände.
struct Room {
    spots: Vec<Spot>,
    plots: Vec<f64>,
    /// Rand der Burg samt Lücke.
    from: f64,
    /// Die äußerste Mauer.
    to: f64,
    gap: f64,
    pay_gap: f64,
}

impl Room {
    fn of(w: &World, side: f64) -> Self {
        let gap = painted().gap;
        let out = |x: f64| (x - w.hub_x) * side;
        let near = |d: &f64| *d > 0.0;
        let walls = || w.sites.iter().filter(|s| s.kind == "wall");
        let standing = walls().filter(|s| stands(w, s)).map(|s| out(s.x)).filter(near);
        let outer = standing.max_by(f64::total_cmp);
        let first = || walls().map(|s| out(s.x)).filter(near).min_by(f64::total_cmp);
        let to = outer.or_else(first).unwrap_or(w.biome.hub_width_units / 2.0);
        let mut spots = obstacles(w, &out);
        // die Grenze selbst, auch wenn dort noch keine Mauer steht
        spots.push(Spot {
            at: to,
            half: half_width(w, "wall"),
        });
        spots.retain(|s| s.at > 0.0 && s.at <= to);
        let free = w
            .sites
            .iter()
            .filter(|s| is_defence(s) && !stands(w, s) && s.state == "unpaid");
        Self {
            spots,
            plots: free.map(|s| out(s.x)).filter(near).collect(),
            from: painted().castle(&w.world_id, w.hub_level) / 2.0 + gap,
            to,
            gap,
            pay_gap: 2.0 * vals(w).economy.pay_range_units,
        }
    }

    /// So weit steht die Mitte eines Hauses der halben Breite `half` von `s` entfernt.
    fn need(&self, s: &Spot, half: f64) -> f64 {
        self.pay_gap.max(half + self.gap + s.half)
    }

    fn fits(&self, c: f64, half: f64, plot_apart: f64) -> bool {
        self.spots.iter().all(|s| (s.at - c).abs() >= self.need(s, half) - EPS)
            && self.plots.iter().all(|p| (p - c).abs() >= plot_apart - EPS)
    }

    /// Der Platz eines Hauses nächst der Burg, beim Lager nächst der Mauer.
    fn find(&self, kind: &str, half: f64) -> Option<f64> {
        let start = self.from + half;
        let aparts = if SHOPS.contains(&kind) || takes_press(kind) {
            &[PLOT_APART, 0.0][..]
        } else {
            &[0.0][..]
        };
        aparts.iter().find_map(|&apart| {
            let ends = self.spots.iter().map(|s| (s.at, self.need(s, half)));
            let ends = ends.chain(self.plots.iter().map(|p| (*p, apart)));
            let ends = ends.flat_map(|(at, need)| [at - need, at + need]);
            let free = std::iter::once(start)
                .chain(ends)
                .filter(|c| *c >= start && *c < self.to && self.fits(*c, half, apart));
            if kind == LAST {
                free.max_by(f64::total_cmp)
            } else {
                free.min_by(f64::total_cmp)
            }
        })
    }

    fn put(&mut self, kind: &str, at: f64, half: f64) {
        self.spots.push(Spot { at, half });
        if kind == LAST {
            self.to = at; // Das Lager ist das letzte Haus: Spätere stehen davor
        }
    }
}

/// Feste Dinge der Stufe, dazu Mauern und Türme, die stehen oder im Bau sind. Ein Landstreicher-Lager steht nie im Weg: Es
/// fällt, sobald es innerhalb einer Mauer liegt (B-1392).
fn obstacles(w: &World, out: &impl Fn(f64) -> f64) -> Vec<Spot> {
    let spot = |x: f64, width: f64| Spot {
        at: out(x),
        half: width / 2.0,
    };
    let sized = |s: &Site| spot(s.x, 2.0 * half_width(w, &s.kind));
    let blocks = |s: &&Site| !is_house(&s.kind) && !(is_defence(s) && s.state == "unpaid" && !stands(w, s));
    let sites = w.sites.iter().filter(blocks).chain(&w.scenery).map(sized);
    let things = w.level.entities.iter().filter_map(|e| match e.kind.as_str() {
        "chest" => Some(spot(e.x, CHEST_WIDTH)),
        "portal" | "exit" | "lair" | "harbor" => Some(spot(e.x, DEFAULT_WIDTH)),
        _ => None,
    });
    let m = &hub_of(w).merchant;
    let trade = [m.buy_offset_units, m.sell_offset_units].into_iter();
    let trade = trade
        .filter(|_| w.biome.depth == m.only_depth)
        .map(|x| spot(w.hub_x + x, 2.0 * half_width(w, "merchant")));
    let chunk = w.level.chunk_width_units;
    let lava = w.level.chunks.iter().filter(|c| c.kind == "lava");
    let lava = lava.map(|c| spot(c.start_units + chunk / 2.0, w.biome.lava.width_units));
    let v = vals(w);
    let veins = w.nodes.iter().filter(|n| is_vein(&v, n)).map(|n| spot(n.x, VEIN_WIDTH));
    // Am Gatter kauft die Zahltaste das Reittier: Seine Reichweite und die eines Hauses berühren sich nicht
    let gate = w.mount_gate.iter().map(|g| spot(g.x, 2.0 * g.range + 2.0));
    sites
        .chain(things)
        .chain(trade)
        .chain(lava)
        .chain(veins)
        .chain(gate)
        .collect()
}

/// Ein Haus der Stufe: ID, Art und Hub-Stufe, ab der es steht.
struct House<'a> {
    site: &'a Site,
    level: i64,
}

/// Die Häuser der Seite, freigeschaltete und gesperrte, nach Hub-Stufe und Reihenfolge in data/hub.json.
fn houses_of(w: &World, side: f64) -> Vec<House<'_>> {
    let h = hub_of(w);
    let rank = |kind: &str| h.sites.iter().chain(&h.island_sites).position(|s| s.kind == kind);
    let all = w.sites.iter().chain(&w.parked);
    let own = all.filter(|s| is_house(&s.kind) && !s.ruin && sign(s.x - w.hub_x) == side);
    let mut out: Vec<_> = own
        .map(|site| House {
            site,
            level: kind_hub_level(w, &site.kind),
        })
        .collect();
    // B-1418: Wird es eng, fehlt zuerst ein besonderer Bau, nie seinetwegen Schmiede oder Rüstkammer
    out.sort_by_key(|o| (is_special(&o.site.kind), o.level, rank(&o.site.kind), o.site.id));
    out
}

/// Die Orte aller Häuser der Seite (ID, x); `None`: gesperrt oder ohne Platz. Ein Haus, an dem gerade jemand zahlt
/// (`pinned`), bleibt stehen, die anderen weichen ihm aus.
pub(super) fn layout(w: &World, side: f64, pinned: &[i64]) -> Vec<(i64, Option<f64>)> {
    let mut room = Room::of(w, side);
    let houses = houses_of(w, side);
    let held = |s: &Site| pinned.contains(&s.id);
    for h in houses.iter().filter(|h| held(h.site)) {
        let at = (h.site.x - w.hub_x) * side;
        let half = half_width(w, &h.site.kind);
        room.spots.push(Spot { at, half });
    }
    let mut out = Vec::with_capacity(houses.len());
    for h in &houses {
        if held(h.site) {
            out.push((h.site.id, Some(h.site.x)));
            continue;
        }
        let half = half_width(w, &h.site.kind);
        let at = (w.hub_level >= h.level)
            .then(|| room.find(&h.site.kind, half))
            .flatten();
        if let Some(d) = at {
            room.put(&h.site.kind, d, half);
        }
        out.push((h.site.id, at.map(|d| w.hub_x + side * d)));
    }
    out
}

/// Die freigeschalteten Häuser der Stufe, die gerade keinen Platz haben (Arten, links vor rechts).
pub fn missing_houses(w: &World) -> Vec<String> {
    let open = |id: i64| {
        w.parked
            .iter()
            .find(|s| s.id == id && w.hub_level >= kind_hub_level(w, &s.kind))
    };
    let gone = SIDES.iter().flat_map(|side| layout(w, *side, &[]));
    let gone = gone.filter(|(_, at)| at.is_none());
    gone.filter_map(|(id, _)| open(id)).map(|s| s.kind.clone()).collect()
}

/// Wie viele freigeschaltete Häuser beider Seiten passen gerade nicht?
pub(crate) fn squeezed_out(w: &World) -> usize {
    let locked = |id: i64| {
        let s = w.sites.iter().chain(&w.parked).find(|s| s.id == id);
        s.is_some_and(|s| w.hub_level < kind_hub_level(w, &s.kind))
    };
    let all = SIDES.iter().flat_map(|side| layout(w, *side, &[]));
    all.filter(|(id, at)| at.is_none() && !locked(*id)).count()
}

#[cfg(test)]
#[path = "houses_tests.rs"]
mod houses_tests;
