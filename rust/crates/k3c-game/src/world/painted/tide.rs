//! Lauf der Flut, reine Rechnung: Wo die Uferlinie im Bild liegt und wie hoch das Wasser am Weg steht. Die Zonen der Simulation
//! (`World::flood_zones`) sind gesperrt, darum steht es nur dort zu tief zum Waten; an ihrer Kante fällt es ab und läuft
//! daneben über wenige Units flach aus. Alles folgt aus Tageszeit und Wetterplan, nichts wird gemerkt: Beide Hälften zeigen
//! dasselbe, auch nach dem Laden mitten in der Nacht.

use k3c_sim::state::weather_view::{FloodZone, WeatherKind};
use k3c_sim::state::{CycleInfo, World as SimWorld};

use crate::art::brush::{WALK, smooth};
use crate::view::weather::{Sight, sight_of};

/// Uferlinie in Punkten des Vorbilds: im Bett (`LINIE` in `water.wgsl`) und bei vollem Stand hinter den Figuren auf der Wiese.
pub const REST: f32 = 700.0;
pub const HIGH: f32 = 572.0;
/// Wassertiefe am Weg in Punkten: in der Zone bis an den Bauch eines Pferds, an ihrer Kante und daneben über die Hufe.
pub const DEEP: f32 = 44.0;
const SHALLOW: f32 = 12.0;
/// Anteil der Höhe, bis zu dem der Fluss am Tag davor anschwillt; er bleibt dabei unter der Kante der Böschung.
const SWELL: f32 = 0.42;
/// So weit ist das Wasser in den Zonen schon bei Nachtbeginn gestiegen: bis an den Weg, die Füße bleiben trocken.
const EVE: f32 = 0.26;
/// Sekunden, in denen das Wasser zu Beginn der Nacht steigt (die Regel sperrt sofort und schiebt in gut einer Sekunde aus der
/// Zone) und nach ihrem Ende sinkt; danach schwillt der Fluss in `EBB` Sekunden ab, bis die Böschung wieder frei liegt.
const RISE: f64 = 2.5;
const SINK: f64 = 9.0;
const FALL: f64 = 1.0;
const EBB: f64 = 7.0;
/// Auslauf neben der Zone in Units; in der Zone fällt das Wasser auf den letzten `EDGE` Units ab: Wer an der Kante hält, steht
/// im Seichten und sieht das tiefe Wasser vor sich.
const RUNOUT: f64 = 5.0;
pub const EDGE: f64 = 2.2;

/// Wasserstand an einer Stelle.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Level {
    /// Uferlinie: Darunter ist alles Wasser.
    pub shore: f32,
    /// Höhe des Wassers über dem Weg, 0 = trockene Füße.
    pub depth: f32,
    /// 1 im tiefen Wasser der Zone, an ihrer Kante 0.
    pub deep: f32,
}

/// Stand der Flut in einem Augenblick.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Tide {
    swell: f32,
    rise: f32,
    /// Wie deutlich die Kante der Sperre zu sehen ist; sie fällt mit ihr am Morgen, das Wasser braucht länger.
    brink: f32,
    zones: [Option<FloodZone>; 2],
}

/// Sekunden seit Beginn der laufenden Phase; gegen ihr Ende hin unendlich.
fn gone(c: &CycleInfo) -> f64 {
    if c.progress >= 0.95 || c.seconds_left <= 0.0 {
        return f64::INFINITY;
    }
    c.seconds_left * c.progress / (1.0 - c.progress)
}

/// Weicher Übergang 0 … 1 in `span` Sekunden.
#[allow(clippy::cast_possible_truncation)]
fn eased(seconds: f64, span: f64) -> f32 {
    smooth(0.0, 1.0, (seconds / span).clamp(0.0, 1.0) as f32)
}

/// Wie weit der Fluss am Tag vor der Flut angeschwollen ist, stetig vom Morgengrauen bis zur Nacht.
#[allow(clippy::cast_possible_truncation)]
fn swollen(c: &CycleInfo) -> f32 {
    let from = match c.phase.as_str() {
        "dawn" => 0.0,
        "day" => 1.0,
        "dusk" => 2.0,
        _ => 3.0,
    };
    SWELL * smooth(0.0, 1.0, ((from + c.progress.clamp(0.0, 1.0)) / 3.0) as f32)
}

