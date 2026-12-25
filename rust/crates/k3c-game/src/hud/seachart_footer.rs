//! Fußzeile der gemalten Seekarte (B-1382, B-1383): Wählen, Segel setzen und Zurück mit goldenen Tasten (`plaque.rs`).
//! Fehlen deren Blätter, steht die Zeile mit den bisherigen Tasten oder als Text.

use k3c_platform::Canvas;

use super::Hud;
use super::fonts::rgb;
use super::glyphs::{glyph_of, new_glyph};
use super::keyline::{KeyLine, LineArg, arg, new_key_line, text_part};
use super::seachart_back::{Scene, prect};
use super::seachart_deco::{CREAM, PLATE, size_of};
use super::seachart_view::{DESIGN, Stamp};
use super::skilltext::move_arg;
use super::texts::tr;
use crate::art::Font;
use crate::view::profile::PROFILE_GAMEPAD;

/// Breite der Fußzeile für die Hinweise (Punkte bei Maßstab 1).
const FOOTER_ROOM: f64 = 720.0;
/// Höhe der goldenen Tasten je Punkt Schrift: Sie füllen das Schild und lassen seinen Rand frei.
const KEY_H: f64 = 1.6;

/// Mitten der Hinweise relativ zur Mitte der Fußzeile: auf ihren Feldern `cells`; stießen sie dort aneinander (lange
/// Tastennamen), hintereinander mit dem Abstand `gap` und bei Bedarf verkleinert auf `room`.
pub fn footer_places(widths: [f64; 3], cells: [f64; 3], room: f64, gap: f64) -> ([f64; 3], f64) {
    let used = || (0..3).filter(|&i| widths[i] > 0.0);
    let fits = used()
        .zip(used().skip(1))
        .all(|(a, b)| cells[a] + widths[a] / 2.0 + gap <= cells[b] - widths[b] / 2.0);
    if fits {
        return (cells, 1.0);
    }
    let n = used().count();
    let total = widths.iter().sum::<f64>() + gap * n.saturating_sub(1) as f64;
    let shrink = (room / total.max(1.0)).min(1.0);
    let mut x = -total * shrink / 2.0;
    let mut out = [0.0; 3];
    for i in used() {
        out[i] = x + widths[i] * shrink / 2.0;
        x += (widths[i] + gap) * shrink;
    }
    (out, shrink)
}

/// Die Bedienhinweise der Fußzeile und der Stand, aus dem sie gebaut sind.
#[derive(Debug, Default)]
pub struct Footer {
    lines: [KeyLine; 3],
    key: (String, String, bool, bool),
    built: bool,
}

/// Tasten zu `name`. Steuerkreuz und B haben nur auf dieser Karte ein Bild, überall sonst bleiben sie Text.
fn keys(lang: &str, profile: &str, name: &str) -> LineArg {
    match (name, profile == PROFILE_GAMEPAD) {
        ("move", true) => {
            let cross = |key, label| new_glyph(key, label);
            arg(
                name,
                vec![cross("pad:LEFT", "◄"), text_part(" "), cross("pad:RIGHT", "►")],
            )
        }
        ("back", true) => arg(name, vec![new_glyph("pad:B", "B")]),
        ("move", false) => move_arg(lang, profile),
        ("ok", _) => arg(name, vec![glyph_of(lang, "confirm", profile)]),
        _ => arg(name, vec![glyph_of(lang, name, profile)]),
    }
}

impl Footer {
    /// Baut die Zeilen neu, wenn sich Sprache, Profil, Zahl der Ziele oder die Art der Regel ändern. Ohne `manual`
    /// bleibt B unbelegt, mit nur einem Ziel gibt es nichts zu blättern.
    pub fn sync(&mut self, lang: &str, profile: &str, several: bool, manual: bool) {
        let k = &self.key;
        if self.built && k.0 == lang && k.1 == profile && k.2 == several && k.3 == manual {
            return;
        }
        self.built = true;
        self.key = (lang.to_string(), profile.to_string(), several, manual);
        let line = |on: bool, text: &str, name: &str| {
            if on {
                new_key_line(tr(lang, text), &[keys(lang, profile, name)])
            } else {
                KeyLine::default()
            }
        };
        self.lines = [
            line(several, "sea.chart.choose", "move"),
            line(true, "sea.chart.sail", "ok"),
            line(manual, "sea.chart.back", "back"),
        ];
    }

    pub fn texts(&self) -> [&str; 3] {
        std::array::from_fn(|i| self.lines[i].plain.as_str())
    }
}

/// Wie ein Hinweis gezeichnet wird: mit goldenen Tasten, mit den bisherigen oder als Text.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
enum Look {
    Gold,
    Icons,
    #[default]
    Plain,
}

impl Hud {
    fn footer_look(&self, f: Option<&Font>, line: &mut KeyLine, px: f64) -> (Look, f64) {
        if line.plain.is_empty() {
            return (Look::Plain, 0.0);
        }
        if let Some(w) = f.and_then(|f| self.gold_line_width(f, line, px, KEY_H * px)) {
            return (Look::Gold, w);
        }
        match self.line_width(f, line, px) {
            (w, true) => (Look::Icons, w),
            _ => (Look::Plain, size_of(f, &line.plain, px).0),
        }
    }

    /// Fußzeile: Wählen, Segel setzen, Zurück.
    pub(super) fn chart_footer(
        &mut self,
        dst: &mut dyn Canvas,
        s: &Scene,
        mut f: Option<&mut Font>,
        footer: &mut Footer,
    ) {
        let (v, ft) = (s.view, &s.rule.formats.wide.footer);
        let cx = v.cell.x + v.cell.w / 2.0;
        let cy = v.cell.y + v.cell.h - (DESIGN.1 - ft.at[1]) * v.text;
        if let Some(c) = s.art.clip("seekarte/fusszeile", &ft.clip) {
            Stamp::new((cx, cy), v.text).draw(dst, &c);
        } else {
            let (w, h) = (760.0 * v.text, 42.0 * v.text);
            dst.rect(prect(cx - w / 2.0, cy - h / 2.0, w, h), PLATE);
        }
        let mut px = ft.text * v.text;
        let mut looks = [(Look::Plain, 0.0); 3];
        for (look, line) in looks.iter_mut().zip(&mut footer.lines) {
            *look = self.footer_look(f.as_deref(), line, px);
        }
        let (xs, shrink) = footer_places(
            looks.map(|l| l.1),
            ft.cells.map(|c| c * v.text),
            FOOTER_ROOM * v.text,
            px,
        );
        px *= shrink;
        let top = cy - size_of(f.as_deref(), "Ag", px).1 / 2.0;
        let clr = rgb(CREAM, 1.0);
        for ((line, x), (look, w)) in footer.lines.iter_mut().zip(xs).zip(looks) {
            let (x, font) = (cx + x, f.as_deref_mut());
            let left = x - w * shrink / 2.0;
            match (look, font) {
                (Look::Gold, Some(f)) => self.draw_gold_line(dst, f, line, (left, top), px, KEY_H * px, clr),
                (Look::Icons, font) => {
                    self.draw_line(dst, font, line, left, top, px, clr);
                }
                (_, font) if !line.plain.is_empty() => self.chart_text(dst, font, &line.plain, (x, cy), px, clr),
                _ => {}
            }
        }
    }
}

#[cfg(test)]
#[path = "seachart_footer_tests.rs"]
mod seachart_footer_tests;
