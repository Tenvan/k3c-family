//! Die hub.json der nativen Regeln hat je Seite ein Lager (B-1391). Wo die Häuser wirklich stehen, rechnet `houses.rs`; diese
//! Plätze sieht der Level-Generator, damit ein Level gleich bleibt.

use k3c_data::hub::{HubData, HubSite};
use k3c_level::rules::Rules;

use super::houses::SIDES;

const KIND: &str = "storage";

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

#[cfg(test)]
#[path = "hub_storages_tests.rs"]
mod hub_storages_tests;
