//! Begleiter der Spieler 3 und 4 (B-1333): Figur, Sprung zum anderen Monarchen, Beutel und Hinweise. Gezeichnet wird, was in
//! `World::companions` steht; Regeln stehen in der Simulation (`k3c_sim::companion`).
//!
//! `figure.rs` wählt und zeichnet die Bewegung, `leap.rs` das Licht am alten und neuen Ort, `panel.rs` die Anzeige, `notes.rs`
//! die Meldungen über der Figur und den Hinweis für freie Controller.

mod figure;
mod leap;
mod notes;
mod panel;
mod texts;

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::Canvas;

use self::figure::Mime;
use self::leap::Burst;
use self::notes::Notes;
use crate::art::{Library, Painted};
use crate::view::cell::Cell;
use crate::view::companion::{MAX_COMPANIONS, number};
use crate::view::frame::Frame;
use crate::view::layer::{Drawer, Layer, Listener};

/// Das Blatt der Figur (`tools/paint/assets/companion`).
pub const SHEET: &str = "figuren/begleiter";

type SharedLib = Option<Rc<RefCell<Library>>>;

/// Was die Anzeige über die Bilder hinweg behält.
#[derive(Default)]
pub struct Troupe {
    lib: SharedLib,
    mimes: [Mime; MAX_COMPANIONS],
    bursts: Vec<Burst>,
    notes: Notes,
}

impl Troupe {
    fn art(&self) -> Option<Rc<Painted>> {
        self.lib.as_ref()?.borrow().painted.clone()
    }

    fn listen(&mut self, f: &Frame) {
        let art = self.art();
        leap::listen(&mut self.bursts, f);
        self.notes.listen(f);
        for s in &f.stages {
            let Some(w) = s.world.as_deref() else { continue };
            for c in w.companions.list.iter().filter(|c| !c.free) {
                if let Some(m) = number(c.index).and_then(|n| self.mimes.get_mut(n)) {
                    m.listen(art.as_deref(), c, (s.index, f));
                }
            }
        }
    }
}

/// Ein Zeichner je Ebene; alle teilen sich den Zustand.
struct Stagehand {
    t: Rc<RefCell<Troupe>>,
    layer: Layer,
}

impl Drawer for Stagehand {
    fn layer(&self) -> Layer {
        self.layer
    }

    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        let t = &mut *self.t.borrow_mut();
        if f.world(c).is_none() || f.scenery.on() {
            return;
        }
        let art = t.art();
        match self.layer {
            Layer::ACTORS => {
                let Some(art) = &art else { return };
                for b in f.companions(c) {
                    if let Some(n) = number(b.index) {
                        t.mimes[n].draw(dst, art, (c, f.clock), b, n);
                    }
                }
            }
            Layer::EFFECTS => {
                if let (Some(art), Some(s)) = (&art, f.seat(c.player)) {
                    leap::draw(&t.bursts, dst, art, (c, s.stage, f.clock));
                }
            }
            Layer::HUD => {
                let Some(lib) = &t.lib else { return };
                let l = &mut *lib.borrow_mut();
                panel::draw(dst, l, art.as_deref(), f, c);
                t.notes.draw(dst, l, art.as_deref(), f, c);
            }
            _ => {}
        }
    }
}

struct Ear(Rc<RefCell<Troupe>>);

impl Listener for Ear {
    fn listen(&mut self, f: &Frame) {
        self.0.borrow_mut().listen(f);
    }
}

/// Zeichner und Zuhörer des Moduls.
pub fn new(lib: SharedLib) -> (Vec<Box<dyn Drawer>>, Box<dyn Listener>) {
    let t = Rc::new(RefCell::new(Troupe {
        lib,
        ..Troupe::default()
    }));
    let hand = |layer: Layer| -> Box<dyn Drawer> {
        Box::new(Stagehand {
            t: Rc::clone(&t),
            layer,
        })
    };
    let drawers = [Layer::ACTORS, Layer::EFFECTS, Layer::HUD]
        .map(hand)
        .into_iter()
        .collect();
    (drawers, Box::new(Ear(t)))
}

#[cfg(test)]
mod tests;
