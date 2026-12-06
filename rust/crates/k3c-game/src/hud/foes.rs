//! B-1320: Welche Gegner-Namen der Welt die Dämmerungs-Warnung nennt. Genannt werden die Arten, die die Welt umbenennt
//! (Wertesatz gegen data/enemies.json) und die die nächste Welle der Stufe bringen kann: Gegner-Pool des Bioms samt
//! Nacht-Gegnern, Rang laut Zeile der nächsten Welle in waves.json. Welche davon die Welle würfelt, entscheidet erst
//! die Sim.

use k3c_sim::state::World;
use k3c_sim::world::vals;

use super::data::base_enemy_names;

/// night_foes sind die Namen („Ninja, Samurai“) für die Dämmerung der Stufe `w`; außerhalb der Dämmerung, im Frieden,
/// ohne Portal oder ohne umbenannte Art "" (dann wird nichts alloziert).
pub fn night_foes(w: &World) -> String {
    let mut out = String::new();
    if w.cycle.phase != "dusk" || w.peace || w.portals.is_empty() {
        return out;
    }
    let v = vals(w);
    let next = w.wave + 1;
    let table = &v.waves.table;
    let Some(row) = table.iter().rfind(|t| next >= t.from_wave).or(table.first()) else {
        return out;
    };
    let pool = &w.biome.enemies;
    for kind in pool.portal.iter().chain(&pool.night) {
        let Some(d) = v.enemies.get(kind.as_str()) else {
            continue;
        };
        let arrives = match d.tier.as_str() {
            "standard" => row.standard[1] > 0,
            "elite" => row.elite[1] > 0,
            _ => false,
        };
        let renamed = base_enemy_names().get(kind).is_some_and(|base| *base != d.name);
        if !arrives || !renamed || out.split(", ").any(|n| n == d.name) {
            continue;
        }
        if !out.is_empty() {
            out.push_str(", ");
        }
        out.push_str(&d.name);
    }
    out
}
