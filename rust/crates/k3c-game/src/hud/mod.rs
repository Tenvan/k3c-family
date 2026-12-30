//! Anzeige je Spielerhälfte (Port von `native/k3c-game/hud/`, RU20; seit NW14.6 nur gemalt): Beutel, Tag, Vorrat, Medaillons,
//! Balken, Hinweise, Geschichte und Radar, darüber die Skill-Seite und die Seekarte.
//!
//! Aufbau: `state.rs` schreibt je Frame den Zustand fort (Listener), `lean.rs` sagt, was wann zu sehen ist,
//! `leanplace.rs`, `layout.rs`, `radar_plan.rs`, `hints.rs` und `glyphs.rs` rechnen rein und sind getestet, `drawlean.rs`
//! zeichnet ohne Kästen (Beutel `drawpurse.rs`; Tag, Medaillons und Balken `drawsign.rs`). Was nicht dauernd im Bild steht,
//! liefert `isle.rs` als Zeilen für die Pause. Draw ändert keinen Zustand außer gemessenen Texten.

use std::cell::{Ref, RefCell};
use std::rc::Rc;

use k3c_platform::Canvas;

use self::hints::GuideSeen;
use self::paint::Painter;
use self::state::SeatState;
use self::story::TaleState;
use self::voyage::VoyageView;
use crate::art::{Font, Library};
use crate::view::MAX_PLAYERS;
use crate::view::board::{Boards, NoBoards};
use crate::view::cell::Cell;
use crate::view::frame::{Cue, Frame};
use crate::view::layer::{Drawer, Layer, Listener};
use crate::view::settings::DEFAULT_LANGUAGE;
use crate::view::simview::{LiveSimView, SimView};

pub mod banner;
mod boardart;
mod boardplace;
pub(crate) mod boardsheet;
mod boardstate;
mod boardsteed;
mod city;
pub mod coins;
pub mod data;
mod dayclock;
mod depth;
pub mod draw;
mod drawboard;
mod drawcell;
mod draweyes;
mod drawgatemap;
pub mod drawglyph;
pub mod drawlean;
mod drawpurse;
mod drawsign;
mod drawskillpick;
mod drawskills;
pub mod drawstory;
mod drawtip;
pub mod drawvoyage;
pub mod fade;
pub mod foes;
pub mod fonts;
pub mod gatemap;
pub mod glyphs;
pub mod hints;
mod hints_places;
pub mod icons;
pub mod isle;
pub mod kampf;
pub mod keyline;
pub mod layout;
pub mod lean;
mod leanart;
pub mod leanplace;
pub mod medal;
pub mod overlay;
pub mod paint;
mod plaque;
pub mod radar;
mod radar_draw;
mod radar_plan;
mod seachart_back;
pub mod seachart_berth;
pub mod seachart_camera;
mod seachart_deco;
mod seachart_draw;
mod seachart_footer;
mod seachart_isles;
pub mod seachart_layout;
pub mod seachart_model;
pub mod seachart_state;
pub mod seachart_view;
mod seachart_voyage;
pub mod seekarte;
pub mod seekarte_input;
#[cfg(test)]
mod seekarte_manual_tests;
#[cfg(test)]
mod seekarte_press_tests;
pub mod sitehints;
pub mod skillmenu;
pub mod skillpage;
pub mod skillplace;
pub mod skilltext;
mod softpaint;
pub mod state;
mod state_labels;
pub mod story;
pub mod texts;
mod texts_de;
mod texts_en;
pub mod tip;
pub mod values;
mod values_texts;
pub mod voyage;

#[cfg(test)]
mod announce_tests;
#[cfg(test)]
mod apart_tests;
#[cfg(test)]
mod banner_fit_tests;
#[cfg(test)]
mod banner_tests;
#[cfg(test)]
mod draw_tests;
#[cfg(test)]
mod foes_tests;
#[cfg(test)]
mod glyphs_tests;
#[cfg(test)]
mod hints_tests;
#[cfg(test)]
mod icons_tests;
#[cfg(test)]
mod island_tests;
#[cfg(test)]
mod kampf_tests;
#[cfg(test)]
mod keyicons_tests;
#[cfg(test)]
mod layout_tests;
#[cfg(test)]
mod overlay_tests;
#[cfg(test)]
mod profile_tests;
#[cfg(test)]
mod radar_tests;
#[cfg(test)]
mod seachart_camera_tests;
#[cfg(test)]
mod seachart_fix_tests;
#[cfg(test)]
mod seachart_layout_tests;
#[cfg(test)]
mod seachart_tests;
#[cfg(test)]
mod seekarte_hold_tests;
#[cfg(test)]
mod seekarte_memo_tests;
#[cfg(test)]
mod seekarte_tests;
#[cfg(test)]
mod skillmenu_tests;
#[cfg(test)]
mod state_tests;
#[cfg(test)]
mod story_fit_tests;
#[cfg(test)]
mod story_points_tests;
#[cfg(test)]
mod story_tests;
#[cfg(test)]
pub(crate) mod testutil;
#[cfg(test)]
mod texts_tests;
#[cfg(test)]
mod values_tests;
#[cfg(test)]
mod voyage_tests;

