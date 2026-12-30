//! Port von `native/k3c-game/actors/draw.go`.
//!
//! Zeichnen der Figuren einer Zelle: hinten nach vorn Truppen, Gegner, Monarchen (Reihenfolge der Simulation), nur
//! sichtbare. Draw ändert keinen Zustand der Simulation, es zeichnet die Pose, die Listen gewählt hat (painted.rs).
//! `ActorsDrawer` hüllt `Actors` in Drawer und Listener ein.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::Canvas;
use k3c_sim::state::World as SimWorld;

use super::Actors;
use super::figures::{Class, Key};
use super::markdraw::boss_on_top;
use super::marks::seated;
use crate::art::brush::SIGNS;
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use crate::view::layer::{Drawer, Layer, Listener};

/// ActorsDrawer meldet `Actors` als Drawer (LayerActors) und Listener an; beide teilen sich
/// den Zustand hinter `Rc<RefCell>`.
pub struct ActorsDrawer {
    pub a: Rc<RefCell<Actors>>,
}

impl Drawer for ActorsDrawer {
    fn layer(&self) -> Layer {
        Layer::ACTORS
    }

    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        self.a.borrow_mut().draw(dst, f, c);
    }
}

impl Listener for ActorsDrawer {
    /// Löst nach einem Weltwechsel die Welt-Skins auf und gleicht dann die Figuren ab.
    fn listen(&mut self, f: &Frame) {
        let mut a = self.a.borrow_mut();
        a.follow_skins(f.stages.iter().filter_map(|s| s.world.as_deref()));
        a.listen(f);
    }
}

impl Actors {
    /// Draw zeichnet die Figuren der Zelle c.
    pub fn draw(&mut self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        if self.cat.is_none() || self.lib.is_none() {
            return;
        }
        let Some(w) = f.world(c) else {
            return;
        };
        let Some(s) = f.seat(c.player) else {
            return;
        };
        self.run_out(f.clock);
        let marks = !f.scenery.on(); // Startfilm und Kulisse: keine Balken und Zeichen
        // Balken und Zeichen liegen über der fertigen Szene (`SIGNS`): Sie spiegeln sich nicht und niemand verdeckt sie.
        for d in self.fallen.iter().filter(|d| d.stage == s.stage) {
            self.draw_painted(dst, c, &d.fg, d.x, d.glow); // Gefallene liegen hinter den Lebenden
        }
        if marks {
            self.group_rings(dst, c, s.stage, w);
        }
        for t in &w.troops {
            let k = Key {
                stage: s.stage,
                class: Class::Troop,
                id: t.id,
            };
            if let Some(fg) = self.figs.get(&k) {
                self.draw_hero_flag(dst, c, fg, t);
            }
            if self.draw_figure(dst, c, k, t.x)
                && marks
                && let Some(fg) = self.figs.get(&k)
            {
                dst.layer(SIGNS);
                self.troop_marks(dst, c, fg, t);
                self.job_mark(dst, c, fg, w, t);
                dst.layer(0);
            }
        }
        self.draw_parapets(dst, c, w);
        let at = f.monarch(c.player).map_or(c.camera.x, |m| m.x);
        let on_top = self.cat.as_ref().and_then(|cat| boss_on_top(cat, &w.enemies, at));
        for e in &w.enemies {
            let k = Key {
                stage: s.stage,
                class: Class::Enemy,
                id: e.id,
            };
            // B-1462: hinter dem Menü sieht man von den Zeichen nur die geraubte Krone
            let crown_only = !marks && f.scenery == crate::view::frame::Scenery::Menu;
            if self.draw_figure(dst, c, k, e.x)
                && (marks || crown_only && e.crown.is_some())
                && let Some(fg) = self.figs.get(&k)
            {
                dst.layer(SIGNS);
                if crown_only {
                    self.enemy_crown(dst, c, fg, e);
                } else {
                    self.enemy_marks(dst, c, fg, e, on_top);
                }
                dst.layer(0);
            }
        }
        self.draw_players(dst, f, c, s.stage, w);
    }

    /// drawPlayers zeichnet die Monarchen der Zelle: Punkt, Figur, Balken. Freie Monarchen (kein Platz in
    /// Frame.Seats) bleiben unsichtbar.
    fn draw_players(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell, stage: i64, w: &SimWorld) {
        let marks = !f.scenery.on();
        for p in &w.players {
            if !seated(&f.seats, p.index) {
                continue;
            }
            let k = Key {
                stage,
                class: Class::Player,
                id: p.id,
            };
            if marks && let Some(fg) = self.figs.get(&k) {
                self.player_marker(dst, c, fg, p);
                self.draw_rest(dst, c, fg, p.x, false);
            }
            let shown = self.draw_figure(dst, c, k, p.x);
            if shown && let Some(fg) = self.figs.get(&k) {
                self.draw_king_sword(dst, c, (fg, p.x), (w, p));
            }
            if shown
                && marks
                && let Some(fg) = self.figs.get(&k)
            {
                self.draw_banner(dst, c, (fg, p.x), p);
                self.draw_arm(dst, c, fg, p.x);
                self.draw_rest(dst, c, fg, p.x, true);
                dst.layer(SIGNS);
                self.player_marks(dst, c, fg, p, w);
                dst.layer(0);
            }
        }
    }

    /// drawFigure zeichnet die Figur k mit Fußpunkt bei Welt-x x. Rückgabe: `true`, wenn sie zeichenbar ist (für ihre
    /// Anzeigen, auch außerhalb der Zelle), sonst `false` (unbekannt oder ihr Blatt fehlt).
    pub fn draw_figure(&self, dst: &mut dyn Canvas, c: &Cell, k: Key, x: f64) -> bool {
        self.figs.get(&k).is_some_and(|fg| {
            let glow = Actors::ember(dst, fg);
            let drawn = self.draw_painted(dst, c, fg, x, glow);
            self.draw_shed(dst, c, fg, x);
            self.draw_bush(dst, c, k);
            drawn
        })
    }
}

#[cfg(test)]
#[path = "draw_tests.rs"]
mod draw_tests;
