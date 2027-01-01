//! Port von `native/k3c-game/devtools/help.go`.
//!
//! Tastenübersicht (F1): eine Zeile je Eintrag von `DEV_KEYS`, Taste als Tastenkappe (UI-Tasten, unabhängig vom
//! Eingabe-Profil, B-894), Wirkung und Gamepad-Kombi, mittig im Fenster, im gemalten Look (B-1399).

use std::sync::OnceLock;

use k3c_platform::Canvas;

use super::look::{Area, Fonts, Item, Measure, Sheet, Tone, cap_width, measure_with};
use crate::art::Painted;
use crate::view::cell::Cell;
use crate::view::devkeys::DEV_KEYS;

/// HELP_TITLE ist die Überschrift der Übersicht.
const HELP_TITLE: &str = "Entwickler-Tasten";

/// HelpRow ist eine Zeile der Übersicht.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct HelpRow {
    pub key: &'static str,
    pub text: &'static str,
    pub pad: &'static str,
}

/// help_rows liefert die Zeilen der Übersicht aus der Tabelle `DEV_KEYS` (Reihenfolge der Tabelle); die Tabelle
/// ändert sich zur Laufzeit nicht, die Zeilen entstehen einmal.
pub fn help_rows() -> &'static [HelpRow] {
    static ROWS: OnceLock<Vec<HelpRow>> = OnceLock::new();
    ROWS.get_or_init(|| {
        DEV_KEYS
            .iter()
            .map(|k| HelpRow {
                key: k.label,
                text: k.text,
                pad: k.pad,
            })
            .collect()
    })
}

/// help_sheet rechnet die Übersicht mittig in die Zelle `c` (Fenster); Schriftgröße nach der Fensterhöhe.
pub fn help_sheet(c: &Cell, m: Measure) -> Sheet {
    let r = c.rect;
    let px = (r.dy() as f64 / 48.0).max(11.0);
    let (line, cap, rows) = (1.6 * px, 1.35 * px, help_rows());
    let (mut key_w, mut text_w, mut pad_w) = (0.0f64, m(HELP_TITLE, 1.2 * px, true).0, 0.0f64);
    for row in rows {
        key_w = key_w.max(cap_width(m, row.key, cap));
        text_w = text_w.max(m(row.text, px, false).0);
        pad_w = pad_w.max(m(row.pad, px, false).0);
    }
    let gap = px;
    let w = key_w + text_w + pad_w + 4.0 * gap;
    let h = line * rows.len() as f64 + 2.4 * line + gap;
    let x = r.min.x as f64 + (r.dx() as f64 - w) / 2.0;
    let y = r.min.y as f64 + (r.dy() as f64 - h) / 2.0;
    let mut s = Sheet {
        plate: Area { x, y, w, h },
        ..Sheet::default()
    };
    s.text(HELP_TITLE, (x + gap, y + 0.5 * gap), 1.2 * px, Tone::Gold);
    s.rules.push((x + gap, x + w - gap, y + 1.9 * line));
    for (i, row) in rows.iter().enumerate() {
        let ry = y + 2.3 * line + line * i as f64;
        let mid = ry + 0.6 * px;
        s.items.push(Item::Cap {
            label: row.key.to_string(),
            x: x + gap,
            mid,
            h: cap,
        });
        s.text(row.text, (x + 2.0 * gap + key_w, ry), px, Tone::Ink);
        if !row.pad.is_empty() {
            s.text(row.pad, (x + 3.0 * gap + key_w + text_w, ry), px, Tone::Dim);
        }
    }
    s
}

/// draw_help zeichnet die Übersicht.
pub fn draw_help(dst: &mut dyn Canvas, fonts: &mut Fonts, art: Option<&Painted>, c: &Cell) {
    let sheet = help_sheet(c, &measure_with(fonts.text.as_deref(), fonts.title.as_deref()));
    sheet.draw(dst, fonts, art);
}
