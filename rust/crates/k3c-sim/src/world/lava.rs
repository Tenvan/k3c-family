//! Lava (Port von `engine/sim/world_lava.go`, B-115, Beschluss Q28): Spieler, Truppen und Bauern auf einem Lava-Streifen
//! nehmen Schaden je Sekunde (data/biomes/*.json › lava). Der Streifen liegt mitten im Chunk der Art „lava“. Gegner nehmen
//! keinen Schaden (Startwert, bestätigt der Balancing-Workshop BR1).

use crate::crown::crowned;
use crate::state::World;
use crate::state::common::apply_damage;

/// Go: `onLava`: Liegt `x` auf einem Lava-Streifen der Stufe?
pub fn on_lava(w: &World, x: f64) -> bool {
    let half = w.biome.lava.width_units / 2.0;
    lava_mids(w).any(|mid| (x - mid).abs() <= half)
}

/// Mitten der Lava-Streifen der Stufe.
fn lava_mids(w: &World) -> impl Iterator<Item = f64> + '_ {
    let lava = w.level.chunks.iter().filter(|c| c.kind == "lava");
    lava.map(|c| c.start_units + w.level.chunk_width_units / 2.0)
}

/// Die Lava-Streifen der Stufe (von, bis), je mit etwas Rand, damit niemand genau auf der Kante steht.
pub fn lava_strips(w: &World) -> impl Iterator<Item = (f64, f64)> + '_ {
    const RIM: f64 = 0.1;
    let half = w.biome.lava.width_units / 2.0 + RIM;
    lava_mids(w).map(move |mid| (mid - half, mid + half))
}

/// Ist `x` weit genug von jeder Lava, um dort zu stehen?
pub fn off_lava(w: &World, x: f64) -> bool {
    !lava_strips(w).any(|(from, to)| from < x && x < to)
}

/// Go: `stepLava`: zieht allen Figuren auf Lava einmal je Sekunde den Schaden einer Sekunde ab (über `apply_damage`: Tod,
/// Krone fällt, Treffer). Je Sekunde statt je Tick, weil ein Treffer am Spieler mindestens 1 Schaden macht.
pub fn step_lava(w: &mut World, dt: f64) {
    let dps = w.biome.lava.damage_per_second;
    if dps <= 0.0 {
        return;
    }
    w.lava_in -= dt;
    if w.lava_in > 0.0 {
        return;
    }
    w.lava_in += 1.0;
    let mut ids: Vec<i64> = Vec::new();
    for p in &w.players {
        if crowned(p) && !p.free && on_lava(w, p.x) {
            ids.push(p.id);
        }
    }
    ids.extend(crate::companion::targets(w).filter(|t| on_lava(w, t.x)).map(|t| t.id));
    for t in &w.troops {
        if t.hp > 0.0 && on_lava(w, t.x) {
            ids.push(t.id);
        }
    }
    for id in ids {
        apply_damage(w, id, dps);
    }
}
