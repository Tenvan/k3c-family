//! Port von `native/k3c-game/props/plan.go` (Teil 1: Typen, Puffer, `plan`). Zeichenliste einer Zelle: aus Welt,
//! abgeleitetem Zustand und Kamera entsteht eine Liste von Bildern und Formen in Welt-Maßen (Units, Höhe über dem
//! Boden), hinten nach vorn. Rein, ohne Zeichen-Stack; `paint` zeichnet sie.
//! Reihenfolge wie die Tiefen im Browser (worldRenderer.ts): Burg, feste Objekte und Natur (0), Hintergrundmauer (1),
//! Bauplätze (2), Plantage und Truhen (3), Münzen (6); Schilder, Balken und Texte danach (top).
//! `castle` steht in `plan_castle.rs`, `entities` und `nodes` in `plan_entities.rs`.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_sim::state::World;

use super::buildings::{BackWall, Look};
use super::decor_glow::Shine;
use super::listen::StageInfo;
use super::plan_board::Boards;
use super::simview::SimView;
use super::sites::Texts;
use crate::actors::catalog::UNIT_PX;
use crate::art::skins::{Skins, world_skins};
use crate::art::{Library, Painted, Sheet};
use crate::view::cell::Camera;

/// `px` rechnet Spiel-Pixel des Browsers in Units um (Papier-Rahmen sind in Spiel-Pixeln, 32 je Kachel).
pub fn px(v: f64) -> f64 {
    v / UNIT_PX
}

/// `Shape` ist die Art eines Eintrags der Zeichenliste (Reihenfolge wie die `iota`-Konstanten in Go).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Shape {
    /// Bild `look`, Fuß bei (x, y), Startframe `phase`, vertikal `sy`
    #[default]
    Sprite,
    /// Bild `look` gekachelt von x bis x2, Fuß auf y
    Tiles,
    /// Rechteck Mitte x, Unterkante y, Größe w × h
    Rect,
    /// Rechteck-Rahmen wie `Rect`, Linienbreite `size`
    Frame,
    /// Kreis um (x, y) mit Radius w
    Circle,
    /// Ring wie `Circle`, Linienbreite `size`
    Ring,
    /// Linie (x, y) → (x2, y2), Breite `size`
    Line,
    /// Dreieck (Spitze oben) Mitte x, Unterkante y, Größe w × h
    Tri,
    /// Text Mitte x, Unterkante y, Höhe `size`
    Text,
    /// Gemalt: Goldpunkt bei (x, y) mit Radius w, der im Takt `phase` aufleuchtet
    Gem,
    /// Gemalt: schmaler Balken in Goldfassung, Mitte x, Unterkante y, Breite w, gefüllter Anteil `size`
    Gauge,
}

/// `Item` ist ein Eintrag der Zeichenliste; Maße in Units, y = Höhe über dem Boden.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct Item {
    pub shape: Shape,
    pub look: Look,
    pub phase: i64,
    pub x: f64,
    pub y: f64,
    pub x2: f64,
    pub y2: f64,
    pub w: f64,
    pub h: f64,
    pub size: f64,
    /// vertikaler Maßstab des Bilds (0 = 1)
    pub sy: f64,
    /// Abdunklung 0 … 1 (Schaden)
    pub shade: f32,
    /// Deckkraft (0 = voll)
    pub alpha: f32,
    pub clr: [u8; 4],
    pub text: String,
}

/// `Sheets` liefert die Maße der geladenen Sheets (`art::Library`; `None` im Planer = keine Grafik, dann Platzhalter).
/// Abweichung von Go: Der Planer braucht nur Breite und Höhe, nicht das Sheet; so kann der Drawer die Bibliothek in
/// `Rc<RefCell<Library>>` halten (Schrift und Zeichnen brauchen sie veränderlich), ohne Verweise aus der `RefCell`.
pub trait Sheets {
    /// Breite und Höhe über dem Fuß in Units (`None`: Sheet nicht geladen).
    fn size_of(&self, asset: &str, anim: &str) -> Option<(f64, f64)>;
}

/// `sheet_size` rechnet Breite und Höhe über dem Fuß (Units) eines Sheets.
#[allow(clippy::cast_precision_loss)]
pub fn sheet_size(s: &Sheet) -> (f64, f64) {
    let k = s.units_per_px / UNIT_PX;
    (s.fw as f64 * k, s.fh as f64 * s.origin_y * k)
}

