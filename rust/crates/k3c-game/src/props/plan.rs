//! Port von `native/k3c-game/props/plan.go` (Teil 1: Typen, Puffer, `plan`). Zeichenliste einer Zelle: aus Welt,
//! abgeleitetem Zustand und Kamera entsteht eine Liste von Bildern und Formen in Welt-Maßen (Units, Höhe über dem
//! Boden), hinten nach vorn. Rein, ohne Zeichen-Stack; `paint` zeichnet sie.
//! Ein fehlendes gemaltes Blatt lässt seine Stelle leer und fällt in den Tests auf (`Planner::piece`).
//! Reihenfolge wie die Tiefen im Browser (worldRenderer.ts): Burg, feste Objekte und Natur (0), Hintergrundmauer (1),
//! Bauplätze (2), Plantage und Truhen (3), Münzen (6); Schilder, Balken und Texte danach (top).
//! `castle` steht in `plan_castle.rs`, `entities` und `nodes` in `plan_entities.rs`.

use std::rc::Rc;

use k3c_sim::state::World;

use super::buildings::{BackWall, Look};
use super::decor_glow::Shine;
use super::listen::StageInfo;
use super::plan_board::Boards;
use super::sites::Texts;
use super::words::Lang;
use crate::art::Painted;
use crate::art::UNIT_PX;
use crate::art::skins::{Skins, world_skins};
use crate::view::cell::Camera;
use crate::view::simview::SimView;

/// `px` rechnet Spiel-Pixel des Browsers in Units um (32 je Kachel).
pub fn px(v: f64) -> f64 {
    v / UNIT_PX
}

/// `Shape` ist die Art eines Eintrags der Zeichenliste.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Shape {
    /// Bild `look`, Fuß bei (x, y), Startframe `phase`, vertikal `sy`
    #[default]
    Sprite,
    /// Bild `look` gekachelt von x bis x2, Fuß auf y
    Tiles,
    /// Rechteck Mitte x, Unterkante y, Größe w × h
    Rect,
    /// Text Mitte x, Unterkante y, Höhe `size`
    Text,
    /// Bild `look` als reines Licht, wird addiert
    Glow,
    /// Goldpunkt bei (x, y) mit Radius w, der im Takt `phase` aufleuchtet
    Gem,
    /// Schmaler Balken in Goldfassung, Mitte x, Unterkante y, Breite w, gefüllter Anteil `size`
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

/// Maße und Merkpunkte der gemalten Blätter ([`Painted`]); Tests nehmen feste Größen (`StubSheets`).
pub trait Sheets {
    /// Breite und Höhe über dem Fuß in Units (`None`: Blatt nicht geladen).
    fn size_of(&self, asset: &str, anim: &str) -> Option<(f64, f64)>;

    /// Merkpunkt `name` in Units ab dem Fußpunkt, y nach unten.
    fn point_of(&self, _asset: &str, _anim: &str, _name: &str) -> Option<[f64; 2]> {
        None
    }
}

impl Sheets for Painted {
    fn size_of(&self, asset: &str, anim: &str) -> Option<(f64, f64)> {
        let c = self.clip(asset, anim)?;
        Some((f64::from(c.w / c.density), f64::from(c.foot.1 / c.density)))
    }

    fn point_of(&self, asset: &str, anim: &str, name: &str) -> Option<[f64; 2]> {
        self.point(asset, anim, name, 0)
    }
}

pub const WHITE: [u8; 4] = [255, 255, 255, 255];
pub const GOLD: [u8; 4] = [255, 209, 102, 255];
pub const HP_GREEN: [u8; 4] = [82, 183, 136, 255];
pub const STONE_GRAY: [u8; 4] = [108, 117, 125, 255];
pub const POOR_RED: [u8; 4] = [255, 143, 163, 255];

