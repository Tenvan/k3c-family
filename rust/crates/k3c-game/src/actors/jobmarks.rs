//! Tätigkeits-Symbol über Handwerkern (WK2.3, B-1254): eine helle Blase über dem Lebensbalken, darin das Icon des
//! Rohstoffs oder Werkzeugs; wofür es kein Icon gibt, ein aus Rechtecken gezeichnetes Zeichen. Auswahl (`job_sign`)
//! ist reine Rechnung; Maße in Spiel-Pixeln wie marks.rs.

use k3c_platform::Canvas;
use k3c_sim::state::{Troop, World as SimWorld};
use k3c_sim::unit::armor::FETCH_ARMOR;
use k3c_sim::world::values_room::values;
use k3c_sim::world::vein::gather_of;

use super::Actors;
use super::catalog::UNIT_PX;
use super::figures::Figure;
use super::markdraw::{Anchor, Ink, marks_anchor, tint};
use super::marks::BoxPx;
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

/// Die Icons der Blase, die actors für jedes Level anmeldet.
pub const SIGN_ASSETS: [&str; 9] = [
    BOW_ICON,
    BELT_ICON,
    IRON_ICON,
    WOOD_ICON,
    CRYSTAL_ICON,
    COPPER_ICON,
    ARMOR_ICON,
    SWORD_ICON,
    STONE_ICON,
];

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

/// Mitte der Blase über der Oberkante der Figur (über dem Lebensbalken und der Gruppenmarke)
pub const SIGN_ABOVE: f64 = 34.0;
pub const SIGN_SIZE: f64 = 24.0;
const SIGN_FILL: u32 = 0xf4_ecd8;
const SIGN_EDGE: u32 = 0x3b_2414;
const SIGN_INK: u32 = 0x3b_2414;
const SIGN_ALPHA: f64 = 0.92;
/// Verkleinerung des 32-px-Icons in die Blase und sein Fuß unter der Blasen-Mitte
const ICON_SCALE: f64 = 0.55;
const ICON_FOOT: f64 = 9.0;

/// Was die Blase zeigt.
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
pub fn job_sign(w: &SimWorld, t: &Troop) -> Option<Sign> {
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
        "build" => Some(Sign::Build),
        "repair" => Some(Sign::Repair),
        _ => None,
    }
}

const fn bar(cx: f64, cy: f64, w: f64, h: f64) -> BoxPx {
    BoxPx { cx, cy, w, h }
}

/// Die Rechtecke eines gezeichneten Zeichens um die Blasen-Mitte (y nach oben); leer bei Icons.
pub fn glyph(sign: Sign) -> &'static [BoxPx] {
    const WAIT: [BoxPx; 3] = [
        bar(-6.0, 0.0, 3.0, 3.0),
        bar(0.0, 0.0, 3.0, 3.0),
        bar(6.0, 0.0, 3.0, 3.0),
    ];
    // Hammer: Stiel und Kopf
    const BUILD: [BoxPx; 2] = [bar(0.0, -2.0, 3.0, 11.0), bar(0.0, 5.0, 12.0, 5.0)];
    // Flicken: Kreuz
    const REPAIR: [BoxPx; 2] = [bar(0.0, 0.0, 4.0, 14.0), bar(0.0, 0.0, 14.0, 4.0)];
    // Pfeil nach unten: Schaft und gestufte Spitze
    const PICKUP: [BoxPx; 4] = [
        bar(0.0, 3.0, 4.0, 8.0),
        bar(0.0, -2.0, 12.0, 2.0),
        bar(0.0, -4.0, 8.0, 2.0),
        bar(0.0, -6.0, 4.0, 2.0),
    ];
    match sign {
        Sign::Wait => &WAIT,
        Sign::Build => &BUILD,
        Sign::Repair => &REPAIR,
        Sign::Pickup => &PICKUP,
        Sign::Icon(_) => &[],
    }
}

impl Actors {
    /// jobMark zeichnet die Blase mit der Tätigkeit der Truppe über ihrem Kopf.
    pub fn job_mark(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, w: &SimWorld, t: &Troop) {
        let (Some(sign), Some(ink), Some(a)) = (job_sign(w, t), &self.ink, marks_anchor(c, fg, t.x)) else {
            return;
        };
        if fg.painted {
            return self.painted_sign(dst, c, fg, t, (sign, a));
        }
        let cy = self.top_px(fg) + SIGN_ABOVE;
        let disc = |d: f64| bar(0.0, cy, d, d);
        ink.oval(dst, a, disc(SIGN_SIZE + 3.0), tint(SIGN_EDGE, SIGN_ALPHA * fg.ui));
        ink.oval(dst, a, disc(SIGN_SIZE), tint(SIGN_FILL, SIGN_ALPHA * fg.ui));
        if let Sign::Icon(asset) = sign {
            self.sign_icon(dst, ink, a, asset, cy, fg.ui);
        }
        for b in glyph(sign) {
            let at = bar(b.cx, cy + b.cy, b.w, b.h);
            ink.rect(dst, a, at, 0.0, tint(SIGN_INK, fg.ui));
        }
    }

    /// Gemalte Welt: Arbeit und Last zeigt die Figur selbst. Zu sehen ist nur, wer wartet (drei Goldpunkte, die der Reihe nach
    /// aufleuchten) und was einer gerade holt.
    fn painted_sign(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, t: &Troop, (sign, a): (Sign, Anchor)) {
        let cy = self.top_px(fg) + SIGN_ABOVE * 0.5;
        match sign {
            Sign::Wait => {
                for (i, dx) in [-8.0, 0.0, 8.0].into_iter().enumerate() {
                    let beat = (self.now * 0.7 + fg.shift - i as f64 * 0.16).rem_euclid(1.0);
                    let k = 0.45 + 0.55 * (1.0 - (beat * 3.0).min(1.0));
                    let (x, y) = (a.sx + dx * a.s, a.sy - cy * a.s);
                    gilt::gem(dst, x, y, (2.6 + 0.8 * k) * a.s, k * fg.ui);
                }
            }
            Sign::Icon(asset) if t.job.as_ref().is_some_and(|j| j.r#type.starts_with("fetch")) => {
                let Some(lib) = &self.lib else {
                    return;
                };
                let l = lib.borrow();
                let Some(clip) = l.painted.as_ref().and_then(|p| p.clip(asset, "idle")) else {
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

    fn sign_icon(&self, dst: &mut dyn Canvas, ink: &Ink, a: Anchor, asset: &str, cy: f64, alpha: f64) {
        let Some(lib) = &self.lib else {
            return;
        };
        if let Some(s) = lib.borrow().sheet(asset, "idle") {
            ink.sprite(dst, a, s, 0, (0.0, cy - ICON_FOOT), ICON_SCALE, false, alpha);
        }
    }
}

#[cfg(test)]
#[path = "jobmarks_tests.rs"]
mod jobmarks_tests;
