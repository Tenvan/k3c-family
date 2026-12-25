//! Skill-Seite: dunkler Verlauf über der Welt, vier Klassen nebeneinander, ihre Fertigkeiten als Medaillons (gelernt im
//! Goldkranz, lernbar in Silber mit sanftem Schein, gesperrt dunkel), unten die Auswahl mit Satz, Werten und Taste.
//! Bedienung und Reihenfolge kommen aus `skillmenu.rs`, die Lage aus `skillplace.rs`, die Texte aus `skillpage.rs`. Fehlt ein
//! Blatt, bleibt nur seine Stelle leer. Die Zeilen der Auswahl und den Fuß zeichnet `drawskillpick.rs`.

use std::f64::consts::TAU;

use k3c_platform::{Canvas, Rect as PRect};

use super::Hud;
use super::data::skill_lines;
use super::draw::rect_of;
use super::drawlean::Pen;
use super::fonts::rgb;
use super::leanart::{Lay, lay};
use super::paint::{TextSlot, Z_BOX, Z_CONTENT};
use super::skillmenu::{MenuEntry, RESPEC_ID};
use super::skillpage::{Bloom, bloom_of};
use super::skillplace::{FULL, HALF, Look, Plan, place};
use super::state::SeatState;
use crate::art::gilt::{self, BALM, EMBER, GILT, SILVER, STEEL, Tones};
use crate::art::{Clip, Font};
use crate::view::cell::Cell;

/// Halbmesser des Medaillons samt Kranz und des Emails im Blatt.
pub(super) const MEDAL_UNITS: f64 = 32.0;
const ENAMEL: f64 = 25.2;
/// Anteil eines Medaillons am Abstand zum nächsten.
const SHARE: f64 = 0.86;
/// Grund der Seite und seine Deckkraft in der Mitte und am Rand.
const DUSK: [f32; 3] = [0.027, 0.059, 0.078];
const DENSE: f64 = 0.84;
const EDGE: f64 = 0.5;
/// Höhe eines Streifens im Verlauf (px bei 1080p).
const STRIP: f64 = 5.0;

/// Gemessene Texte der Seite (`TextSlot::page`): erst die Überschriften je Linie, ab `HEADS` die Zeilen der Auswahl
/// (`drawskillpick.rs`).
pub(super) const HEADS: usize = 6;

/// Die Blätter der Seite, je Eintrag des Menüs ein Zeichen (`None`: nicht gemalt).
#[derive(Default)]
pub(super) struct SkillArt {
    medals: Vec<Option<Clip>>,
    gold: Option<Clip>,
    silver: Option<Clip>,
    dark: Option<Clip>,
    pick: Option<Clip>,
}

impl SkillArt {
    fn rim(&self, b: Bloom) -> Option<&Clip> {
        match b {
            Bloom::Learned => self.gold.as_ref(),
            Bloom::Ready => self.silver.as_ref(),
            Bloom::Closed => self.dark.as_ref(),
        }
    }
}

/// Metall und Schein einer Linie: Tank Stahlblau, Zauberer Glut, Heiler Weißgold mit Grün, Dieb Mondsilber.
pub(super) fn look_of(line: &str) -> (Tones, u32) {
    match line {
        "tank" => (STEEL, 0x5f9ad8),
        "mage" => (EMBER, 0xff6a30),
        "healer" => (BALM, 0xb8e08a),
        "thief" => (SILVER, 0xa8c4e0),
        _ => (GILT, 0xffc860),
    }
}

/// Legt einen Kranz um das Medaillon; fehlt sein Blatt, bleibt das Medaillon ohne Kranz.
fn lay_rim(dst: &mut dyn Canvas, rim: Option<&Clip>, at: Lay) {
    if let Some(c) = rim {
        lay(dst, c, 0, at);
    } else {
        #[cfg(test)]
        crate::art::asked::lack("anzeige/medaillon", "Kranz");
    }
}