/// Die Zonen aus dem Wetterplan, wie `k3c_sim::weather::flood::update` sie setzt: Am Abend davor und beim Sinken führt die
/// Simulation sie nicht (ein Test vergleicht beide).
fn planned(w: &SimWorld) -> [Option<FloodZone>; 2] {
    let (Some(plan), Some(vals)) = (&w.weather_cfg, &w.vals) else {
        return [None; 2];
    };
    let radius = vals.hub.castle_radius_units;
    let to = plan.flood_units.min(w.hub_x - radius);
    let from = (w.width_units - plan.flood_units).max(w.hub_x + radius);
    [
        (to > 0.0).then_some(FloodZone { from: 0.0, to }),
        (from < w.width_units).then_some(FloodZone {
            from,
            to: w.width_units,
        }),
    ]
}

/// Ob gerade eine Flutnacht zu Ende gegangen ist: Das Morgengrauen gehört schon zum nächsten Tag.
fn after_flood(w: &SimWorld) -> bool {
    w.cycle.phase == "dawn"
        && w.weather_cfg
            .as_ref()
            .is_some_and(|p| p.kind == WeatherKind::Flut && p.schedule.is_weather_night(w.cycle.day - 1))
}

impl Tide {
    /// Stand in der Stufe `w`; `None`, solange der Fluss in seinem Bett bleibt.
    pub fn of(w: &SimWorld) -> Option<Tide> {
        if w.biome.depth != 0 {
            return None;
        }
        let mut t = Tide {
            swell: 0.0,
            rise: 0.0,
            brink: 0.0,
            zones: [None; 2],
        };
        match sight_of(w) {
            Sight::FloodActive => {
                t.swell = SWELL;
                t.brink = eased(gone(&w.cycle), RISE);
                t.rise = EVE + (1.0 - EVE) * t.brink;
                t.zones = [w.flood_zones.first().copied(), w.flood_zones.get(1).copied()];
            }
            Sight::FloodForecast => {
                t.swell = swollen(&w.cycle);
                if w.cycle.phase == "dusk" {
                    t.rise = EVE * eased(w.cycle.progress, 1.0);
                    t.zones = planned(w);
                }
            }
            Sight::None | Sight::TaifunForecast | Sight::TaifunActive => {}
        }
        if after_flood(w) {
            t.rise = 1.0 - eased(gone(&w.cycle), SINK);
            t.brink = 1.0 - eased(gone(&w.cycle), FALL);
            t.swell = t.swell.max(SWELL * (1.0 - eased(gone(&w.cycle) - SINK, EBB)));
            t.zones = planned(w);
        }
        (t.swell > 0.001 || t.rise > 0.001).then_some(t)
    }

    /// Tiefste Uferlinie der Insel: Bis hierher steht der Fluss auch neben den Zonen.
    pub fn low(&self) -> f32 {
        REST - (REST - HIGH) * self.swell
    }

    /// Die inneren Kanten der Zonen: Welt-x, Richtung ins tiefe Wasser (−1 = links) und wie deutlich sie sperren (0 … 1).
    pub fn edges(&self) -> impl Iterator<Item = (f64, f64, f32)> {
        let edge = |z: &FloodZone| if z.from <= 0.0 { (z.to, -1.0) } else { (z.from, 1.0) };
        self.zones
            .iter()
            .flatten()
            .map(edge)
            .map(|(x, side)| (x, side, self.brink))
    }

    /// Wasserstand am Welt-x `u` in Units.
    #[allow(clippy::cast_possible_truncation)]
    pub fn at(&self, u: f64) -> Level {
        // Jenseits des Inselrands geht es tief weiter, darum zählt nur, wie weit es zur inneren Kante hinaus ist
        let out = self.edges().map(|(x, side, _)| (x - u) * side);
        let out = out.fold(f64::INFINITY, f64::min);
        let near = 1.0 - eased(out.max(0.0), RUNOUT);
        let h = self.swell + (1.0 - self.swell) * self.rise * near;
        let deep = eased(-out, EDGE);
        let over = smooth((REST - WALK) / (REST - HIGH), 0.99, h);
        Level {
            shore: REST - (REST - HIGH) * h,
            depth: over * (SHALLOW + (DEEP - SHALLOW) * deep),
            deep: self.rise * deep,
        }
    }
}

#[cfg(test)]
#[path = "tide_tests.rs"]
mod tests;
