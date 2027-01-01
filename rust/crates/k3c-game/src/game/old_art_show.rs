//! Zeichnet für `old_art_tests.rs` mit allen Fachmodulen des Spiels, Zeichner und Reihenfolge wie im Spiel; die gemalte
//! Grafik ist trocken (`art::dry`), Papier liegt keins.

use std::cell::RefCell;
use std::collections::BTreeSet;
use std::rc::Rc;

use k3c_platform::{Canvas as _, Frame as Screen};
use k3c_sim::state::World;

use super::super::levels_painted_tests::{files, guests, riders};
use super::super::*;
use super::stage::Take;
use crate::art::dry::Dry;
use crate::art::packs::shared;
use crate::art::painted_files::Files;
use crate::art::{Config, Library, Monarch, Painted, WorldViews, asked};
use crate::game::film::{Film, curtain};
use crate::game::loadscreen::LoadScreen;
use crate::game::testutil::FakeSim;
use crate::game::{Parts, assemble, layout, packages};
use crate::view::cell::{Rectangle, new_camera, rect, window_cell};
use crate::view::frame::{Event, Frame, RouteIsland, Stage};
use crate::view::input::Action;
use crate::view::layer::Layer;
use crate::view::screen::Ground;
use crate::view::settings::{LANGUAGE_ENGLISH, default_settings};
use crate::view::story::Campaign;
use crate::view::voyage::Voyage;

const WIN: (i64, i64) = (1920, 1080);

/// Das Spiel ohne Simulation und ohne Fenster.
pub struct Show {
    files: Files,
    pub planner: Planner,
    dry: Dry,
    lib: Rc<RefCell<Library>>,
    shelf: Rc<Library>,
    pub parts: Parts,
    screen: Screen,
    /// Uhr des Spiels in Sekunden
    clock: f64,
    epoch: u64,
}

/// Bibliothek mit Schrift, ohne geladene Bilder.
pub fn library() -> Library {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public");
    Library::new(Config {
        grafik_dir: root.join("grafik"),
        font_path: root.join("schrift/k3c-feder.ttf"),
        title_path: root.join("schrift/k3c-feder-titel.ttf"),
        strict_font: true,
    })
    .unwrap()
}

/// Fenster als Rechteck.
pub fn window() -> Rectangle {
    rect(0, 0, WIN.0, WIN.1)
}

impl Show {
    /// `None`, wenn die gemalte Grafik nicht gerendert ist.
    pub fn open() -> Option<Show> {
        let files = files()?;
        let dry = Dry::read(&files);
        let mut lib = library();
        lib.lay_dry(&dry, self::files()?, Box::new(Planner::of_repo()));
        let first = dry.painted(&files, &BTreeSet::new(), "", 0);
        lib.painted = Some(Rc::clone(&first));
        let mut world = library();
        world.shelf = Some(Rc::new(RefCell::new(first)));
        let (lib, shelf) = (Rc::new(RefCell::new(lib)), Rc::new(world));
        let libs = packages::Libs {
            world: Some(Rc::clone(&shelf)),
            shared: Some(Rc::clone(&lib)),
        };
        let mut parts = packages::packages(&libs, None);
        parts.retain(|p| p.name != "audio");
        for p in parts.iter_mut().filter(|p| p.name == "devtools") {
            (p.listener, p.finishers) = (None, Vec::new()); // die Chronik schriebe Berichte
        }
        Some(Show {
            files,
            planner: Planner::of_repo(),
            dry,
            lib,
            shelf,
            parts: assemble(parts).unwrap(),
            screen: Screen::new(),
            clock: 0.0,
            epoch: 0,
        })
    }

    /// Lädt genau das Paket der Stufe `w` in der Welt `id`, wie `loading_beside` es tut.
    pub fn wear(&mut self, id: &str, w: &World) {
        self.pack(&Need {
            level: w.biome.id.clone(),
            lair: w.lair_boss.as_ref().map_or(Lair::None, |b| Lair::Boss(b.id.clone())),
            skins: Rc::new(w.vals.as_ref().unwrap().skins.clone()),
            world: Some(id.into()),
        });
    }

