//! Port von `native/k3c-game/hud/` (RU20): HUD je Spielerhälfte (Sprint NG6, B-799), wie der Browser (HudScene.ts, hud/,
//! hints/, kampfAnzeige.ts): Spielerkarte mit Leben und Gold, Uhr, Kampf, Vorrat, Hub und Bürger, Ort, Meldungen,
//! Boss-Leiste und Nacht-Events, Radar, Reise, Beitritts-Hinweis, Skill-Leiste, Aktions-Hinweise und die geführte erste
//! Nacht über der Welt, Berufe und Händler als Labels, dazu das Skill-Menü je Spieler.
//!
//! Aufbau: `state.rs` schreibt je Frame den Zustand fort (Listener), `layout.rs`, `values.rs`, `banner.rs`, `radar.rs`,
//! `hints.rs` und `glyphs.rs` rechnen rein und sind getestet, `draw*.rs` und `paint.rs` zeichnen (RU20.5 und später).
//! Draw ändert keinen Zustand außer gemessenen Texten und dem Layout-Cache.
//!
//! In einer gemalten Welt (Entscheidung 015) gilt der knappe Modus: `lean.rs` sagt, was wann zu sehen ist, `drawlean.rs`
//! zeichnet es ohne Kästen (Beutel `drawpurse.rs`; Tag, Medaillons und Balken `drawsign.rs`); was dabei wegfällt, liefert
//! `isle.rs` als Zeilen für die Pause.

use std::cell::{Ref, RefCell};
use std::rc::Rc;

use k3c_platform::Canvas;

use self::draw::LayoutCache;
use self::drawworld::LabelSpot;
use self::hints::GuideSeen;
use self::paint::Painter;
use self::state::SeatState;
use self::story::TaleState;
use self::voyage::VoyageView;
use crate::art::{Font, Library, SeaMap};
use crate::props::pending::LiveSimView;
use crate::props::simview::SimView;
use crate::view::MAX_PLAYERS;
use crate::view::cell::Cell;
use crate::view::frame::{Cue, Frame};
use crate::view::layer::{Drawer, Layer, Listener};
use crate::view::roles::AssetSource;
use crate::view::settings::DEFAULT_LANGUAGE;

pub mod banner;
pub mod coins;
pub mod data;
mod depth;
pub mod draw;
mod drawcell;
mod draweyes;
pub mod drawglyph;
pub mod drawlean;
pub mod drawmenu;
mod drawpurse;
pub mod drawsea;
pub mod drawsea_memo;
pub mod drawsea_paper;
pub mod drawsea_scene;
mod drawsign;
mod drawskillpick;
mod drawskills;
pub mod drawstock;
pub mod drawstory;
mod drawtip;
pub mod drawvoyage;
pub mod drawworld;
pub mod fade;
pub mod foes;
pub mod fonts;
pub mod glyphs;
pub mod hints;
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
pub mod pending;
mod plaque;
pub mod purse;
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
pub mod seekarte_look;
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
mod drawworld_tests;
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
mod keyicons_menu_tests;
#[cfg(test)]
mod keyicons_tests;
#[cfg(test)]
mod labels_tests;
#[cfg(test)]
mod layout_tests;
#[cfg(test)]
mod menubox_tests;
#[cfg(test)]
mod overlay_tests;
#[cfg(test)]
mod profile_tests;
#[cfg(test)]
mod purse_tests;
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
mod seekarte_look_tests;
#[cfg(test)]
mod seekarte_memo_tests;
#[cfg(test)]
mod seekarte_paper_tests;
#[cfg(test)]
mod seekarte_tests;
#[cfg(test)]
mod skillmenu_tests;
#[cfg(test)]
mod state_tests;
#[cfg(test)]
mod story_fit_tests;
#[cfg(test)]
mod story_tests;
#[cfg(test)]
mod testutil;
#[cfg(test)]
mod texts_tests;
#[cfg(test)]
mod trophy_tests;
#[cfg(test)]
mod values_tests;
#[cfg(test)]
mod voyage_tests;

