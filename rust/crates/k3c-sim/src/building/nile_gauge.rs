//! Nilpegel (B-1418, Ägypten): zählt die Nächte bis zur nächsten Flut und verdoppelt am Tag danach die Ernte der Baumschule.
//! Beides folgt aus dem Zeitplan der Flut (`weather::Schedule`), nichts davon steht im Spielstand.

use serde_json::json;

use super::special::{NILE_GAUGE, standing};
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::weather_view::WeatherKind;
use crate::state::{World, WorldValues};
use crate::weather::Schedule;

/// Nächte bis zur nächsten Flut (0 = die kommende Nacht) und ob der Tag nach einer Flut ist. Die laufende Nacht zählt nicht.
fn read(s: &Schedule, day: i64, phase: &str) -> (Option<i64>, bool) {
    let night = phase == "night";
    let next = day + i64::from(night);
    let far = s.first.max(0) + 3 * s.every;
    let flood_in = (0..=far).find(|k| s.is_weather_night(next + k));
    (flood_in, !night && s.is_weather_night(day - 1))
}

pub(super) fn step(w: &mut World, v: &WorldValues) {
    let plan = w.weather_cfg.as_ref().filter(|p| p.kind == WeatherKind::Flut);
    let (Some((x, _)), Some(plan)) = (standing(w, v, NILE_GAUGE), plan) else {
        (w.special.flood_in, w.special.rich_harvest) = (None, false);
        return;
    };
    let now = read(&plan.schedule, w.cycle.day, &w.cycle.phase);
    if (w.special.flood_in, w.special.rich_harvest) == now {
        return;
    }
    (w.special.flood_in, w.special.rich_harvest) = now;
    let ev = json!({"x": unit_x(x), "nights": now.0, "rich": now.1});
    emit(w, "nileGauge", event(ev));
}

/// Was ein gefällter Baum bringt: `amount`, aus der Baumschule (`plant`) am Tag nach der Flut mehr.
pub fn harvest(w: &World, v: &WorldValues, plant: bool, amount: i64) -> i64 {
    if !plant || !w.special.rich_harvest {
        return amount;
    }
    let factor = v.special.get(NILE_GAUGE).map_or(1.0, |d| d.harvest_factor);
    (amount as f64 * factor).round() as i64
}