    /// Lädt genau das Paket `need`.
    pub fn pack(&mut self, need: &Need) {
        let world = need.world.as_deref().unwrap_or_default();
        let depth = self
            .planner
            .data
            .biomes
            .iter()
            .find(|b| b.id == need.level)
            .unwrap()
            .depth;
        let mounts = self.planner.mounts_at(world, depth).iter();
        let mut ids = shared(&self.files);
        let couple = [Monarch::King, Monarch::Queen];
        let sheets = mounts.flat_map(|m| couple.iter().filter_map(|w| w.sheet(m)));
        let sheets: Vec<&str> = couple.iter().map(|w| w.horse()).chain(sheets).collect();
        ids.extend(riders(&sheets));
        ids.extend(guests(&self.files));
        ids.extend(self.files.matching(&self.planner.pieces(need).unwrap()));
        ids.extend(self.files.at_home(&need.level).map(String::from));
        ids.extend(self.files.of_level(world, &need.level));
        ids.extend(self.files.dressed_in(&need.level));
        self.files.drop_replaced(&mut ids, &need.skins);
        if let Some(r) = self.planner.river(need) {
            r.settle(&mut ids, &self.files, false);
        }
        ids = self.files.dress(&ids, need.world.as_deref(), &BTreeSet::new());
        self.epoch += 1;
        let art = self.dry.painted(&self.files, &ids, &need.level, self.epoch);
        self.planner.check(need, &art).unwrap();
        self.lay(art);
    }

    /// Der Frame zum Zustand `take` auf der Route `route`, zwei Spieler in derselben Stufe.
    pub fn frame(&mut self, take: &Take, route: &[RouteIsland]) -> Frame {
        self.clock += 20.0; // was vorher war, ist vorbei
        let w = &take.world;
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let tick = (self.clock * 30.0) as u64;
        let events = take.events.iter().map(|data| Event {
            stage: 0,
            tick,
            data: data.clone(),
        });
        let mut settings = default_settings();
        settings.guide_off = false;
        Frame {
            tick,
            clock: self.clock,
            timescale: 1,
            stages: vec![Stage {
                index: 0,
                depth: w.biome.depth,
                level: w.biome.id.clone(),
                world: Some(Rc::new(w.clone())),
            }],
            seats: super::stage::seats(w),
            events: events.collect(),
            settings,
            route: route.to_vec(),
            campaign: Campaign {
                run: 1,
                island: route.first().map(|r| r.id.clone()).unwrap_or_default(),
                ..Campaign::default()
            },
            recording: true,
            ..Frame::default()
        }
    }

    /// Nimmt das Paket der Stufe weg.
    pub fn strip(&mut self) {
        self.lay(self.dry.painted(&self.files, &BTreeSet::new(), "", 0));
    }

    fn lay(&mut self, art: Rc<Painted>) {
        *self.shelf.shelf.as_ref().unwrap().borrow_mut() = Rc::clone(&art);
        self.lib.borrow_mut().painted = Some(art);
    }

    /// Beide öffnen mit `open` die Seite `what` über dem Spiel, sehen sie und schließen sie mit `close` wieder.
    pub fn cover(&mut self, f: &Frame, (open, close): (Action, Action), what: &'static str) {
        self.listen(f);
        for (action, seen) in [(open, what), (close, "Anzeige")] {
            asked::at(&format!(
                "{} {}, {what}, {action:?}",
                f.route[0].world, f.stages[0].level
            ));
            let (input, mut sim) = (super::stage::both_press(f, action), FakeSim::new(2).0);
            for o in &mut self.parts.overlays {
                o.update(&input, f, &mut sim);
            }
            self.play(f.clone(), &[0.1, 1.0]);
            asked::only(seen);
        }
    }

    /// Spielt `f` über `spans` (Sekunden seit dem Ereignis) und zeichnet jedes Mal die ganze Stufe.
    pub fn play(&mut self, mut f: Frame, spans: &[f64]) {
        let start = f.clock;
        for (i, span) in spans.iter().enumerate() {
            f.clock = start + span;
            if i > 0 {
                f.events.clear();
            }
            self.listen(&f);
            self.look(&mut f);
        }
        self.clock = f.clock;
    }

    /// Wie im Spiel hören den Film und die Kulisse nur die Fachmodule der Welt.
    pub fn listen(&mut self, f: &Frame) {
        let film = f.scenery.on();
        for (l, scenic) in self.parts.listeners.iter_mut().zip(&self.parts.scenic.1) {
            if !film || *scenic {
                l.listen(f);
            }
        }
    }