impl Sheets for Library {
    fn size_of(&self, asset: &str, anim: &str) -> Option<(f64, f64)> {
        Library::sheet(self, asset, anim).map(sheet_size)
    }
}

impl Sheets for RefCell<Library> {
    fn size_of(&self, asset: &str, anim: &str) -> Option<(f64, f64)> {
        self.borrow().sheet(asset, anim).map(sheet_size)
    }
}

pub const WHITE: [u8; 4] = [255, 255, 255, 255];
pub const GOLD: [u8; 4] = [255, 209, 102, 255];
pub const HP_GREEN: [u8; 4] = [82, 183, 136, 255];
pub const DARK: [u8; 4] = [52, 58, 64, 255];
pub const STONE_GRAY: [u8; 4] = [108, 117, 125, 255];
pub const POOR_RED: [u8; 4] = [255, 143, 163, 255];

/// `Planner` baut die Zeichenliste; die Puffer bleiben über die Bilder erhalten (`clear()` statt neu anlegen).
/// Go-Zeiger werden Indizes: `walls` verweist in `World::sites`, `viewer` in `World::players`.
pub struct Planner {
    pub lib: Option<Rc<dyn Sheets>>,
    pub body: Vec<Item>,
    pub top: Vec<Item>,
    pub walls: Vec<usize>,
    pub backs: Vec<BackWall>,
    pub roots: Vec<f64>,
    pub texts: Texts,
    /// Monarch der gezeichneten Zelle (Preis der Zahlstellen), `None` = keiner
    pub viewer: Option<usize>,
    /// Orte der Doppel-Truhen, die zuletzt gezeichnet wurden (höchstens 16): beim Aufheben ist die Truhe aus der Welt
    /// verschwunden, das Offen-Bild soll trotzdem das doppelte sein (RU62.4)
    pub double_seen: Vec<f64>,
    /// Welt-Skins der aktiven Welt (aufgelöst beim Laden und im Takt, B-994); `skin_on`: gelten für die geplante Welt
    pub skins: Skins,
    pub skin_on: bool,
    /// Gemalte Blätter, wenn das Level die gemalte Welt zeigt (Entscheidung 015): Sie geben die Maße, und die Bäume zeichnet
    /// die Welt selbst.
    pub art: Option<Rc<Painted>>,
    /// Schilder der gemalten Welt
    pub boards: Boards,
    /// Nummern der Münzen und Funde, deren Zauber noch fliegt (nur gemalt)
    pub late: Vec<i64>,
    /// Lichter der gemalten Kristall-Adern im Bild
    pub shine: Vec<Shine>,
}

impl Planner {
    pub fn new(lib: Option<Rc<dyn Sheets>>) -> Planner {
        Planner {
            lib,
            body: Vec::new(),
            top: Vec::new(),
            walls: Vec::new(),
            backs: Vec::new(),
            roots: Vec::new(),
            texts: Texts::default(),
            viewer: None,
            double_seen: Vec::new(),
            skins: Skins::default(),
            skin_on: false,
            art: None,
            boards: Boards::default(),
            late: Vec::new(),
            shine: Vec::new(),
        }
    }

    /// `skin` ist das Bild `l` mit dem Ersatz-Asset der Welt (ohne aktive Skins oder Ersatz: `l`).
    pub fn skin(&self, mut l: Look) -> Look {
        if self.skin_on
            && let Some(t) = self.skins.get(l.asset)
        {
            l.asset = t.asset;
        }
        l
    }

    /// `apply_skins` tauscht die Assets aller geplanten Bilder gegen die Ersatz-Assets der Welt (ein Durchgang, ohne
    /// Allokation): Ausgang, Portal, Natur, Bauplätze und alles Weitere an einer Stelle.
    fn apply_skins(&mut self) {
        if !self.skin_on {
            return;
        }
        for it in self.body.iter_mut().chain(self.top.iter_mut()) {
            if let Some(t) = self.skins.get(it.look.asset) {
                it.look.asset = t.asset;
            }
        }
    }

    /// `size` liefert Breite und Höhe über dem Fuß (Units) des Bilds `l`; `None` = Sheet nicht geladen.
    pub fn size(&self, l: Look) -> Option<(f64, f64)> {
        if !l.ok() {
            return None;
        }
        let l = self.skin(l);
        if let Some(c) = self.art.as_ref().and_then(|a| a.clip(l.asset, l.anim)) {
            return Some((f64::from(c.w / c.density), f64::from(c.foot.1 / c.density)));
        }
        self.lib.as_ref()?.size_of(l.asset, l.anim)
    }