/// Dunkler Verlauf über der ganzen Zelle, zur Mitte dichter: Die Welt bleibt dahinter zu sehen.
fn dusk(dst: &mut dyn Canvas, c: &Cell, k: f64, a: f64) {
    let (x, y, w, h) = (
        c.rect.min.x as f32,
        c.rect.min.y as f64,
        c.rect.dx() as f32,
        c.rect.dy() as f64,
    );
    let n = (h / (STRIP * k).max(1.0)).ceil().max(1.0);
    dst.layer(Z_BOX);
    for i in 0..n as usize {
        // Ganze Pixel: Zwischen zwei Streifen darf keine Naht stehen
        let at = |i: usize| (y + h * i as f64 / n).round() as f32;
        let t = (i as f64 + 0.5) / n;
        let u = (4.0 * t.min(1.0 - t)).min(1.0);
        let dark = EDGE + (DENSE - EDGE) * u * u * (3.0 - 2.0 * u);
        let clr = [DUSK[0], DUSK[1], DUSK[2], (dark * a) as f32];
        dst.rect(PRect::new(x, at(i), w, at(i + 1) - at(i)), clr);
    }
}

impl Hud {
    /// Sucht die Blätter zu den Einträgen; vor dem Ausleihen der Bibliothek für die Schrift.
    pub(super) fn find_skill_art(&self, entries: &[MenuEntry]) -> SkillArt {
        let lib = self.lib.as_ref().and_then(|l| l.try_borrow().ok());
        let Some(p) = lib.as_ref().and_then(|l| l.painted.as_ref()) else {
            return SkillArt::default();
        };
        let get = |anim: &str| p.clip("anzeige/medaillon", anim).copied();
        SkillArt {
            medals: entries.iter().map(|e| get(&e.id)).collect(),
            gold: get("kranz"),
            silver: get("kranz-silber"),
            dark: get("kranz-dunkel"),
            pick: get("wahl"),
        }
    }

    /// Zeichnet die Skill-Seite über die Zelle; in der Pause schweigt sie wie die übrige Anzeige.
    pub(super) fn draw_skills(
        &mut self,
        dst: &mut dyn Canvas,
        st: &mut SeatState,
        c: &Cell,
        k: f64,
        (f, title): (Option<&mut Font>, Option<&mut Font>),
        art: &SkillArt,
    ) {
        if st.lean.quiet {
            return;
        }
        #[cfg(test)]
        crate::art::asked::show("Skill-Seite");
        let (l, a) = (if self.cells > 1 { &HALF } else { &FULL }, st.lean.skills.alpha());
        let plan = place(rect_of(c.rect), k, l, &st.entries);
        let lag = st.lean.lag(self.now);
        dusk(dst, c, k, a);
        let mut pen = Pen {
            dst,
            f,
            title,
            lean: &st.lean,
            p: c.player,
            k,
            now: st.lean.clock() + lag,
            lag,
            king: None,
        };
        let left = plan.detail.x;
        let y = c.rect.min.y as f64;
        pen.metal(GILT, &st.page.title, (left, y + l.title_y * k), l.title_px * k, a);
        let wide = plan.detail.w * (0.3 + 0.7 * a);
        gilt::rule(
            pen.dst,
            (left, left + wide),
            y + l.rule_y * k,
            (1.8 * k).max(1.0),
            (false, true),
            a,
        );
        self.skill_heads(&mut pen, &plan, l, a);
        self.skill_medals(&mut pen, &plan, (&st.entries, st.menu.cursor), art, a);
        let picked = usize::try_from(st.menu.cursor).ok().and_then(|i| st.entries.get(i));
        self.skill_detail(&mut pen, &plan, l, &st.page, (picked, st.menu.cursor), art, a);
        let reset = picked.is_some_and(|e| e.id == RESPEC_ID);
        self.skill_foot(&mut pen, &plan, l, &mut st.menu_line, (&st.page.respec, reset), a);
    }

