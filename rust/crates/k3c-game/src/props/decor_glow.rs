//! Port von `native/k3c-game/props/decor_glow.go`: Darstellung der Natur-Eigenschaften, Teil 2 (B-904 bis B-906):
//! Stützbalken und Verfall der Mine, Glut des Eisenstollens, Schein der Kristall-Adern. Regeln wie `decor.rs` (Wert je
//! Stufe, Orte aus der Position).

use k3c_platform::{Canvas, Lamp, Rgb};
use k3c_sim::state::{ResourceNode, World};

use super::buildings::Look;
use super::decor::{cell_hash, span, trait_of};
use super::nature::{mix, node_look};
use super::plan::{Item, Planner, Shape, visible};
use super::veins::REACH;
use crate::art::brush::{UNIT, View, WALK};
use crate::view::cell::{Camera, Cell};

// Maße der Darstellung in Units.
/// Abstand der Stützbalken-Rahmen
pub const BEAM_STEP: f64 = 8.0;
/// um die Burg kein Rahmen
pub const BEAM_HUB: f64 = 10.0;
/// Höhe des Querbalkens
pub const BEAM_HEIGHT: f64 = 4.0;
/// halber Abstand der Pfosten
pub const BEAM_HALF: f64 = 1.3;
/// Breite der Balken
pub const BEAM_WIDTH: f64 = 0.25;
/// Raster der Glutpunkte
pub const EMBER_STEP: f64 = 1.5;
/// Höhe des Hitze-Schleiers
pub const HAZE_HEIGHT: f64 = 1.2;
/// Mitte des Scheins über dem Boden (halbe Höhe der Ader)
pub const VEIN_GLOW_MID: f64 = 1.0;

