//! Die acht besonderen Bauten der Welten (B-1418, docs/rules/materialien-gebaeude.md § 3.5): Bild, Baustelle und Schaden je Art,
//! darüber deckungsgleich, was ihr Zustand zeigt. Jedes Blatt lädt nur seine Welt. Kurze Wirkungen zeichnet `fx::wonders`.

use k3c_sim::building::round_table::heroes_here;
use k3c_sim::building::special::{
    DRUM_TOWER, NILE_GAUGE, ROUND_TABLE, SPHINX, SUN_TEMPLE, SWORD_STONE, TEA_HOUSE, WIZARD_TOWER,
};
use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase};
use k3c_sim::state::{Site, World};

use super::buildings::Look;
use super::listen::StageInfo;
use super::plan::Planner;
use super::sword_pull;

/// Die festen Blätter eines Baus.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Sheets {
    pub house: &'static str,
    pub scaffold: &'static str,
    /// Schaden in drei Stufen, deckungsgleich auf dem Fußpunkt
    pub cracks: [&'static str; 3],
}

macro_rules! sheets_of {
    ($id:literal) => {
        Sheets {
            house: concat!("gebaeude-paper/", $id),
            scaffold: concat!("gebaeude-paper/geruest-", $id),
            cracks: [
                concat!("objekte/riss-", $id, "-1"),
                concat!("objekte/riss-", $id, "-2"),
                concat!("objekte/riss-", $id, "-3"),
            ],
        }
    };
}

/// Die Blätter der Platzart `kind`; `None` für jeden anderen Bau.
pub fn sheets(kind: &str) -> Option<Sheets> {
    Some(match kind {
        SPHINX => sheets_of!("sphinx"),
        NILE_GAUGE => sheets_of!("nilpegel"),
        SUN_TEMPLE => sheets_of!("sonnentempel"),
        DRUM_TOWER => sheets_of!("trommelturm"),
        TEA_HOUSE => sheets_of!("teehaus"),
        SWORD_STONE => sheets_of!("schwertimstein"),
        ROUND_TABLE => sheets_of!("tafelrunde"),
        WIZARD_TOWER => sheets_of!("zauberturm"),
        _ => return None,
    })
}

const WATER: [&str; 7] = ["n0", "n1", "n2", "n3", "n4", "n5", "n6"];
const KNIGHTS: [&str; 4] = ["n1", "n2", "n3", "n4"];
/// Ein Stück über dem Bau und seine Deckkraft.
type Part = (Look, f32);

const fn part(asset: &'static str, anim: &'static str) -> Part {
    (Look::new(asset, anim), 1.0)
}

/// Nächte bis zur Flut, wie Tafel und Wasserstand sie zeigen: 0 = sie ist da oder kommt in der bevorstehenden Nacht. Die Sim
/// zählt `flood_in` nachts erst ab der folgenden Nacht, hier kommt die laufende dazu.
pub(super) fn flood(w: &World) -> Option<i64> {
    if flooded(w) {
        return Some(0);
    }
    let night = w.cycle.phase == "night";
    w.special.flood_in.map(|n| n + i64::from(night))
}

/// Steht das Hochwasser gerade?
pub(super) fn flooded(w: &World) -> bool {
    let now = w.weather.as_ref();
    now.is_some_and(|s| s.kind == WeatherKind::Flut && s.phase == WeatherPhase::Active)
}

/// Der Wasserstand im Schacht: je näher die Flut, desto höher; ohne bekannte Flut steht er leer.
fn water(flood_in: Option<i64>) -> &'static str {
    let step = flood_in.and_then(|n| usize::try_from(n).ok());
    step.map_or("leer", |n| WATER[n.min(WATER.len() - 1)])
}

/// Der Trommler schlägt, die Fahne der gerufenen Seite weht; danach ruht die Trommel.
fn drum(w: &World) -> Vec<Part> {
    let s = &w.special;
    if s.drum_left > 0.0 {
        let side = if s.drum_side < 0.0 { "links" } else { "rechts" };
        return vec![
            part("objekte/trommelturm-schlag", "stand"),
            part("objekte/trommelturm-signal", side),
        ];
    }
    let rests = s.drum_wait > 0.0;
    rests
        .then(|| part("objekte/trommelturm-ruhe", "stand"))
        .into_iter()
        .collect()
}

/// Die Ritter am Tisch: alle Helden der Tafelrunde, auch die auf anderen Stufen der Insel.
fn knights(w: &World) -> Option<Part> {
    let n = heroes_here(w, ROUND_TABLE) + w.special.heroes_elsewhere[1];
    let i = usize::try_from(n - 1).ok()?.min(KNIGHTS.len() - 1);
    Some(part("objekte/tafelrunde-ritter", KNIGHTS[i]))
}

/// Was der Zustand der Welt über dem gebauten Platz `kind` zeigt, hinten zuerst; das Schwert im Stein siehe `sword_pull`.
#[allow(clippy::cast_possible_truncation)]
pub fn parts(w: &World, kind: &str) -> Vec<Part> {
    let s = &w.special;
    let dark = matches!(w.cycle.phase.as_str(), "dusk" | "night");
    match kind {
        SPHINX if dark && s.sphinx_night != w.cycle.day => vec![part("objekte/sphinx-blick", "stand")],
        SUN_TEMPLE if s.sun > 0.0 => vec![(Look::new("objekte/sonnentempel-glut", "stand"), s.sun.min(1.0) as f32)],
        NILE_GAUGE => {
            let mut out = vec![part("objekte/nilpegel-wasser", water(flood(w)))];
            out.extend(s.rich_harvest.then(|| part("objekte/nilpegel-ernte", "stand")));
            out
        }
        DRUM_TOWER => drum(w),
        TEA_HOUSE if s.guest => vec![part("objekte/teehaus-gast", "stand")],
        ROUND_TABLE => knights(w).into_iter().collect(),
        WIZARD_TOWER => {
            let anim = s
                .omen
                .map_or("stand", |side| if side < 0.0 { "links" } else { "rechts" });
            vec![part("objekte/zauberturm-fernrohr", anim)]
        }
        _ => Vec::new(),
    }
}

impl Planner {
    /// Der Zustand eines besonderen Baus über seinem Bild und seinem Schaden, hinter den Figuren.
    pub(super) fn wonders(&mut self, w: &World, s: &Site, info: Option<&StageInfo>) {
        let list = if s.kind == SWORD_STONE {
            let pull = info.and_then(|i| i.pulls.last(i.time.now()));
            sword_pull::parts(w, self.viewer, pull)
        } else {
            parts(w, &s.kind)
        };
        for (look, alpha) in list {
            let known = self.body.len();
            self.wall_mark(look, s.x, 0.0, 1.0);
            if let Some(it) = self.body.get_mut(known) {
                it.alpha = alpha;
            }
        }
    }
}

#[cfg(test)]
#[path = "wonders_tests.rs"]
mod wonders_tests;