    /// Namen der Klassen im Metall ihrer Linie, darunter Zierlinie und Raute, dahinter ein Hauch ihrer Farbe.
    fn skill_heads(&mut self, pen: &mut Pen, plan: &Plan, l: &Look, a: f64) {
        let k = pen.k;
        for (i, (line, x, y)) in plan.heads.iter().enumerate() {
            let Some(info) = skill_lines().get(*line) else {
                continue;
            };
            let ((tones, shine), px) = (look_of(&info.id), l.head_px * k);
            let slot = TextSlot::page(i.min(HEADS - 1));
            let (w, h) = self
                .paint
                .measure_text(pen.title.as_deref(), pen.p, slot, &info.name, px);
            self.paint
                .glow(pen.dst, (*x, y + 0.5 * h), 0.62 * plan.column, shine, 0.2 * a);
            pen.metal(tones, &info.name, (x - w / 2.0, *y), px, a);
            pen.dst.layer(Z_CONTENT);
            let (y, half) = (y + 1.02 * h, 0.4 * plan.column * (0.4 + 0.6 * a));
            gilt::rule(
                pen.dst,
                (x - half, x + half),
                y,
                (1.6 * k).max(1.0),
                (true, true),
                0.8 * a,
            );
            gilt::gem(pen.dst, *x, y + 0.8 * k, 4.5 * k, a);
        }
    }

    /// Alle Medaillons, das gewählte zuletzt über den Nachbarn.
    fn skill_medals(
        &mut self,
        pen: &mut Pen,
        plan: &Plan,
        (entries, cursor): (&[MenuEntry], i64),
        art: &SkillArt,
        a: f64,
    ) {
        let unit = SHARE * plan.pitch / (2.0 * MEDAL_UNITS);
        for (i, at) in plan.spots.iter().enumerate().filter(|(i, _)| *i as i64 != cursor) {
            let bloom = entries.get(i).map(bloom_of).unwrap_or_default();
            self.skill_medal(pen, (art, i, bloom), *at, unit, a);
        }
        let Some((i, at)) = usize::try_from(cursor)
            .ok()
            .and_then(|i| Some((i, *plan.spots.get(i)?)))
        else {
            return;
        };
        let beat = 0.5 + 0.5 * (pen.now * 3.0).sin();
        self.paint
            .glow(pen.dst, at, 58.0 * unit, 0xffc860, (0.55 + 0.15 * beat) * a);
        let bloom = entries.get(i).map(bloom_of).unwrap_or_default();
        self.skill_medal(pen, (art, i, bloom), at, 1.04 * unit, a);
        let size = unit * (1.0 + 0.015 * beat);
        lay_rim(pen.dst, art.pick.as_ref(), Lay::at(at.0, at.1, size, a));
    }

    /// Ein Medaillon: Email mit Zeichen und der Kranz seines Zustands.
    pub(super) fn skill_medal(
        &mut self,
        pen: &mut Pen,
        (art, i, bloom): (&SkillArt, usize, Bloom),
        (x, y): (f64, f64),
        unit: f64,
        a: f64,
    ) {
        if bloom == Bloom::Ready {
            // Der Schein wandert ruhig durch die Reihe, alle vier Sekunden einmal
            let breath = 0.5 + 0.5 * (pen.now * TAU / 4.0 - 0.4 * i as f64).sin();
            let shine = (0.45 + 0.3 * breath) * a;
            self.paint.glow(pen.dst, (x, y), 54.0 * unit, 0xc8e4ff, shine);
        }
        match art.medals.get(i).and_then(Option::as_ref) {
            Some(c) => lay(pen.dst, c, 0, Lay::at(x, y, unit, a)),
            None => {
                #[cfg(test)]
                crate::art::asked::lack("anzeige/medaillon", "Zeichen");
                self.paint.circle(pen.dst, x, y, ENAMEL * unit, rgb(0x2f4a64, a));
            }
        }
        if bloom == Bloom::Closed {
            self.paint.circle(pen.dst, x, y, ENAMEL * unit, rgb(0x080c12, 0.62 * a));
        }
        lay_rim(pen.dst, art.rim(bloom), Lay::at(x, y, unit, a));
    }
}

#[cfg(test)]
#[path = "drawskills_tests.rs"]
mod drawskills_tests;