/// `Planner` baut die Zeichenliste; die Puffer bleiben über die Bilder erhalten (`clear()` statt neu anlegen).
/// Go-Zeiger werden Indizes: `walls` verweist in `World::sites`, `viewer` in `World::players`.
pub struct Planner {
    /// Gemalte Blätter der Ebene: Sie geben die Maße.
    pub art: Option<Rc<dyn Sheets>>,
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
    /// Das gemalte Gebiet des Endbosses steht (`boss_ground`): Es ersetzt den Bau.
    pub ground: bool,
    /// Preise, Wartetexte und Namen
    pub boards: Boards,
    /// Nummern der Münzen und Funde, deren Zauber noch fliegt
    pub late: Vec<i64>,
    /// Lichter der Adern im Bild
    pub shine: Vec<Shine>,
    /// Sprache der Schilder
    pub lang: Lang,
    /// Ort des Schilds, dessen Tafel für diesen König offen ist (`signs.rs`)
    pub reading: Option<i64>,
    /// Film oder Kulisse: Info-, Gatter- und Abbau-Schilder und Zahlstellen bleiben weg
    pub bare: bool,
}

impl Planner {
    pub fn new(art: Option<Rc<dyn Sheets>>) -> Planner {
        Planner {
            art,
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
            ground: false,
            boards: Boards::default(),
            late: Vec::new(),
            shine: Vec::new(),
            lang: Lang::De,
            reading: None,
            bare: false,
        }
    }

    /// Setzt die Sprache der Schilder.
    pub fn speak(&mut self, lang: Lang) {
        if self.lang != lang {
            self.lang = lang;
            self.texts.clear();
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

    /// `size` liefert Breite und Höhe über dem Fuß (Units) des Bilds `l`; `None` = Blatt nicht geladen.
    pub fn size(&self, l: Look) -> Option<(f64, f64)> {
        if !l.ok() {
            return None;
        }
        let l = self.skin(l);
        self.art.as_ref()?.size_of(l.asset, l.anim)
    }

    /// `piece` legt ein Bild an, das jede Ebene gemalt haben muss.
    pub fn piece(&mut self, l: Look, x: f64, y: f64, phase: i64) {
        if l.ok() && !self.sprite(l, x, y, phase) {
            self.lack(l);
        }
    }

    /// Meldet den Tests das fehlende Blatt `l`; im Spiel prüft der Start, dass alle da sind (`art::complete`).
    pub(super) fn lack(&self, l: Look) {
        let _l = self.skin(l);
        #[cfg(test)]
        crate::art::asked::lack(_l.asset, _l.anim);
    }

    /// `sprite` legt ein Bild an; ohne geladenes Blatt `false`.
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

    /// `bar` zeichnet einen schmalen Balken in Goldfassung, Unterkante y, solange vom Anteil `frac` etwas fehlt; `clr` nennt die
    /// Füllung.
    pub fn bar(&mut self, x: f64, y: f64, w: f64, frac: f64, clr: [u8; 4]) {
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
    }

    /// `label` legt einen Text an (Mitte x, Unterkante y, Höhe 1 Unit).
    pub fn label(&mut self, x: f64, y: f64, s: &str, clr: [u8; 4]) {
        self.label_sized(x, y, s, clr, 1.0);
    }

    /// `label_sized` wie `label` mit Höhe `size` in Units.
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
        self.crystal_glow(w, k, clock);
        // Mauern ganz hinten: Hintergrundmauer und Mauer-Bauplätze vor der Burg und allen Gebäuden
        self.back_walls(w, k);
        self.sites_pass(w, info, k, true);
        self.castle(w, info, k);
        self.entities(w, k, biome);
        self.nodes(w, k, biome);
        self.ruined_houses(w, k);
        self.sites_pass(w, info, k, false);
        self.cargo(w, k);
        self.mount_gate(w, k);
        self.merchant(w, k);
        self.hermit_hut(w, k);
        self.plantation(w, k);
        self.pickups(w, info, k, clock);
        self.gear(w, k);
        self.heaped_coins(w, k);
        if !self.bare {
            self.signs(w, info, k);
        }
        self.combat(w, info, k, view);
        self.quote(w);
        self.dim(k);
        self.hang_boards();
        self.apply_skins();
    }
}

/// `visible`: ragt ein Objekt bei x mit halber Breite `half` in die Zelle (`half` großzügig für Schilder darüber).
pub fn visible(k: &Camera, x: f64, half: f64) -> bool {
    k.scale == 0.0 || k.visible(x, half)
}