    /// Eine Hälfte zeigt die linke, eine die rechte Seite der Stufe.
    #[allow(clippy::cast_precision_loss)]
    pub fn look(&mut self, f: &mut Frame) {
        let mut cells = Vec::new();
        layout::cells(&mut cells, window(), f);
        let wide = f.stages[0].world.as_ref().unwrap().width_units;
        for (i, c) in cells.iter_mut().enumerate() {
            let scale = c.rect.dx() as f64 / (wide / 2.0);
            c.camera = new_camera(c.rect, wide * (0.25 + 0.5 * i as f64), scale);
        }
        f.cells = cells;
        self.layers(f);
    }

    /// Zeichnet wie das Spiel: je Zelle die Ebenen der Welt, danach die des Fensters.
    pub fn layers(&mut self, f: &Frame) {
        let (c, film) = (&mut self.screen, f.scenery.on());
        c.begin();
        for cell in &f.cells {
            c.clip(Some(cell.rect.to_rect()));
            for (d, scenic) in self.parts.drawers.iter().zip(&self.parts.scenic.0) {
                if d.layer().per_cell() && (!film || *scenic) {
                    c.shade(matches!(d.layer(), Layer::BUILDINGS | Layer::ACTORS));
                    d.draw(c, f, cell);
                }
            }
        }
        c.clip(None);
        c.shade(false);
        for d in self
            .parts
            .drawers
            .iter()
            .filter(|d| d.layer() == Layer::OVERLAY && !film)
        {
            d.draw(c, f, &window_cell(window()));
        }
    }

    /// Ein Takt des Films wie im Spiel; `drawn` zeichnet ihn samt Balken, Zeile und Titel.
    pub fn film(&mut self, film: &Film, drawn: bool) -> Frame {
        self.clock += 1.0 / 30.0;
        let mut f = Frame {
            clock: self.clock,
            settings: default_settings(),
            recording: true,
            ..Frame::default()
        };
        film.fill(&mut f);
        f.route = vec![RouteIsland {
            world: film.world().world_id.clone(),
            ..RouteIsland::default()
        }];
        let mut cells = Vec::new();
        layout::cells(&mut cells, window(), &f);
        cells.iter_mut().for_each(|c| c.camera = film.camera(&f, c, 1.0));
        f.cells = cells;
        self.listen(&f);
        if drawn {
            self.layers(&f);
            curtain::draw(
                film,
                film.veil(),
                &mut self.screen,
                Some(&mut self.lib.borrow_mut()),
                LANGUAGE_ENGLISH,
            );
        }
        f
    }

    /// Pause mit allen Seiten und das Hauptmenü, beide auf gemaltem Grund.
    pub fn menus(&mut self, f: &Frame, place: &str) {
        const PAGES: [&str; 6] = ["saves", "options", "lobby", "keys", "licenses", "isle"];
        self.parts.menus.set_ground(Ground::World { rise: 1.0 });
        let mut screens = vec![
            ("Hauptmenü", self.parts.menus.main()),
            ("Pause", self.parts.menus.pause()),
        ];
        let pages = self.parts.menu_pages.as_mut().unwrap();
        for name in PAGES {
            let both = [false, true].into_iter();
            screens.extend(both.filter_map(|on| Some((name, pages.page(name, on, f.seats[0].device)?))));
        }
        for (name, s) in &screens {
            asked::at(&format!("{place}, Menü {name}"));
            self.screen.begin();
            s.draw(&mut self.screen, f, &window_cell(window()));
        }
    }

    /// Die Überfahrt von der ersten zur zweiten Insel.
    pub fn voyage(&mut self, f: &Frame) {
        let id = |i: usize| f.route[i].id.clone();
        let v = Voyage {
            from: id(0),
            to: id(1),
            done: vec![id(0)],
            open: vec![id(1)],
            elapsed: 1.0,
            duration: 3.0,
        };
        let sea = self.parts.voyage.as_ref().unwrap();
        self.screen.begin();
        assert!(
            sea.voyage_ready(f, &v) && sea.draw_voyage(&mut self.screen, f, &v),
            "keine Überfahrt in {}",
            f.route[0].world
        );
    }

    /// Das Ladebild der Ebene in der Welt `world`.
    pub fn loading(&mut self, level: &str, world: &str) {
        let mut s = LoadScreen::default();
        s.view = WorldViews::shared().loading(level, world);
        self.screen.begin();
        assert!(
            s.draw(&mut self.screen, &mut self.lib.borrow_mut(), 0.5),
            "{world} {level}"
        );
    }
}
