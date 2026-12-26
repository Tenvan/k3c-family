//! Port von `native/k3c-game/actors/marks.go`.
//!
//! Anzeigen an den Figuren (NG12, B-806): Lebensbalken, Beute-Gold der Gegner, Last der Bauern und der Punkt unter
//! dem Monarchen. Spiegel von src/scenes/render/worldRenderer.ts (bar, createTroop, createEnemy, createPlayer).
//! Alles hier ist reine Rechnung in Spiel-Pixeln des Browsers (32 je Unit) relativ zum Fußpunkt der Figur, x nach
//! rechts, y nach oben; markdraw.rs zeichnet sie.

use k3c_sim::state::Job;

use crate::view::frame::Seat;

/// barLook ist die Breite eines Balkens und ob er einem Gegner gehört (Farbe der Füllung).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BarLook {
    pub width: f64,
    pub foe: bool,
}

// Balken je Figurenart (createTroop, createEnemy, createPlayer).
pub const TROOP_BAR: BarLook = BarLook {
    width: 36.0,
    foe: false,
};
pub const ENEMY_BAR: BarLook = BarLook { width: 44.0, foe: true };

// Maße der übrigen Anzeigen.
pub const LOOT_RADIUS: f64 = 10.0;
/// Mitte des Goldkreises über der Oberkante
pub const LOOT_ABOVE: f64 = 12.0;

/// Mitte der Last in Anteilen der Figurenhöhe
pub const LOAD_HEIGHT: f64 = 0.55;
/// seitlicher Versatz, hinter dem Rücken
pub const LOAD_SIDE: f64 = 14.0;
/// BarVisible: Der Balken erscheint nur bei verletzter Figur (hp < maxHp); ohne Lebenswert (maxHp ≤ 0) nie.
pub fn bar_visible(hp: f64, max_hp: f64) -> bool {
    max_hp > 0.0 && hp < max_hp
}

/// BarFraction ist der gefüllte Anteil 0 … 1 (Phaser.Math.Clamp(hp / maxHp)).
pub fn bar_fraction(hp: f64, max_hp: f64) -> f64 {
    if max_hp <= 0.0 {
        return 0.0;
    }
    k3c_det::fmin(k3c_det::fmax(hp / max_hp, 0.0), 1.0)
}

/// HasLoot: Der Gegner trägt geklautes Gold (carriedGold > 0) und zeigt den Goldkreis.
pub fn has_loot(carried_gold: i64) -> bool {
    carried_gold > 0
}

/// Carrying: Der Bauer trägt etwas zum Lager (Auftrag carry) und zeigt seine Last.
pub fn carrying(j: Option<&Job>) -> bool {
    j.is_some_and(|j| j.r#type == "carry")
}

/// LoadOffset ist der seitliche Versatz der Last in px: hinter dem Rücken, also bei Blick nach links rechts davon.
pub fn load_offset(left: bool) -> f64 {
    if left { LOAD_SIDE } else { -LOAD_SIDE }
}

/// Seated: Der Monarch mit Spieler-Index monarch gehört einem lokalen Spieler (Frame.Seats); freie Monarchen
/// (niemand steuert sie) bleiben unsichtbar (worldRenderer.ts › sync(hidden), GameScene.ts).
pub fn seated(seats: &[Seat], monarch: i64) -> bool {
    seats.iter().any(|s| s.monarch == monarch)
}

/// Unterkante des gemalten Balkens über der Oberkante der Figur in Spiel-Pixeln: dicht über dem Kopf.
pub const GAUGE_ABOVE: f64 = 5.0;

/// lootCenter ist die Mitte des Goldkreises über einer Figur mit Oberkante topPx.
pub fn loot_center(top_px: f64) -> (f64, f64) {
    (0.0, top_px + LOOT_ABOVE)
}

/// Fuß der geraubten Krone über einem Gegner mit Oberkante `top_px`: über dem Goldkreis, ohne Beute dicht über dem Balken.
pub fn stolen_crown_foot(top_px: f64, loot: bool) -> f64 {
    top_px
        + if loot {
            LOOT_ABOVE + 2.0 * LOOT_RADIUS + 10.0
        } else {
            GAUGE_ABOVE + 9.0
        }
}

/// Ort der Last einer Figur der Höhe `top_px`, die nach links (`left`) schaut.
pub fn load_at(top_px: f64, left: bool) -> (f64, f64) {
    (load_offset(left), top_px * LOAD_HEIGHT)
}

#[cfg(test)]
#[path = "marks_tests.rs"]
mod marks_tests;
