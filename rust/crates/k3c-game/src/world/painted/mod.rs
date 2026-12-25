//! Gemalte Welt (Entscheidung 015): setzt je Zelle eine Ebene aus den Zeilen ihrer Datei `data/painted/<ebene>.json` und den
//! Stücken unter `gemalt/` zusammen und gibt der Grafikkarte Licht und Farben der Stunde. Aufbau und Maße folgen den
//! Vorbildern, gerechnet wird in deren Punkten (`brush.rs`). Nur Darstellung, die Simulation bleibt unberührt.
//!
//! Jede Ebene hat ihren eigenen Zustand ([`Level`]): Ist ihre Datei oder ein Stück kaputt, bleibt nur sie beim Papierschnitt.

mod cover;
mod flood;
mod heaven;
mod lamps;
mod lava;
mod pieces;
mod places;
mod ready;
mod scatter;
mod scenery;
mod tide;
mod trees;
mod woods;

use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_data::painted::{LightKind, Painted as Table, Stage};
use k3c_data::painted_tables::table;
use k3c_platform::{Canvas, Flow, Scene, log};
use k3c_sim::state::World as SimWorld;

use super::forest::SLOTS;
use super::layers::stage_of;
use super::light::LightData;
use super::lightdraw::world_of;
use super::tint::{event_tint, weather_haze};
use super::{Part, World};
use crate::art::Painted;
use crate::art::boss_ground;
use crate::art::brush::{Brush, View};
use crate::art::effect_sheets::covers;
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use cover::Cover;
use flood::Flood;
use heaven::{Heaven, Seat, hour, hub_points};
use lamps::Nearest;
use pieces::Pieces;
use places::Places;
pub use ready::{painted_pieces, painted_ready, painted_river};
use scenery::Scenery;
use woods::Woods;

/// Was die gemalte Welt in einer Zelle zeigt.
struct Env<'a> {
    wd: &'a SimWorld,
    cell: &'a Cell,
    clock: f64,
    /// Abblenden nach einem Stufenwechsel (1 = schwarz).
    fade: f64,
    light: &'a LightData,
    /// Welt der Insel (leer = Standard).
    wid: &'a str,
    /// Hochwasser, solange es über das Bett des Flusses reicht.
    flood: Option<Flood<'a>>,
}

/// Orte einer Welt, an denen keine Deko steht. Sie wachsen nur: Verschwindet ein Baum oder Portal, soll dort nicht plötzlich
/// eine Säule stehen.
#[derive(Debug, Default)]
struct Keep {
    seed: String,
    seen: usize,
    /// Ob die Welt das gemalte Gebiet ihres Endbosses zeigt; dort steht keine Deko (NW8.4).
    ground: bool,
    /// Ob `places` das Gebiet schon enthält.
    with_ground: bool,
    places: Vec<f64>,
}

impl Keep {
    fn update(&mut self, wd: &SimWorld) {
        let seen = wd.sites.len() + wd.nodes.len() + wd.portals.len() + wd.level.entities.len();
        if self.seed == wd.seed && self.seen == seen && self.with_ground == self.ground && !self.places.is_empty() {
            return;
        }
        if self.seed != wd.seed || self.with_ground != self.ground {
            self.places.clear();
            self.seed.clone_from(&wd.seed);
        }
        self.seen = seen;
        let sites = wd.sites.iter().map(|s| s.x);
        let things = wd.nodes.iter().map(|n| n.x).chain(wd.portals.iter().copied());
        let ways = wd.level.entities.iter().map(|e| e.x).chain([wd.castle.x]);
        self.places.extend(sites.chain(things).chain(ways));
        self.with_ground = self.ground;
        if let Some((from, to)) = boss_ground::span(wd).filter(|_| self.ground) {
            // Dicht genug für jede Zeile mit `clear`
            let steps = (0..).map(|i| from + f64::from(i));
            self.places.extend(steps.take_while(|x| *x <= to));
        }
        self.places.sort_unstable_by(f64::total_cmp);
        self.places.dedup();
    }
}

/// Eine offene Ebene: Tabelle, Bilder und der Bestand je Spieler.
#[derive(Debug)]
struct LevelArt {
    table: Rc<Table>,
    pieces: Pieces,
    woods: [Woods; SLOTS],
    keep: Keep,
    places: Places,
    epoch: u64,
    /// Die Ebene hat die Blätter des Endboss-Gebiets; sie laden nur mit dem Bau.
    ground: bool,
}

