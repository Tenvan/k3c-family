//! Licht der gemalten Adern auf Boden und Figuren (B-906, B-1395): Farbe je Variante, Stärke nach der Eigenschaft `brightness`
//! der Ebene. Decke, Balken und Glut zeichnet die gemalte Ebene selbst.

use k3c_platform::{Canvas, Lamp, Rgb};
use k3c_sim::state::{ResourceNode, World};

use super::buildings::Look;
use super::nature::{mix, node_look};
use super::plan::{Planner, visible};
use super::veins::REACH;
use crate::art::brush::{UNIT, View, WALK};
use crate::view::cell::{Camera, Cell};

/// Eine gemalte Ader leuchtet selbst; ihr Licht auf Boden und Figuren: Höhe ohne Merkpunkt und Reichweite in Units, Stärke,
/// und so viele Lichter je Zelle.
const SHINE_UP: f32 = 0.9;
const SHINE_REACH: [f64; 2] = [5.5, 1.2];
const SHINE: f32 = 0.62;
pub const SHINES: usize = 4;

/// Weiches Licht einer gemalten Ader: Welt-x, Höhe und Reichweite in Units, Farbe und Stärke.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Shine {
    pub x: f64,
    pub y: f32,
    pub r: f32,
    pub color: Rgb,
    pub k: f32,
}

impl Shine {
    /// Meldet das Licht der laufenden Szene.
    pub fn light(&self, dst: &mut dyn Canvas, c: &Cell) {
        let v = View::new(c);
        let (x, y) = v.at(v.x(self.x), WALK - self.y * UNIT);
        dst.lamp(&Lamp {
            x,
            y,
            r: self.r * UNIT * v.s,
            k: self.k,
            color: self.color,
        });
    }
}

/// `trait_of` liefert den geltenden Wert der Eigenschaft `key`, begrenzt auf ihren Bereich; `None`, wenn das Biom sie
/// nicht hat.
fn trait_of(w: &World, key: &str) -> Option<i64> {
    let t = w.biome.traits.get(key)?;
    let v = w.level.nature.traits.get(key).copied().unwrap_or(t.default);
    Some(v.max(t.min).min(t.max))
}

/// `vein_glow` ist die Farbe des Scheins je Variante: Bernstein, Rubin und Smaragd, wie die Adern gemalt sind. Die Zierkristalle
/// der Höhle sind blau, keine Ader sieht so aus wie sie (B-1395).
pub fn vein_glow(variant: &str) -> Option<[u8; 4]> {
    match variant {
        "blau" => Some([255, 97, 13, 255]),
        "violett" => Some([214, 9, 18, 255]),
        "gruen" => Some([33, 143, 18, 255]),
        _ => None,
    }
}

impl Planner {
    /// `crystal_glow`: ein Licht in der Farbe jeder sichtbaren Kristall-Ader, Reichweite nach Wert, es pulsiert zur Uhr `clock`.
    #[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
    pub fn crystal_glow(&mut self, w: &World, k: &Camera, clock: f64) {
        self.shine.clear();
        let Some(v) = trait_of(w, "brightness") else {
            return;
        };
        for n in w.nodes.iter().filter(|n| n.kind == "crystalVein") {
            let Some(l) = self.painted_vein(n).filter(|_| visible(k, n.x, REACH)) else {
                continue;
            };
            let clr = vein_glow(&n.variant).or_else(|| vein_glow("blau")).unwrap_or_default();
            let pulse = 1.0 + 0.1 * (clock * 1.5 + f64::from(mix(n.x) % 628) / 100.0).sin();
            let at = self.art.as_ref().and_then(|a| a.point_of(l.asset, l.anim, "licht"));
            let [dx, y] = at.unwrap_or([0.0, -f64::from(SHINE_UP)]);
            self.shine.push(Shine {
                x: n.x + dx,
                y: -y as f32,
                r: (SHINE_REACH[0] + SHINE_REACH[1] * v as f64) as f32,
                color: [clr[0], clr[1], clr[2]].map(|c| f32::from(c) / 255.0),
                k: if v > 0 { SHINE * pulse as f32 } else { 0.0 },
            });
        }
        self.dim(k);
    }

    /// Das Blatt der Ader `n`, wenn es geladen ist.
    fn painted_vein(&self, n: &ResourceNode) -> Option<Look> {
        let l = node_look(&n.kind, n.x, "");
        self.size(l).map(|_| l)
    }
}