pub const BEAM_WOOD: [u8; 4] = [107, 74, 47, 255];
pub const RUBBLE_STONE: [u8; 4] = [96, 80, 66, 255];
pub const EMBER_COLOR: [u8; 4] = [255, 122, 40, 255];
pub const HAZE_COLOR: [u8; 4] = [200, 52, 20, 255];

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
    /// `mine_beams`: alle `BEAM_STEP` Units ein Stützbalken-Rahmen; verfallen, wenn `mix % 4 < Wert` (B-904).
    pub fn mine_beams(&mut self, w: &World, k: &Camera) {
        let Some(v) = trait_of(w, "decay") else {
            return;
        };
        let Some((from, to)) = span(w, k, BEAM_STEP, BEAM_HALF + 2.0) else {
            return;
        };
        let mut x = from;
        while x < to {
            if (x - w.hub_x).abs() >= BEAM_HUB {
                if i64::from(cell_hash(x, BEAM_STEP, 307) % 4) < v {
                    self.broken_beam(x);
                } else {
                    self.beam(x - BEAM_HALF, 0.0, x - BEAM_HALF, BEAM_HEIGHT);
                    self.beam(x + BEAM_HALF, 0.0, x + BEAM_HALF, BEAM_HEIGHT);
                    self.beam(x - BEAM_HALF - 0.3, BEAM_HEIGHT, x + BEAM_HALF + 0.3, BEAM_HEIGHT);
                }
            }
            x += BEAM_STEP;
        }
    }

    /// `broken_beam`: ein Pfosten schief, der Querbalken hängt schräg herab, darunter drei Brocken Geröll.
    pub fn broken_beam(&mut self, x: f64) {
        self.beam(x - BEAM_HALF, 0.0, x - BEAM_HALF + 0.7, BEAM_HEIGHT - 0.4);
        self.beam(x + BEAM_HALF, 0.0, x + BEAM_HALF, BEAM_HEIGHT);
        self.beam(x + BEAM_HALF + 0.3, BEAM_HEIGHT, x - BEAM_HALF + 0.2, 1.4);
        for (i, dx) in [-0.6, -0.1, 0.35].into_iter().enumerate() {
            let s = 0.22 + 0.08 * (i % 2) as f64;
            Planner::rect(&mut self.body, x + dx, 0.0, s, s * 0.8, RUBBLE_STONE);
        }
    }

    /// `beam` legt eine Balken-Linie an.
    pub fn beam(&mut self, x: f64, y: f64, x2: f64, y2: f64) {
        self.body.push(Item {
            shape: Shape::Line,
            x,
            y,
            x2,
            y2,
            size: BEAM_WIDTH,
            clr: BEAM_WOOD,
            ..Default::default()
        });
    }

    /// `embers`: Hitze-Schleier am Boden und Glutpunkte (`mix % 8 < 2 · Wert`), Deckkraft pulsiert mit der Uhr (B-905).
    pub fn embers(&mut self, w: &World, k: &Camera, clock: f64) {
        let Some(v) = trait_of(w, "glow").filter(|&v| v > 0) else {
            return;
        };
        let Some((from, to)) = span(w, k, EMBER_STEP, 1.0) else {
            return;
        };
        self.body.push(Item {
            shape: Shape::Rect,
            x: (from + to) / 2.0,
            w: to - from,
            h: HAZE_HEIGHT,
            clr: HAZE_COLOR,
            alpha: 0.06 * v as f32,
            ..Default::default()
        });
        let mut x = from;
        while x < to {
            let h = cell_hash(x, EMBER_STEP, 401);
            if i64::from(h % 8) < 2 * v {
                let r = 0.08 + f64::from((h >> 4) % 11) / 100.0;
                let y = 0.05 + f64::from((h >> 8) % 36) / 100.0;
                let phase = f64::from((h >> 12) % 628) / 100.0;
                let a = (0.55 + 0.4 * (clock * 2.3 + phase).sin()) as f32;
                self.body.push(Item {
                    shape: Shape::Circle,
                    x: x + f64::from((h >> 16) % 10) / 10.0,
                    y,
                    w: r,
                    clr: EMBER_COLOR,
                    alpha: a,
                    ..Default::default()
                });
            }
            x += EMBER_STEP;
        }
    }

    /// `crystal_glow`: Schein in der Farbe jeder sichtbaren Kristall-Ader, Radius und Deckkraft nach Wert (B-906); er
    /// liegt vor der Ader in der Zeichenliste, also hinter ihr. Eine gemalte Ader bekommt statt der Scheiben ein Licht.
    #[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
    pub fn crystal_glow(&mut self, w: &World, k: &Camera, clock: f64) {
        self.shine.clear();
        let Some(v) = trait_of(w, "brightness") else {
            return;
        };
        let r = 0.8 + 0.6 * v as f64;
        for n in w.nodes.iter().filter(|n| n.kind == "crystalVein") {
            let look = self.painted_vein(n);
            if !visible(k, n.x, if look.is_some() { REACH } else { r }) {
                continue;
            }
            let clr = vein_glow(&n.variant).or_else(|| vein_glow("blau")).unwrap_or_default();
            let pulse = 1.0 + 0.1 * (clock * 1.5 + f64::from(mix(n.x) % 628) / 100.0).sin();
            if let Some(l) = look {
                let at = self.art.as_ref().and_then(|a| a.point(l.asset, l.anim, "licht", 0));
                let [dx, y] = at.unwrap_or([0.0, -f64::from(SHINE_UP)]);
                self.shine.push(Shine {
                    x: n.x + dx,
                    y: -y as f32,
                    r: (SHINE_REACH[0] + SHINE_REACH[1] * v as f64) as f32,
                    color: [clr[0], clr[1], clr[2]].map(|c| f32::from(c) / 255.0),
                    k: if v > 0 { SHINE * pulse as f32 } else { 0.0 },
                });
                continue;
            }
            let a = (0.12 * v as f64 * pulse) as f32;
            for radius in [r, r * 0.55] {
                self.body.push(Item {
                    shape: Shape::Circle,
                    x: n.x,
                    y: VEIN_GLOW_MID,
                    w: radius,
                    clr,
                    alpha: a,
                    ..Default::default()
                });
            }
        }
        self.dim(k);
    }

    /// Das gemalte Blatt der Ader `n`, wenn es eines gibt.
    fn painted_vein(&self, n: &ResourceNode) -> Option<Look> {
        let l = node_look(&n.kind, n.x, "");
        self.art.as_ref()?.clip(l.asset, l.anim).map(|_| l)
    }
}
