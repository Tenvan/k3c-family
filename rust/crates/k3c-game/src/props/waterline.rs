//! B-1565: Das fertige Schiff liegt im Wasser. Der Vordergrund der Welt malt Ufer und Fluss vor die Bauten; darum wird der
//! Teil des Schiffs unter der Gehlinie nach ihm ein zweites Mal gezeichnet. Darüber bleibt es hinter den Figuren.

use k3c_platform::Canvas;
use k3c_sim::state::World;

use super::buildings::{site_look, site_stage};
use super::nature::ship_drop;
use super::painted::Works;
use super::plan::{Item, Shape};
use crate::art::Painted;
use crate::view::cell::Cell;

/// Zeichnet den Rumpf unter der Gehlinie über Ufer und Wasser; ohne fertiges Schiff nichts.
pub fn draw(dst: &mut dyn Canvas, art: &Painted, w: &World, c: &Cell, clock: f64) {
    let works = Works { art, clock, lit: true };
    for s in w.sites.iter().filter(|s| s.state == "built") {
        let drop = ship_drop(&s.kind, s.level);
        if drop <= 0.0 {
            continue;
        }
        let ship = Item {
            shape: Shape::Sprite,
            look: site_look(&s.kind, &s.state, site_stage(&s.kind, s.level, 1)),
            x: s.x,
            y: -drop,
            ..Default::default()
        };
        works.hull(dst, c, &ship);
    }
}
