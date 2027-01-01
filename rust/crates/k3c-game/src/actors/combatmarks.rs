//! Port von `native/k3c-game/actors/combatmarks.go`.
//!
//! Anzeigen der Kampfregeln an den Figuren (KS5, B-934, docs/rules/kampf.md): Krone am Kopf des Monarchen und auf dem
//! Kopf ihres Trägers (Gegner oder Mitspieler), Monarch ohne Krone und
//! die dezente Gruppenmarke der Truppe am Boden, alle aus gemalten Blättern (painted_signs.rs). Fliegende und liegende
//! Kronen, Portal-HP und Zahlstellen zeichnet props.

use k3c_platform::Canvas;
use k3c_sim::state::shared::CROWN_PLAYER;
use k3c_sim::state::{Player, World as SimWorld};

use super::Actors;
use super::figures::{Class, Figure, Key};
use super::markdraw::MARKS_HALF;
use super::painted_signs::{Badge, GROUP_SIGN};
use crate::view::cell::Cell;

// Assets der Anzeigen (data/paper.json › objekte) und die Animationen ihrer Varianten (Spieler 1 bis 4, 0 = ohne).
pub const CROWN_ASSET: &str = "icons/icon-krone";

pub const VARIANT_ANIMS: [&str; 5] = [
    "idle",
    "idle@spieler1",
    "idle@spieler2",
    "idle@spieler3",
    "idle@spieler4",
];

/// variantAnim ist die Animation der Variante für Spieler n (1 bis 4); sonst die Grundvariante.
#[allow(clippy::cast_sign_loss)]
pub fn variant_anim(n: i64) -> &'static str {
    if n < 1 || n >= VARIANT_ANIMS.len() as i64 {
        return VARIANT_ANIMS[0];
    }
    VARIANT_ANIMS[n as usize]
}

// Maße in Spiel-Pixeln (wie marks.rs).
/// das 32-px-Icon ist größer als die alte Form; am Kopf auf 24 px verkleinert
pub const CROWN_SCALE: f64 = 0.75;
/// Fuß der Krone über der Oberkante der Figur
pub const CROWN_ABOVE: f64 = 10.0;

/// Deckkraft der Spieler-Marke ohne Krone
pub const BARE_ALPHA: f64 = 0.3;

/// crownCarrier: Der Monarch p trägt die Krone eines Mitspielers (CrownPlayer, Träger ist er).
pub fn crown_carrier(w: &SimWorld, p: &Player) -> bool {
    w.players.iter().any(|o| {
        o.crown
            .as_ref()
            .is_some_and(|c| c.state == CROWN_PLAYER && c.carrier == p.id)
    })
}

impl Actors {
    /// crown zeichnet die Krone mit dem Fuß cy Spiel-Pixel über dem Fußpunkt der Figur.
    pub fn crown(&self, dst: &mut dyn Canvas, at: (&Cell, &Figure, f64), cy: f64) {
        let b = Badge {
            size: CROWN_SCALE,
            ..Badge::new(CROWN_ASSET, (0.0, cy))
        };
        self.ground_sign(dst, at, b, at.1.ui);
    }

    /// playerMarks zeichnet die getragene Krone eines Mitspielers (die eigene steckt im Bild des Königs).
    pub fn player_marks(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, p: &Player, w: &SimWorld) {
        if !c.camera.visible(p.x, MARKS_HALF) {
            return;
        }
        if crown_carrier(w, p) {
            self.crown(dst, (c, fg, p.x), self.top_px(fg) + CROWN_ABOVE);
        }
    }

    /// Die gemalten Marken der Gruppen: Kränze am Boden, darum in der Szene und vor allen Truppen, wie der Ring der Spieler.
    pub(super) fn group_rings(&self, dst: &mut dyn Canvas, c: &Cell, stage: i64, w: &SimWorld) {
        for t in w.troops.iter().filter(|t| t.group != 0 && !t.leader) {
            let k = Key {
                stage,
                class: Class::Troop,
                id: t.id,
            };
            if let Some(fg) = self.figs.get(&k) {
                self.ground_sign(dst, (c, fg, t.x), Badge::new(GROUP_SIGN, (0.0, 0.0)), fg.ui);
            }
        }
    }
}

#[cfg(test)]
#[path = "combatmarks_tests.rs"]
mod combatmarks_tests;