impl LevelArt {
    fn open(level: &str, art: &Painted) -> Result<LevelArt, String> {
        let (table, pieces) = ready::flowing(level, table(level)?, art)?;
        Ok(LevelArt {
            pieces,
            table,
            woods: std::array::from_fn(|_| Woods::default()),
            keep: Keep::default(),
            places: Places::default(),
            epoch: epoch(art, level),
            ground: boss_ground::covers(Some(art), level),
        })
    }

    #[allow(clippy::cast_possible_truncation)]
    fn draw(&mut self, part: Part, dst: &mut dyn Canvas, e: &Env) {
        let v = View::new(e.cell);
        let seat = Seat {
            v,
            hub: hub_points(e.wd.hub_x),
            clock: e.clock,
        };
        let table = &*self.table;
        let mut sky = Heaven::at(table, hour(&e.wd.cycle, e.clock), &seat);
        let tint = event_tint(&k3c_data::look::current().tint, e.wd).map(|c| c as f32);
        // Ein Ereignis tönt den Himmel und alles darunter; unter Tage nur, was durch das Loch hereinkommt
        let open = table.light.kind == LightKind::Sky;
        if table.light.kind == LightKind::Hole {
            sky.stain(tint);
        }
        let slot = usize::try_from(e.cell.player).unwrap_or(0).min(SLOTS - 1);
        if part == Part::Far {
            self.keep.ground = self.ground;
            self.keep.update(e.wd);
            self.places.update(e.wd, &self.pieces.places, &self.keep.places);
            if table.trees {
                self.woods[slot].update(e.wd, e.clock, &v, sky.source.x);
            }
        }
        let mut scenery = Scenery {
            cover: Cover {
                woods: &self.woods[slot],
                shade: &table.shade,
                light: &table.light,
                seat,
            },
            sky: &sky,
            light: &table.light,
            seat,
            wd: e.wd,
            keep: &self.keep.places,
            places: &self.places,
            sites: &self.pieces.places,
            clock: e.clock as f32,
            ambient: [0, 1, 2].map(|i| sky.palette.above[i] * 0.9 + sky.palette.key[i] * 0.35 * sky.source.strength),
            storm: open && weather_haze(e.wd),
            shown: 1.0,
        };
        if part == Part::Far {
            let w = table.water_look;
            let flow = Flow {
                calm: w.calm,
                sparkle: w.sparkle,
                path: w.path,
                rings: w.rings,
                clear: w.clear,
            };
            let tint = if open { tint } else { [1.0; 3] };
            dst.scene(&scene(&scenery, e, tint, flow));
            lamps::draw(dst, &v, e.wd, e.light, e.clock, (sky.fire, sky.dark), e.wid);
        }
        let b = &mut Brush { dst, v };
        rows(&self.pieces, &mut scenery, e.flood.as_ref(), part, b);
    }
}

/// Zeichnet die Zeilen eines Teils.
fn rows(p: &Pieces, scenery: &mut Scenery, flood: Option<&Flood>, part: Part, b: &mut Brush) {
    match part {
        Part::Far => {
            lamp_rows(b, scenery, p);
            scenery.draw(b, &p.far);
        }
        Part::Mid => {
            scenery.draw(b, &p.mid);
            places::draw(b, scenery, &p.places, Stage::Mid);
        }
        Part::Near => {
            scenery.draw(b, &p.near);
            places::draw(b, scenery, &p.places, Stage::Near);
        }
        Part::Ground => {
            places::draw(b, scenery, &p.places, Stage::Path);
            scenery.draw(b, &p.path);
            lava::path(b, scenery, &p.lava);
            if let Some(f) = flood {
                f.behind(b, scenery);
            }
        }
        // Nach den Figuren: Grund des klaren Wassers, Ufer, Wasser mit Spiegelbild, Ufer darüber, dunkler Vordergrund
        Part::Front => {
            scenery.draw(b, &p.under);
            scenery.draw(b, &p.over);
            scenery.draw(b, &p.ground);
            lava::shore(b, scenery, &p.lava);
            b.dst.water(p.water.tex);
            scenery.shown = flood.map_or(1.0, Flood::bank);
            if scenery.shown > 0.0 {
                scenery.draw(b, &p.ground);
                lava::shore(b, scenery, &p.lava);
            }
            scenery.shown = 1.0;
            if let Some(f) = flood {
                f.surface(b, scenery);
            }
            scenery.draw(b, &p.front);
        }
        Part::River | Part::Light | Part::Torches => {}
    }
}

/// Meldet die Lichter aus den Zeilen der Ebene, die nächsten zur Bildmitte zuerst.
fn lamp_rows(b: &mut Brush, scenery: &Scenery, p: &Pieces) {
    let mut near = Nearest::default();
    p.lit().for_each(|d| scenery.lights(b, d, &mut near));
    places::lights(b, scenery, &p.places, &mut near);
    lava::lights(b, scenery, &p.lava, &mut near);
    near.list().for_each(|l| b.dst.lamp(l));
}

