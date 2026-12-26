//! Port von `native/k3c-game/actors/markdraw.go`.
//!
//! Zeichnen der Anzeigen (marks.rs) an den Figuren: Lebensbalken in Goldfassung (`art::gauge`), Beutesack, Traglast und die Marke
//! des Spielers am Boden (painted_signs.rs).

use k3c_platform::Canvas;
use k3c_sim::state::{Enemy, Player, Troop};

use super::Actors;
use super::catalog::{Catalog, UNIT_PX};
use super::combatmarks::BARE_ALPHA;
use super::figures::Figure;
use super::marks::{
    BarLook, ENEMY_BAR, GAUGE_ABOVE, TROOP_BAR, bar_fraction, bar_visible, carrying, has_loot, load_at, loot_center,
    stolen_crown_foot,
};
use super::painted_signs::{Badge, LOAD_SIGN, LOOT_SIGN, player_sign};
use crate::art::gauge;
use crate::view::cell::Cell;
use crate::view::lead_boss::lead_boss;

/// marksHalf: halbe Breite der Anzeigen in Units (Balken 50 px, Punkt 56 px) für die Sichtprüfung.
pub const MARKS_HALF: f64 = 2.0;

/// anchor ist der Bezugspunkt der Anzeigen einer Figur: Fußpunkt (sx, sy) in Fenster-px, s Fenster-px je Spiel-Pixel.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Anchor {
    pub sx: f64,
    pub sy: f64,
    pub s: f64,
}

/// marksAnchor liefert den Bezugspunkt der Anzeigen der Figur fg bei Welt-x x, wenn sie in die Zelle ragen.
pub fn marks_anchor(c: &Cell, fg: &Figure, x: f64) -> Option<Anchor> {
    if !c.camera.visible(x, MARKS_HALF) {
        return None;
    }
    Some(Anchor {
        sx: c.camera.screen_x(fg.place(x)),
        sy: c.screen_y(fg.lift),
        s: c.camera.scale / UNIT_PX,
    })
}

/// Lebensbalken der Figur: schmal in Goldfassung dicht über dem Kopf.
fn life(dst: &mut dyn Canvas, a: Anchor, l: BarLook, top: f64, (frac, alpha): (f64, f64)) {
    let fill = if l.foe { gauge::FOE } else { gauge::LIFE };
    let at = (a.sx, a.sy - (top + GAUGE_ABOVE) * a.s, l.width * a.s);
    gauge::gauge(dst, at, UNIT_PX * a.s, frac, fill, alpha);
}

/// Der Boss, dessen Balken die Anzeige oben im Bild des Monarchen bei Welt-x `at` zeigt.
pub(super) fn boss_on_top(cat: &Catalog, enemies: &[Enemy], at: f64) -> Option<i64> {
    lead_boss(enemies, at, |kind| cat.end_bosses.iter().any(|b| b == kind)).map(|e| e.id)
}

/// Ob der Gegner einen Balken über dem Kopf trägt: Darauf verzichtet nur der Boss `on_top`, sein Balken steht schon oben.
pub(super) fn wears_bar(e: &Enemy, on_top: Option<i64>) -> bool {
    bar_visible(e.hp, e.max_hp) && on_top != Some(e.id)
}

impl Actors {
    /// topPx ist die Oberkante der ruhenden Figur über dem Fußpunkt in Spiel-Pixeln.
    pub fn top_px(&self, fg: &Figure) -> f64 {
        self.painted_top(fg).unwrap_or(fg.look.height * UNIT_PX)
    }

    /// troopMarks zeichnet Last und Lebensbalken einer Truppe.
    pub fn troop_marks(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, t: &Troop) {
        let Some(a) = marks_anchor(c, fg, t.x) else {
            return;
        };
        let top = self.top_px(fg);
        if carrying(t.job.as_ref()) && !self.shows_extra(fg) {
            self.ground_sign(dst, (c, fg, t.x), Badge::new(LOAD_SIGN, load_at(top, fg.left)), fg.ui);
        }
        self.leader_shield(dst, (c, fg), t, top);
        if bar_visible(t.hp, t.max_hp) {
            life(dst, a, TROOP_BAR, top, (bar_fraction(t.hp, t.max_hp), fg.ui));
        }
    }

    /// enemyMarks zeichnet Beutesack, geraubte Krone und Lebensbalken eines Gegners.
    pub fn enemy_crown(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, e: &Enemy) {
        if e.crown.is_some() {
            // Kronenraub: der Gegner trägt die Krone über dem Kopf, mit Beute über dem Sack
            let foot = stolen_crown_foot(self.top_px(fg), has_loot(e.carried_gold));
            self.crown(dst, (c, fg, e.x), foot);
        }
    }

    pub fn enemy_marks(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, e: &Enemy, on_top: Option<i64>) {
        let Some(a) = marks_anchor(c, fg, e.x) else {
            return;
        };
        let top = self.top_px(fg);
        if has_loot(e.carried_gold) {
            self.ground_sign(dst, (c, fg, e.x), Badge::new(LOOT_SIGN, loot_center(top)), fg.ui);
        }
        self.enemy_crown(dst, c, fg, e);
        if wears_bar(e, on_top) {
            life(dst, a, ENEMY_BAR, top, (bar_fraction(e.hp, e.max_hp), fg.ui));
        }
    }

    /// playerMarker zeichnet die Marke in der Spielerfarbe unter den Füßen (vor der Figur).
    pub fn player_marker(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, p: &Player) {
        if !c.camera.visible(p.x, MARKS_HALF) {
            return;
        }
        // ohne Krone: Spielerfarbe bleibt, die Marke ist gedämpft
        let dim = if p.crown.is_some() { BARE_ALPHA } else { 1.0 };
        let b = Badge::new(player_sign(p.index), (0.0, 0.0));
        self.ground_sign(dst, (c, fg, p.x), b, dim * fg.ui);
    }
}
