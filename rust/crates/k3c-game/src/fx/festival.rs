//! Himmels-Effekt des Fests (RU62.13, B-1002): Solange `World::festival` gilt, steigen in Sengoku Laternen auf, am Nil
//! stehen Fackeln am Ufer und treiben Blüten auf dem Wasser. Der Effekt kommt aus `World::festival` (Sim, RU62.12, Datei
//! `features.festival` der Welt-Datei); Welten ohne Eintrag haben keinen Zustand und feiern ohne Himmels-Effekt. Gezeichnet
//! wird nur an der Oberfläche (`painted_shots.rs`). Alles ist reine Rechnung aus der Uhr des Frames (keine Zufallsquelle).

use k3c_sim::state::World;

pub const LANTERN_ASSET: &str = "objekte/fest-laterne";
pub const BLOSSOM_ASSET: &str = "objekte/fest-bluete";
pub const TORCH_ASSET: &str = "objekte/fest-fackel";
pub const LANTERNS: usize = 14;
pub const BLOSSOMS: usize = 16;
const SPREAD: f64 = 10.0;

fn frac(v: f64) -> f64 {
    v - v.floor()
}

/// Was der Himmels-Effekt der Welt zeigt (`effect` aus `World::festival`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Sky {
    None,
    Lanterns,
    Torches,
}

/// `sky_of`: der Himmels-Effekt der Stufe; unter Tage, ohne Fest oder bei unbekanntem Effekt nichts.
pub fn sky_of(w: &World) -> Sky {
    if w.biome.depth != 0 {
        return Sky::None;
    }
    match w.festival.as_ref().map(|f| f.effect.as_str()) {
        Some("lanterns") => Sky::Lanterns,
        Some("torches") => Sky::Torches,
        _ => Sky::None,
    }
}

/// `lantern`: Laterne `i` zur Zeit `clock` als (Welt-x, Höhe in Units über dem Boden, Deckkraft); sie steigt in 20 s auf und
/// blendet an den Enden ein und aus.
#[allow(clippy::cast_precision_loss)]
pub fn lantern(i: usize, clock: f64, hub_x: f64) -> (f64, f64, f64) {
    let k = i as f64;
    let p = frac(k * 0.381_966_011 + clock * 0.05);
    let x = hub_x + (frac(k * 0.618_033_988_7) - 0.5) * 2.0 * SPREAD + (clock * 0.7 + k).sin() * 0.4;
    (x, 1.5 + p * 8.0, (std::f64::consts::PI * p).sin())
}

/// `torch_xs`: Orte der Fackeln am Ufer (die Inselränder und beiderseits des Hubs).
pub fn torch_xs(width: f64, hub_x: f64) -> [f64; 4] {
    [1.5, hub_x - 9.0, hub_x + 9.0, (width - 1.5).max(1.5)]
}

/// `blossom`: Blüte `i` als (Welt-x, Tiefe unter der Boden-Linie 0 … 1); sie treibt langsam nach rechts.
#[allow(clippy::cast_precision_loss)]
pub fn blossom(i: usize, clock: f64, hub_x: f64) -> (f64, f64) {
    let k = i as f64;
    let x = hub_x - 20.0 + frac(k * 0.618_033_988_7 + clock * 0.01) * 40.0;
    (x, 0.1 + frac(k * 0.43) * 0.5)
}

#[cfg(test)]
#[path = "festival_tests.rs"]
mod festival_tests;