/// Die Szene einer Zelle für die Shader.
#[allow(clippy::cast_possible_truncation)]
fn scene(s: &Scenery, e: &Env, tint: [f32; 3], flow: Flow) -> Scene {
    let v = &s.seat.v;
    let fields = s.cover.fields(v);
    Scene {
        rect: v.rect,
        ground: v.ground,
        center: v.center,
        scale: v.s,
        time: e.clock as f32,
        world_x: v.cam,
        night: s.sky.dark,
        source: s.sky.source,
        tones: s.sky.tones(if s.storm { 1.7 } else { 1.0 }),
        fade: e.fade as f32,
        tint: (tint, 1.0),
        flow,
        surge: e.flood.as_ref().map(|f| f.surge(v)).unwrap_or_default(),
        forest: fields.dense,
        field_x: fields.x,
        glow: fields.light,
        veil: fields.veil,
        curtains: s.cover.woods.curtains,
    }
}

/// Nummer des geladenen Bestands einer Ebene: Ändert sie sich, gelten andere Texturen.
fn epoch(art: &Painted, level: &str) -> u64 {
    art.epoch(level)
}

/// Zustand einer Ebene; ein Fehler steht einmal im Log.
#[derive(Debug)]
enum Level {
    Open(Box<LevelArt>),
    /// Kaputt in diesem Bestand; ein neuer wird wieder geprüft.
    Broken(u64),
}

/// Zustand der gemalten Welt in [`World`]: jede Ebene öffnet beim ersten Bild.
#[derive(Debug, Default)]
pub struct Levels(BTreeMap<String, Level>);

impl Levels {
    /// Ob diese Ebene gemalt erscheint.
    pub fn shows(&self, level: &str) -> bool {
        matches!(self.0.get(level), Some(Level::Open(_)))
    }

    fn get(&mut self, level: &str, art: &Painted) -> Option<&mut LevelArt> {
        let now = epoch(art, level);
        let known = self.0.get(level).is_some_and(|l| match l {
            Level::Open(a) => a.epoch == now,
            Level::Broken(at) => *at == now,
        });
        if !known {
            let old = self.0.remove(level);
            let state = match LevelArt::open(level, art) {
                Ok(mut a) => {
                    if let Some(Level::Open(o)) = old {
                        // Die Orte hängen an der Breite der Stücke, sie werden neu gesucht
                        (a.woods, a.keep) = (o.woods, o.keep);
                    }
                    Level::Open(Box::new(a))
                }
                Err(e) => {
                    log::error(
                        "❌ Gemalte Ebene fehlt, Papierschnitt statt dessen",
                        &[("ebene", &level), ("err", &e)],
                    );
                    Level::Broken(now)
                }
            };
            self.0.insert(level.to_string(), state);
        }
        match self.0.get_mut(level) {
            Some(Level::Open(a)) => Some(a),
            _ => None,
        }
    }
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
        let Some(level) = self.painted.get(&st.level, &art) else {
            return false;
        };
        if part == Part::Torches {
            let b = &mut Brush { dst, v: View::new(c) };
            return lamps::torches(b, &art, wd, &self.light, (f.clock, world_of(f)));
        }
        // Fehlt ein Blatt, zeigt `draw_weather_front` seine Flächen
        let weather = covers(lib, &st.level, dst);
        let flood = Flood::of(&art, wd, f.clock).filter(|_| weather);
        let e = Env {
            wd,
            cell: c,
            clock: f.clock,
            fade: self.cams.fade(c.player, f.clock),
            light: &self.light,
            wid: world_of(f),
            flood,
        };
        level.draw(part, dst, &e);
        match part {
            Part::Far => self.draw_weather_sky(dst, f, c),
            // Über Ufer und Wasser, sonst verschwänden die Flutzonen
            Part::Front => {
                self.draw_painted_veil(dst, f, c, weather);
                self.draw_weather_front(dst, f, c);
            }
            _ => {}
        }
        true
    }
}

#[cfg(test)]
#[path = "ground_tests.rs"]
mod ground_tests;

#[cfg(test)]
#[path = "painted_world_tests.rs"]
mod painted_world_tests;

#[cfg(test)]
#[path = "seal_tests.rs"]
mod seal_tests;

#[cfg(test)]
#[path = "level_tests.rs"]
mod level_tests;

#[cfg(test)]
#[path = "lamp_budget_tests.rs"]
mod lamp_budget_tests;

#[cfg(test)]
#[path = "river_tests.rs"]
mod river_tests;