/// Hud ist der Beitrag des Pakets: Zustand je Spieler (Listener) und, hinter `HudDrawer`, der Drawer (`Layer::HUD`)
/// und das Overlay (Skill-Menü, RU23).
pub struct Hud {
    lib: Option<Rc<RefCell<Library>>>,
    view: Box<dyn SimView>,
    pub seats: [SeatState; MAX_PLAYERS],
    /// gesehene Hinweise der ersten Nacht: `Settings::guide_seen` und `pending`
    seen: GuideSeen,
    /// Anleitung an (nicht `Settings::guide_off`)
    guide: bool,
    /// neu gesehen, noch nicht in `Settings::guide_seen` (Overlay.Update speichert sie)
    pending: GuideSeen,
    lang: String,
    cells: usize,
    join_s: String,
    cue_buf: Vec<Cue>,
    paint: Painter,
    lay: [LayoutCache; MAX_PLAYERS],
    /// Puffer der sichtbaren Welt-Labels in draw
    spots: Vec<LabelSpot>,
    /// Assets der Seekarte (None: Karte aus Formen)
    sea_map: Option<SeaMap>,
    /// Puffer der Insel-Sheets des Dioramas, je Bild wiederverwendet (`sea_art_of`)
    sea_isl: Vec<drawsea_paper::SeaIsle>,
    /// ladbare Trophäen-Assets (B-1262), weich: fehlt eins, gilt die Form
    trophies: Vec<String>,
    /// gemeldete Assets (None: nur die Icons)
    assets: Option<Vec<String>>,
    /// Tasten-Icons gemeldet (`use_key_icons`, B-911)
    key_icons: bool,
    /// Tasten-Icons für den Zeichendurchlauf, solange die Bibliothek geliehen ist (`refresh_icon_cache`)
    icon_cache: Vec<(&'static str, drawstock::Icon)>,
    /// gemalte Seekarte: je Bildhälfte Modell und Kamera (B-1382)
    chart: seachart_state::ChartState,
    /// Schiffsfahrt im Vollbild (voyage.go, B-977)
    voy: VoyageView,
    /// Geschichtszeilen an den Wendepunkten (story.go, B-974)
    tale: TaleState,
    /// gemalte Blätter des knappen Modus für die Zelle, die gerade gezeichnet wird
    lean_art: leanart::LeanArt,
    /// Plätze der Radar-Zeichen je Spieler
    radar: [radar_plan::RadarPlan; MAX_PLAYERS],
    /// Zeit des Bildes (`Frame::clock` im Zeichnen); `None`: Zeit des letzten Takts
    now: Option<f64>,
    /// Die Zeichenfläche kann gemalte Szenen; `HudDrawer::draw` fragt sie
    can_paint: bool,
    /// Ort des Königs im gezeichneten Bild (auch zwischen zwei Takten); `None` = der Ort aus `listen`
    king_at: Option<f64>,
}

impl Hud {
    /// Go: `New` (ohne den Drawer): lib (Grafik) darf `None` sein, dann zeichnet es nur Flächen ohne Text.
    pub fn new(lib: Option<Rc<RefCell<Library>>>, view: Box<dyn SimView>) -> Hud {
        let mut h = Hud {
            lib: lib.clone(),
            view,
            seats: Default::default(),
            seen: GuideSeen::default(),
            guide: false,
            pending: GuideSeen::default(),
            lang: DEFAULT_LANGUAGE.to_string(),
            cells: 0,
            join_s: String::new(),
            cue_buf: Vec::new(),
            paint: Painter::default(),
            lay: Default::default(),
            spots: Vec::new(),
            sea_map: None,
            sea_isl: Vec::new(),
            trophies: Vec::new(),
            assets: None,
            key_icons: false,
            icon_cache: Vec::new(),
            chart: Default::default(),
            voy: VoyageView::default(),
            tale: TaleState::default(),
            lean_art: leanart::LeanArt::default(),
            radar: Default::default(),
            now: None,
            can_paint: true,
            king_at: None,
        };
        if let Some(l) = lib {
            // ohne Grafik bleiben die Tasten gemalt und die Seekarte aus Formen
            let usable = |a: &str| l.borrow().usable(a);
            h.use_key_icons(&usable);
            // Gemalte Welten brauchen die Papierkarte nicht: Ihre Blätter werden nicht angefragt (B-1382)
            if l.borrow().painted.is_none() {
                h.use_sea_map(SeaMap::from_data(), &usable);
            }
            h.use_trophies(crate::art::trophy_assets(), &usable);
        }
        h
    }

    /// font liefert die Schrift (None ohne Grafik-Bibliothek).
    pub fn font(&self) -> Option<Ref<'_, Font>> {
        self.lib.as_ref().map(|l| Ref::map(l.borrow(), |l| &l.font))
    }

    /// Ob die Ebene gemalt erscheinen kann: Paket geladen und Zeichenfläche fähig, wie `Library::painted_for`. Sonst
    /// steht Papierschnitt im Bild, und dazu gehört die volle Anzeige.
    fn sheets_shown(&self, level: &str) -> bool {
        let lib = self.lib.as_ref().and_then(|l| l.try_borrow().ok());
        self.can_paint && lib.is_some_and(|l| l.painted_level(level).is_some())
    }

    fn loads(&self, level: &str) -> bool {
        let lib = self.lib.as_ref().and_then(|l| l.try_borrow().ok());
        self.can_paint && lib.is_some_and(|l| l.loads(level))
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
        h.can_paint = dst.can_paint();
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

impl AssetSource for HudDrawer {
    fn assets(&self, level: &str, w: &k3c_sim::state::World) -> Vec<String> {
        AssetSource::assets(&*self.hud.borrow(), level, w)
    }
}
