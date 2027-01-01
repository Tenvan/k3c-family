//! Tätigkeits-Symbol über Handwerkern (WK2.3, B-1254): Wer wartet, trägt drei Goldpunkte über dem Kopf, wer Ausrüstung holt,
//! ihr Icon, wer abbaut oder trägt, das des Rohstoffs (B-1491). Die Auswahl (`job_sign`) ist reine Rechnung; Maße in Spiel-Pixeln wie
//! marks.rs.

use k3c_platform::Canvas;
use k3c_sim::state::{Troop, World as SimWorld};
use k3c_sim::unit::armor::FETCH_ARMOR;
use k3c_sim::unit::ninja::FETCH_KATANA;
use k3c_sim::world::values_room::values;
use k3c_sim::world::vein::gather_of;

use super::Actors;
use super::catalog::UNIT_PX;
use super::figures::Figure;
use super::markdraw::{Anchor, marks_anchor};
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::gilt;
use crate::view::cell::Cell;

const BOW_ICON: &str = "icons/icon-bogen";
const SWORD_ICON: &str = "icons/icon-schwert";
const ARMOR_ICON: &str = "icons/icon-ruestung";
const BELT_ICON: &str = "icons/icon-guertel";
const WOOD_ICON: &str = "icons/icon-holz";
const STONE_ICON: &str = "icons/icon-stein";
const COPPER_ICON: &str = "icons/icon-kupfer";
const IRON_ICON: &str = "icons/icon-eisen";
const CRYSTAL_ICON: &str = "icons/icon-kristall";

/// Das Icon eines Rohstoffs; eigene Zuordnung, weil actors hud nicht einbinden darf (B-792).
fn resource_icon(resource: &str) -> Option<&'static str> {
    match resource {
        "wood" => Some(WOOD_ICON),
        "stone" => Some(STONE_ICON),
        "copper" => Some(COPPER_ICON),
        "iron" => Some(IRON_ICON),
        "crystal" => Some(CRYSTAL_ICON),
        _ => None,
    }
}

/// Mitte des Zeichens über der Oberkante der Figur
pub const SIGN_ABOVE: f64 = 17.0;
/// Fuß des Icons unter der Mitte des Zeichens
const ICON_FOOT: f64 = 9.0;

/// Was ein Handwerker gerade tut.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Sign {
    /// kein Auftrag
    Wait,
    /// Abbauen, Tragen oder Werkzeug holen
    Icon(&'static str),
    Build,
    Repair,
    /// Liegendes aufheben bzw. etwas ohne eigenes Icon tragen
    Pickup,
}

/// Das Symbol der Truppe `t`: Handwerker (Bürger im Dienst mit Werkzeuggürtel, auch der Bergmann) zeigen ihre
/// Tätigkeit, Bürger ohne Werkzeug nur, wenn sie gerade eines holen. Alle anderen haben keins.
/// Der Krieger auf dem Weg zum Dojo (B-1431) zeigt das Schwert, das er dort gegen das Katana tauscht.
pub fn job_sign(w: &SimWorld, t: &Troop) -> Option<Sign> {
    if t.job.as_ref().is_some_and(|j| j.r#type == FETCH_KATANA) {
        return Some(Sign::Icon(SWORD_ICON));
    }
    if t.kind != "citizen" || t.wild {
        return None;
    }
    let works = t.hammer || t.profession == "miner";
    let Some(job) = t.job.as_ref() else {
        return works.then_some(Sign::Wait);
    };
    let fetch = match job.r#type.as_str() {
        "fetchBow" => Some(Sign::Icon(BOW_ICON)),
        "fetchSword" => Some(Sign::Icon(SWORD_ICON)),
        "fetchHammer" => Some(Sign::Icon(BELT_ICON)),
        FETCH_ARMOR => Some(Sign::Icon(ARMOR_ICON)),
        // liegende Ausrüstung holt nur, wer noch keine hat (`unit/warrior.rs`)
        "pickup" => Some(Sign::Pickup),
        _ => None,
    };
    if fetch.is_some() || !works {
        return fetch;
    }
    match job.r#type.as_str() {
        "gather" => {
            let node = w.nodes.iter().find(|n| n.id == job.node_id)?;
            let v = values(w);
            resource_icon(&gather_of(&v, &node.kind)?.resource).map(Sign::Icon)
        }
        "carry" => Some(resource_icon(&job.resource).map_or(Sign::Pickup, Sign::Icon)),
        // B-1548: unterwegs zum Bau der Gürtel; am Platz zeigt die Figur selbst, was sie tut
        "build" | "repair" if on_the_way(w, t, job.site_id) => Some(Sign::Icon(BELT_ICON)),
        "build" => Some(Sign::Build),
        "repair" => Some(Sign::Repair),
        _ => None,
    }
}

/// Ab diesem Abstand zum Bauplatz (Units) gilt ein Handwerker als noch unterwegs.
const ARRIVED: f64 = 2.0;

fn on_the_way(w: &SimWorld, t: &Troop, site: i64) -> bool {
    let x = if site == w.castle.id {
        Some(w.castle.x)
    } else {
        w.sites.iter().find(|s| s.id == site).map(|s| s.x)
    };
    x.is_some_and(|x| (x - t.x).abs() > ARRIVED)
}

impl Actors {
    /// jobMark zeichnet das Zeichen der Truppe über ihrem Kopf.
    pub fn job_mark(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, w: &SimWorld, t: &Troop) {
        if let (Some(sign), Some(a)) = (job_sign(w, t), marks_anchor(c, fg, t.x)) {
            self.painted_sign(dst, c, fg, t, (sign, a));
        }
    }

    /// Zu sehen ist, wer wartet (drei Goldpunkte, die der Reihe nach aufleuchten), was einer holt und was er abbaut
    /// oder trägt (B-1491) und wer zum Bau geht (B-1548); am Platz zeigt die Figur selbst, was sie tut.
    fn painted_sign(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, t: &Troop, (sign, a): (Sign, Anchor)) {
        let cy = self.top_px(fg) + SIGN_ABOVE;
        match sign {
            Sign::Wait => {
                for (i, dx) in [-8.0, 0.0, 8.0].into_iter().enumerate() {
                    let beat = (self.now * 0.7 + fg.shift - i as f64 * 0.16).rem_euclid(1.0);
                    let k = 0.45 + 0.55 * (1.0 - (beat * 3.0).min(1.0));
                    let (x, y) = (a.sx + dx * a.s, a.sy - cy * a.s);
                    gilt::gem(dst, x, y, (2.6 + 0.8 * k) * a.s, k * fg.ui);
                }
            }
            Sign::Icon(asset) => {
                let Some(lib) = &self.lib else {
                    return;
                };
                let l = lib.borrow();
                let Some(clip) = l.painted.as_ref().and_then(|p| p.clip(asset, "idle")) else {
                    #[cfg(test)]
                    crate::art::asked::lack(asset, "idle");
                    return;
                };
                let v = View::new(c);
                let lift = fg.lift + (cy - ICON_FOOT) / UNIT_PX;
                #[allow(clippy::cast_possible_truncation)]
                let at = Place::new(v.x(t.x + fg.side), WALK - lift as f32 * UNIT).sized(0.8);
                #[allow(clippy::cast_possible_truncation)]
                Brush { dst, v }.sign(clip, 0, at, fg.ui as f32);
            }
            _ => {}
        }
    }
}

#[cfg(test)]
#[path = "jobmarks_tests.rs"]
mod jobmarks_tests;
