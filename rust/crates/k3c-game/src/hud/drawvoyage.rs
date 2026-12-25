//! Die Schiffsfahrt im Vollbild (B-977, `VoyageDrawer`) auf der gemalten Seekarte (`seachart_voyage.rs`). `Hud` liegt hinter
//! `RefCell`, darum steht der Drawer auf `HudDrawer` und leiht `Hud` aus.

use k3c_platform::Canvas;

use super::Hud;
use super::HudDrawer;
use crate::view::frame::Frame;
use crate::view::voyage::{Voyage, VoyageDrawer};

impl Hud {
    /// voyage_ready meldet, ob die Fahrt `v` zu zeichnen ist: Schrift und beide Inseln auf der Route (`VoyageDrawer`; sonst
    /// zeigt game den Ladebildschirm, B-977/R5).
    pub fn voyage_ready(&mut self, f: &Frame, v: &Voyage) -> bool {
        self.font().is_some() && self.voy.build(&self.lang, &f.route, v)
    }

    /// draw_voyage zeichnet die Fahrt `v` über das ganze Bild `dst`; false = nichts gezeichnet (Schrift fehlt, Karte nicht
    /// baubar). Erst alle Prüfungen, dann Zeichnen.
    pub fn draw_voyage(&mut self, dst: &mut dyn Canvas, f: &Frame, v: &Voyage) -> bool {
        if !self.voyage_ready(f, v) {
            return false;
        }
        let y = std::mem::take(&mut self.voy);
        let ok = self.draw_chart_voyage(dst, &y, v);
        self.voy = y;
        ok
    }
}

impl VoyageDrawer for HudDrawer {
    fn voyage_ready(&self, f: &Frame, v: &Voyage) -> bool {
        self.hud.try_borrow_mut().is_ok_and(|mut h| h.voyage_ready(f, v))
    }

    fn draw_voyage(&self, dst: &mut dyn Canvas, f: &Frame, v: &Voyage) -> bool {
        self.hud.try_borrow_mut().is_ok_and(|mut h| h.draw_voyage(dst, f, v))
    }
}
