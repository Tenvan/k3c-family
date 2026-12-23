//! Gemalte Welt (Entscheidung 015): setzt je Zelle Himmel, Berge, Wald, Ufer, Wasser und Vordergrund aus den Stücken unter
//! `gemalt/landschaft` zusammen und gibt der Grafikkarte Licht und Farben der Tageszeit. Aufbau und Maße folgen den
//! Vorbildern Abend und Nacht, gerechnet wird in deren Punkten (`brush.rs`). Nur Darstellung, die Simulation bleibt unberührt.

mod ground;
mod heaven;
mod lamps;
mod pieces;
mod vista;
mod woods;

use k3c_data::Source as DataSource;
use k3c_data::painted::{FILE, Painted as Tables, load as load_tables};
use k3c_platform::{Canvas, Scene, log};
use k3c_sim::state::World as SimWorld;

use super::forest::SLOTS;
use super::layers::stage_of;
use super::light::LightData;
use super::lightdraw::world_of;
use super::tint::{event_tint, weather_haze};
use super::{Part, World};
use crate::art::Painted;
use crate::art::brush::{Brush, View};
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use ground::Scenery;
use heaven::{Heaven, hour};
use pieces::Pieces;
use vista::Moment;
use woods::Woods;

/// Was die gemalte Welt in einer Zelle zeigt.
struct Env<'a> {
    wd: &'a SimWorld,
    cell: &'a Cell,
    clock: f64,
    /// Abblenden nach einem Stufenwechsel (1 = schwarz).
    fade: f64,
    light: &'a LightData,
}

/// Stücke, Farbtafeln und der Wald je Zelle.
#[derive(Debug)]
pub struct PaintedWorld {
    pieces: Pieces,
    tables: Tables,
    woods: [Woods; SLOTS],
}

impl PaintedWorld {
    fn open(art: &Painted) -> Result<PaintedWorld, String> {
        let raw = DataSource::from_env().read(FILE).map_err(|e| e.to_string())?;
        Ok(PaintedWorld {
            pieces: Pieces::find(art)?,
            tables: load_tables(&raw).map_err(|e| e.to_string())?,
            woods: std::array::from_fn(|_| Woods::default()),
        })
    }

    fn slot(c: &Cell) -> usize {
        usize::try_from(c.player).unwrap_or(0).min(SLOTS - 1)
    }

    #[allow(clippy::cast_possible_truncation)]
    fn draw(&mut self, part: Part, dst: &mut dyn Canvas, e: &Env) {
        let v = View::new(e.cell);
        let sky = Heaven::at(&self.tables, hour(&e.wd.cycle, e.clock));
        let slot = Self::slot(e.cell);
        if part == Part::Far {
            self.woods[slot].update(e.wd, e.clock, &v, sky.source.x);
            dst.scene(&self.scene(&v, &sky, slot, e));
            lamps::draw(dst, &v, e.wd, e.light, e.clock, (sky.palette.k.fire, sky.night));
        }
        let scenery = Scenery {
            p: &self.pieces,
            woods: &self.woods[slot],
            wd: e.wd,
            clock: e.clock as f32,
            ambient: [0, 1, 2].map(|i| sky.palette.above[i] * 0.9 + sky.palette.key[i] * 0.35 * sky.source.strength),
        };
        let b = &mut Brush { dst, v };
        match part {
            Part::Far => {
                let m = Moment {
                    sky: &sky,
                    clock: e.clock as f32,
                    hub: e.wd.hub_x,
                    storm: weather_haze(e.wd),
                };
                vista::draw(b, &self.pieces, &m);
            }
            Part::Mid => scenery.depths(b),
            Part::Near => scenery.edge(b),
            Part::Ground => scenery.front(b),
            Part::Front => scenery.shore(b),
            Part::River | Part::Light | Part::Torches => {}
        }
    }

    #[allow(clippy::cast_possible_truncation)]
    fn scene(&self, v: &View, sky: &Heaven, slot: usize, e: &Env) -> Scene {
        let w = &self.woods[slot];
        let tint = event_tint(&k3c_data::look::current().tint, e.wd).map(|c| c as f32);
        Scene {
            rect: v.rect,
            ground: v.ground,
            center: v.center,
            scale: v.s,
            time: e.clock as f32,
            world_x: v.cam,
            night: sky.night,
            source: sky.source,
            tones: sky.tones(if weather_haze(e.wd) { 1.7 } else { 1.0 }),
            fade: e.fade as f32,
            tint: (tint, 1.0),
            forest: w.field,
            field_x: w.field_x,
            glow: w.glow,
            curtains: w.curtains,
        }
    }
}

/// Prüft, ob alle Stücke und Farbtafeln der gemalten Welt da sind; der Fehler nennt das erste fehlende.
pub fn painted_ready(art: &Painted) -> Result<(), String> {
    PaintedWorld::open(art).map(|_| ())
}

/// Zustand der gemalten Welt in [`World`]: beim ersten Bild geöffnet, ein Fehler steht einmal im Log.
#[derive(Debug, Default)]
pub enum Canvasser {
    #[default]
    Closed,
    Open(Box<PaintedWorld>),
    Broken,
}

impl World {
    /// Zeichnet den Teil als gemalte Welt; `false` = diese Zelle bleibt beim Papierschnitt.
    pub(super) fn draw_painted(&mut self, part: Part, dst: &mut dyn Canvas, f: &Frame, c: &Cell) -> bool {
        let Some(st) = stage_of(f, c) else {
            return false;
        };
        let (Some(wd), Some(lib)) = (st.world.as_deref(), self.lib.as_deref()) else {
            return false;
        };
        let Some(art) = lib.painted_for(&st.level, dst) else {
            return false;
        };
        if matches!(self.painted, Canvasser::Closed) {
            self.painted = match PaintedWorld::open(art) {
                Ok(p) => Canvasser::Open(Box::new(p)),
                Err(e) => {
                    log::error("❌ Gemalte Welt fehlt, Papierschnitt statt dessen", &[("err", &e)]);
                    Canvasser::Broken
                }
            };
        }
        let Canvasser::Open(p) = &mut self.painted else {
            return false;
        };
        if part == Part::Torches {
            let b = &mut Brush { dst, v: View::new(c) };
            return lamps::torches(b, art, wd, &self.light, (f.clock, world_of(f)));
        }
        let e = Env {
            wd,
            cell: c,
            clock: f.clock,
            fade: self.cams.fade(c.player, f.clock),
            light: &self.light,
        };
        p.draw(part, dst, &e);
        match part {
            Part::Far => self.draw_weather_sky(dst, f, c),
            // Über Ufer und Wasser, sonst verschwänden die Flutzonen
            Part::Front => {
                self.draw_event_veil(dst, f, c);
                self.draw_weather_front(dst, f, c);
            }
            _ => {}
        }
        true
    }
}

#[cfg(test)]
#[path = "painted_world_tests.rs"]
mod painted_world_tests;