/// Hud ist der Beitrag des Pakets: Zustand je Spieler (Listener) und, hinter `HudDrawer`, der Drawer (`Layer::HUD`)
/// und das Overlay (Skill-Menü, RU23).
pub struct Hud {
    lib: Option<Rc<RefCell<Library>>>,
    view: Box<dyn SimView>,
    /// Schilder und Tafeln der Gebäude; `game` reicht sie herein (`HudDrawer::with_boards`)
    boards: Box<dyn Boards>,
    pub seats: [SeatState; MAX_PLAYERS],
    /// gesehene Hinweise der ersten Nacht: `Settings::guide_seen` und `pending`
    seen: GuideSeen,
    /// Anleitung an (nicht `Settings::guide_off`)
    guide: bool,
    /// neu gesehen, noch nicht in `Settings::guide_seen` (Overlay.Update speichert sie)
    pending: GuideSeen,
    lang: String,
    cells: usize,
    cue_buf: Vec<Cue>,
    paint: Painter,
    /// gemalte Seekarte: je Bildhälfte Modell und Kamera (B-1382)
    chart: seachart_state::ChartState,
    /// Schiffsfahrt im Vollbild (voyage.go, B-977)
    voy: VoyageView,
    /// Geschichtszeilen an den Wendepunkten (story.go, B-974)
    tale: TaleState,
    /// gemalte Blätter der Anzeige für die Zelle, die gerade gezeichnet wird
    lean_art: leanart::LeanArt,
    /// Plätze der Radar-Zeichen je Spieler
    radar: [radar_plan::RadarPlan; MAX_PLAYERS],
    /// Zeit des Bildes (`Frame::clock` im Zeichnen); `None`: Zeit des letzten Takts
    now: Option<f64>,
    /// Ort des Königs im gezeichneten Bild (auch zwischen zwei Takten); `None` = der Ort aus `listen`
    king_at: Option<f64>,
}

impl Hud {
    /// Go: `New` (ohne den Drawer): lib (Grafik) darf `None` sein, dann zeichnet es nur Flächen ohne Text.
    pub fn new(lib: Option<Rc<RefCell<Library>>>, view: Box<dyn SimView>) -> Hud {
        Hud {
            lib,
            view,
            boards: Box::new(NoBoards),
            seats: Default::default(),
            seen: GuideSeen::default(),
            guide: false,
            pending: GuideSeen::default(),
            lang: DEFAULT_LANGUAGE.to_string(),
            cells: 0,
            cue_buf: Vec::new(),
            paint: Painter::default(),
            chart: Default::default(),
            voy: VoyageView::default(),
            tale: TaleState::default(),
            lean_art: leanart::LeanArt::default(),
            radar: Default::default(),
            now: None,
            king_at: None,
        }
    }

    /// font liefert die Schrift (None ohne Grafik-Bibliothek).
    pub fn font(&self) -> Option<Ref<'_, Font>> {
        self.lib.as_ref().map(|l| Ref::map(l.borrow(), |l| &l.font))
    }

    /// Ob die gemalte Ebene `level` noch lädt.
    fn loads(&self, level: &str) -> bool {
        let lib = self.lib.as_ref().and_then(|l| l.try_borrow().ok());
        lib.is_some_and(|l| l.loads(level))
    }

    /// seat liefert den Zustand des Spielers p (None, wenn er keinen hat).
    pub fn seat(&self, p: i64) -> Option<&SeatState> {
        let st = self.seats.get(usize::try_from(p).ok()?)?;
        st.active.then_some(st)
    }
}

/// HudDrawer ist der Drawer des HUD (`Layer::HUD`): `Hud` liegt hinter `RefCell`, weil `Drawer::draw` nur `&self` hat.
pub struct HudDrawer {
    hud: RefCell<Hud>,
}

/// new liefert den Drawer des HUD; lib (Grafik) darf `None` sein, dann zeichnet es nur Flächen ohne Text.
pub fn new(lib: Option<Rc<RefCell<Library>>>, view: Box<dyn SimView>) -> HudDrawer {
    HudDrawer {
        hud: RefCell::new(Hud::new(lib, view)),
    }
}

/// new_pending: wie `new`, mit der Sicht auf Sim-Werte, die RU15 und RU18 liefern.
pub fn new_pending(lib: Option<Rc<RefCell<Library>>>) -> HudDrawer {
    new(lib, Box::new(LiveSimView))
}

impl HudDrawer {
    /// Dieselbe Anzeige mit den Tafeln aus `boards` (B-1432).
    pub fn with_boards(mut self, boards: Box<dyn Boards>) -> HudDrawer {
        self.hud.get_mut().boards = boards;
        self
    }

    /// hud gibt den Zustand zum Lesen frei (Tests, Overlay).
    pub fn hud(&self) -> &RefCell<Hud> {
        &self.hud
    }
}

impl Drawer for HudDrawer {
    fn layer(&self) -> Layer {
        Layer::HUD
    }

    /// Zeichnet die Anzeigen des Spielers der Zelle c (`Hud::draw_cell`, draw.rs).
    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        let mut h = self.hud.borrow_mut();
        h.now = Some(f.clock);
        h.chart.paused = f.paused;
        h.king_at = f.monarch(c.player).map(|m| m.x);
        h.draw_cell(dst, c);
    }
}
impl Listener for HudDrawer {
    fn listen(&mut self, f: &Frame) {
        self.hud.get_mut().listen(f);
    }
}