    /// `sprite` legt ein Bild an; ohne geladenes Sheet `false`.
    pub fn sprite(&mut self, l: Look, x: f64, y: f64, phase: i64) -> bool {
        if self.size(l).is_none() {
            return false;
        }
        self.body.push(Item {
            shape: Shape::Sprite,
            look: l,
            x,
            y,
            phase,
            ..Default::default()
        });
        true
    }

    pub fn rect(buf: &mut Vec<Item>, x: f64, y: f64, w: f64, h: f64, clr: [u8; 4]) {
        buf.push(Item {
            shape: Shape::Rect,
            x,
            y,
            w,
            h,
            clr,
            ..Default::default()
        });
    }

    /// `bar` zeichnet einen Balken (Hintergrund schwarz, Anteil `frac` in `clr`), Unterkante y; gemalt schmal in Goldfassung und
    /// nur, solange etwas fehlt.
    pub fn bar(&mut self, x: f64, y: f64, w: f64, frac: f64, clr: [u8; 4]) {
        if self.gilded() {
            if frac < 1.0 {
                self.top.push(Item {
                    shape: Shape::Gauge,
                    x,
                    y,
                    w: 0.75 * w,
                    size: frac.max(0.0),
                    clr,
                    ..Default::default()
                });
            }
            return;
        }
        let h = px(8.0);
        Planner::rect(&mut self.top, x, y, w, h, [0, 0, 0, 153]);
        let f = frac.clamp(0.0, 1.0);
        Planner::rect(&mut self.top, x - w / 2.0 + w * f / 2.0, y, w * f, h, clr);
    }

    /// `label` legt einen Text an (Mitte x, Unterkante y; Größe 32 Spiel-Pixel wie fontRules › priceTag).
    pub fn label(&mut self, x: f64, y: f64, s: &str, clr: [u8; 4]) {
        self.label_sized(x, y, s, clr, 1.0);
    }

    /// `label_sized` wie `label` mit Höhe `size` in Units (HB1.1: Baustellen-Texte kleiner).
    pub fn label_sized(&mut self, x: f64, y: f64, s: &str, clr: [u8; 4], size: f64) {
        if !s.is_empty() {
            self.top.push(Item {
                shape: Shape::Text,
                x,
                y,
                size,
                text: s.to_string(),
                clr,
                ..Default::default()
            });
        }
    }

    /// `plan` baut die Zeichenliste der Welt `w` (`info` = Zustand aus `Listen`, darf fehlen) für Kamera `k`.
    pub fn plan(&mut self, w: Option<&World>, info: Option<&StageInfo>, k: &Camera, clock: f64, view: &dyn SimView) {
        self.body.clear();
        self.top.clear();
        let Some(w) = w else {
            return;
        };
        let biome = w.biome.id.as_str();
        self.skin_on = self.skins.active(world_skins(w));
        self.clear_boards(w, info);
        self.hide_loot(info, clock);
        self.decor(w, k, clock);
        // Mauern ganz hinten: Hintergrundmauer und Mauer-Bauplätze vor der Burg und allen Gebäuden
        self.back_walls(w, k);
        self.sites_pass(w, info, k, true);
        self.castle(w, info, k);
        self.entities(w, k, biome);
        self.nodes(w, k, biome);
        self.bottle(w, k, clock); // GS4.4: Flasche am Strand, nur wenn die Sim sie liegen hat
        if let Some(x) = info.and_then(|i| i.bottle_goal) {
            self.bottle_glow(x, k, clock); // GS4.7: Leuchten am markierten Ziel
        }
        self.sites_pass(w, info, k, false);
        self.cargo(w, k);
        self.mount_gate(w, k);
        self.merchant(w, k);
        self.hermit_hut(w, k);
        self.plantation(w, k);
        self.pickups(w, info, k, clock);
        self.coins(w, k);
        self.combat(w, info, k, view);
        self.hang_boards();
        self.apply_skins();
    }
}

/// `visible`: ragt ein Objekt bei x mit halber Breite `half` in die Zelle (`half` großzügig für Schilder darüber).
pub fn visible(k: &Camera, x: f64, half: f64) -> bool {
    k.scale == 0.0 || k.visible(x, half)
}
