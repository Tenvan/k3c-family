//! Dev-Bau (Port von `DevBuildAll` und `devBuildSite`, `engine/sim/dev.go`): jede Stufe der Insel bis zu einer
//! Hub-Stufe ausbauen. Gos Abschnitt vor `DevBuildAll`.

use crate::island::Island;
use crate::island::house_move::settle;
use crate::island::houses::squeezed_out;
use crate::island::stairs::pair_stairs;
use crate::state::links::values;
use crate::state::site_view::site_hub_level_of;
use crate::state::{Site, World};
use crate::world::hub_of;
use crate::world::lines::level_site;
use crate::world::ship::{harbor, ship_base_stages};

/// Go: `DevBuildAll`: baut jede Stufe der Insel auf `level` aus: Hub-Stufe, gebaute Plätze mit Ausbau-Stufen (Mauer, Turm)
/// und alle noch freien Plätze, deren Hub-Stufe und Linie bis `level` reicht (Tore bleiben, sie hängen an der äußersten
/// Mauer). Laufende Ausbauten und Aufträge entfallen. Zu jeder Treppe steht danach die Gegentreppe (B-1385). `false`:
/// `level` außerhalb 1 bis Anzahl `hub.json › levels`.
pub fn dev_build_all(isl: &mut Island, level: i64) -> bool {
    let Some(first) = isl.stages.first() else {
        return false;
    };
    if level < 1 || level > hub_of(first).levels.len() as i64 {
        return false;
    }
    for w in &mut isl.stages {
        crate::island::founding::found(w); // B-1469
        w.hub_level = level;
        w.hub_step = 1;
        if let Some(h) = w.hub_site.as_mut() {
            h.upgrade.clear();
            h.upgrade_paid = 0;
            h.build_progress = 1.0;
            h.worker_id = None;
        }
        dev_build_sites(w, level);
    }
    pair_stairs(isl);
    true
}

/// Baut die Plätze der Stufe auf `level` aus. Mit nativen Regeln stehen danach die Häuser: Eine Mauer oder ein Turm, der
/// einem Haus den Platz nähme, bleibt weg (B-1437); was vorher schon stand, bleibt (`missing_houses` nennt die Folgen).
pub(crate) fn dev_build_sites(w: &mut World, level: i64) {
    if !values(w).native_rules {
        for si in 0..w.sites.len() {
            dev_build_site(w, si, level);
        }
        return;
    }
    let plot = |s: &Site| s.state != "built" && matches!(s.kind.as_str(), "wall" | "tower");
    let far = |s: &Site| (s.x - w.hub_x).abs();
    let mut plots: Vec<(f64, i64)> = w.sites.iter().filter(|s| plot(s)).map(|s| (far(s), s.id)).collect();
    plots.sort_by(|a, b| b.0.total_cmp(&a.0)); // von außen: Erst die äußerste Mauer gibt den Häusern Platz
    for si in 0..w.sites.len() {
        if !plots.iter().any(|(_, id)| *id == w.sites[si].id) {
            dev_build_site(w, si, level);
        }
    }
    for (_, id) in plots {
        let Some(si) = w.sites.iter().position(|s| s.id == id) else {
            continue;
        };
        let (before, empty) = (squeezed_out(w), w.sites[si].clone());
        dev_build_site(w, si, level);
        if squeezed_out(w) > before {
            w.sites[si] = empty;
        }
    }
    settle(w);
}

/// Go: `devBuildSite`: baut Platz `si` als fertig, soweit `level` reicht; ein gebauter Platz bekommt nur die Ausbau-Stufe.
pub fn dev_build_site(w: &mut World, si: usize, level: i64) {
    let s = &w.sites[si];
    if level_site(w, s).is_some_and(|l| l.zone > level) {
        return;
    }
    let v = values(w);
    let building = v.buildings.get(&s.kind);
    let mut hp = building.map_or(0.0, |b| b.hp);
    if s.state != "built" && (site_hub_level_of(w, s) > level || hp == 0.0) {
        return;
    }
    let levels = building.map_or(&[][..], |b| b.levels.as_slice());
    let mut new_level = None;
    if !levels.is_empty() {
        let l = level.min(levels.len() as i64);
        hp = levels[(l - 1) as usize].hp;
        new_level = Some(l);
    }
    let s = &mut w.sites[si];
    if let Some(l) = new_level {
        s.level = l;
    }
    let cur = if s.state == "built" && s.hp < hp { s.hp } else { hp }; // beschädigt (auch eine Ruine) bleibt beschädigt
    s.state = "built".to_string();
    s.build_progress = 1.0;
    s.hp = cur;
    s.max_hp = hp;
    s.worker_id = None;
    s.upgrade.clear();
    s.upgrade_paid = 0;
}

/// RU36.3 (B-1157): macht die Insel abfahrbereit: Schiff am Hafen fertig (Kiel, Rumpf, Segel) und Endboss als besiegt
/// vermerkt, damit der Wechselpunkt am Steg öffnet (`step_island_switch`) und die Seekarte aufgeht. `false`: kein Hafen
/// oder keine nächste Insel (letzte Insel der Welt: dort gibt es keine Abfahrt, sondern den Sieg).
pub fn dev_ready_to_sail(isl: &mut Island) -> bool {
    let Some((wi, si)) = harbor(isl) else {
        return false;
    };
    if isl.is_last() {
        return false;
    }
    let w = &mut isl.stages[wi];
    let stages = ship_base_stages(w);
    dev_build_site(w, si, stages);
    isl.endboss_defeated = true;
    let stages = &isl.stages;
    isl.endboss.retain(|f| stages.get(f.home).is_some_and(|w| w.side_lair));
    true
}
