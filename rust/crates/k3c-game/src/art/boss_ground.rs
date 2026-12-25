//! Geometrie und Blätter der Gebiete der Endbosse (NW8.4) aus `data/painted-scenes/boss-grounds.json`. Liegt in `art`,
//! weil `props` das Gebiet zeichnet und `world` darin keine Deko stellt (Importregel).

use std::sync::Once;

use k3c_data::scenes::{BossGrounds, Piece, boss_grounds};
use k3c_platform::log;
use k3c_sim::state::World;

use super::Painted;

/// Bewegung, die alle Stücke spielen.
pub const IDLE: &str = "idle";

/// Die Anordnung der Ebene; eine kaputte Datei steht einmal im Log.
pub fn layout(level: &str) -> Option<(&'static BossGrounds, &'static [Piece])> {
    match boss_grounds() {
        Ok(g) => g.levels.get(level).map(|l| (g, l.as_slice())),
        Err(e) => {
            static BROKEN: Once = Once::new();
            BROKEN.call_once(|| log::warn("❌ Gebiete der Endbosse fehlen, es bleibt der Bau", &[("err", e)]));
            None
        }
    }
}

/// Die Blätter des Gebiets der Ebene (ein Name je Stück, Wiederholungen möglich); sie laden nur mit dem Bau.
pub fn sheets(level: &str) -> impl Iterator<Item = String> {
    layout(level)
        .into_iter()
        .flat_map(|(_, l)| l.iter().map(|p| p.asset.clone()))
}

/// Ob die Ebene ihr Gebiet zeigt: Es gibt eine Anordnung und jedes genannte Blatt ist geladen.
pub fn covers(art: Option<&Painted>, level: &str) -> bool {
    let Some((art, (_, list))) = art.zip(layout(level)) else {
        return false;
    };
    list.iter().all(|p| art.clip(&p.asset, IDLE).is_some())
}

/// Platz eines Stücks: Welt-x und Höhe über der Gehlinie in Units.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Spot {
    pub x: f64,
    pub up: f64,
    pub flip: bool,
}

/// `spot` legt ein Stück um den Boss bei `lair`; `left`: Der Boss steht am linken Rand, das Levelinnere liegt rechts.
pub fn spot(p: &Piece, lair: f64, left: bool) -> Spot {
    let side = if left { -1.0 } else { 1.0 };
    Spot {
        x: lair + p.dx * side,
        up: -p.dy,
        flip: p.flip != left,
    }
}

/// Rand links und rechts des Gebiets, in dem die gemalte Welt keine Deko stellt (Units).
const MARGIN: f64 = 2.0;

/// Ort des Bosses und ob er am linken Levelrand steht.
pub fn lair_of(w: &World) -> Option<(f64, bool)> {
    let lair = w.level.entities.iter().find(|e| e.kind == "lair")?.x;
    Some((lair, lair < w.width_units / 2.0))
}

/// Von wo bis wo (Welt-x in Units) das Gebiet der Welt reicht; `None` ohne Bau.
pub fn span(w: &World) -> Option<(f64, f64)> {
    let (lair, left) = lair_of(w)?;
    let (_, list) = layout(&w.biome.id)?;
    let xs = list.iter().map(|p| spot(p, lair, left).x);
    let (from, to) = xs.fold((lair, lair), |(a, b), x| (a.min(x), b.max(x)));
    Some((from - MARGIN, to + MARGIN))
}
