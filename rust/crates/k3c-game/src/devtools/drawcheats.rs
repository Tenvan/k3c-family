//! Port von `native/k3c-game/devtools/drawcheats.go`.
//!
//! Cheat-Menü in der Zelle des Spielers als gemalte Tafel (B-1399): Titel, Reiter der Gruppen, sichtbarer Ausschnitt der
//! Einträge um die Auswahl, Ergebnis der letzten Aktion und Bedienhinweis mit den Tasten seines Geräts. Die Schrift folgt
//! der Zellenhöhe (TV-tauglich), die Tafel bleibt unter einem Drittel der Zelle.

use k3c_platform::Canvas;

use super::DevOverlay;
use super::cheatlist::{CheatEntry, cheat_groups};
use super::cheatmenu::{CheatState, Now, Toggles, label};
use super::look::{Area, Fonts, Item, Measure, Round, Sheet, Tone, cap_width, measure_with};
use crate::art::{LINE_SPACING, Painted};
use crate::view::cell::Cell;

/// CHEAT_ROWS ist die Zahl der sichtbaren Einträge.
pub const CHEAT_ROWS: usize = 9;

/// Breite der Tafel in Schriftgrößen.
const WIDTH: f64 = 27.0;

/// window liefert den ersten sichtbaren Eintrag, damit `row` bei `n` Einträgen in einem Fenster von `size` Zeilen liegt.
pub fn window(row: usize, n: usize, size: usize) -> usize {
    if n <= size {
        return 0;
    }
    row.saturating_sub(size / 2).min(n - size)
}

/// cheat_px ist die Schriftgröße in einer Zelle der Höhe `dy` (ein Viertel kleiner als vor B-1399).
pub fn cheat_px(dy: f64) -> f64 {
    (dy / 32.0).max(12.0)
}

/// wrap bricht `s` an Wortgrenzen auf Zeilen der Breite `w`.
fn wrap(m: Measure, s: &str, px: f64, w: f64) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    for word in s.split_whitespace() {
        match lines.last_mut() {
            Some(l) if m(&format!("{l} {word}"), px, false).0 <= w => {
                l.push(' ');
                l.push_str(word);
            }
            _ => lines.push(word.to_string()),
        }
    }
    lines
}

/// Ein Hinweis: seine Tasten und das Wort dazu.
enum Hint {
    Pad(&'static [Round]),
    Keys(&'static str),
}

/// hint_line legt die Bedienhinweise ab `x` mittig bei `mid`.
fn hint_line(sheet: &mut Sheet, m: Measure, pad: bool, (mut x, mid): (f64, f64), px: f64) {
    let hints: [(Hint, &str); 3] = if pad {
        [
            (Hint::Pad(&[Round::Left, Round::Up]), "wählen"),
            (Hint::Pad(&[Round::A]), "auslösen"),
            (Hint::Pad(&[Round::B]), "zu"),
        ]
    } else {
        [
            (Hint::Keys("Pfeile"), "wählen"),
            (Hint::Keys("Leertaste"), "auslösen"),
            (Hint::Keys("F9"), "zu"),
        ]
    };
    let h = 1.3 * px;
    for (keys, word) in hints {
        match keys {
            Hint::Pad(list) => {
                for &key in list {
                    sheet.items.push(Item::Key { key, x, mid, h });
                    x += h;
                }
            }
            Hint::Keys(name) => {
                let label = name.to_string();
                sheet.items.push(Item::Cap { label, x, mid, h });
                x += cap_width(m, name, h);
            }
        }
        x += 0.25 * px;
        let (w, th) = m(word, 0.85 * px, false);
        sheet.text(word, (x, mid - th / 2.0), 0.85 * px, Tone::Dim);
        x += w + 0.8 * px;
    }
}

/// Wofür und für wen die Tafel gerechnet wird.
pub struct CheatView<'a> {
    pub cell: &'a Cell,
    pub state: &'a CheatState,
    pub toggles: &'a Toggles,
    pub now: &'a Now,
    /// Der Spieler spielt am Gamepad (Hinweise mit Controller-Tasten)
    pub pad: bool,
}

/// entry_rows legt die sichtbaren Einträge ab `y` in die Tafel der Breite `w` bei `x0`; der gewählte trägt Krone und Marke.
fn entry_rows(s: &mut Sheet, v: &CheatView, entries: &[CheatEntry], (x0, y, w): (f64, f64, f64), px: f64) {
    let (left, line) = (x0 + 0.6 * px, px * LINE_SPACING);
    let first = window(v.state.row, entries.len(), CHEAT_ROWS);
    for (n, e) in entries.iter().skip(first).take(CHEAT_ROWS).enumerate() {
        let ry = y + line * n as f64;
        let chosen = first + n == v.state.row;
        if chosen {
            s.mark = Some(Area {
                x: x0,
                y: ry,
                w,
                h: line,
            });
            s.items.push(Item::Crown {
                x: left + 0.6 * px,
                y: ry + 0.85 * line,
                w: 0.9 * px,
            });
        }
        let tone = if chosen { Tone::Gold } else { Tone::Ink };
        let text = label(v.toggles, e) + &v.now.note(&e.act);
        s.text(text, (left + 1.6 * px, ry), px, tone);
    }
}

/// cheat_sheet rechnet die Tafel des Menüs.
pub fn cheat_sheet(v: &CheatView, m: Measure) -> Sheet {
    let r = v.cell.rect;
    let px = cheat_px(r.dy() as f64);
    let (gap, line) = (0.6 * px, px * LINE_SPACING);
    let w = (WIDTH * px).min(r.dx() as f64 - 2.0 * gap);
    let (x0, y0) = (r.min.x as f64 + gap, r.min.y as f64 + gap);
    let (left, right) = (x0 + gap, x0 + w - gap);
    let mut s = Sheet::default();
    let mut y = y0 + 0.5 * gap;
    s.text(
        format!("Cheats · Spieler {} · Zeit {}×", v.cell.player + 1, v.now.timescale),
        (left, y),
        1.05 * px,
        Tone::Gold,
    );
    let Some(g) = cheat_groups().get(v.state.group) else {
        s.plate = Area {
            x: x0,
            y: y0,
            w,
            h: 2.0 * line,
        };
        return s;
    };
    let count = format!("{}/{}", v.state.row + 1, g.entries.len());
    let small = 0.85 * px;
    s.text(count.clone(), (right - m(&count, small, false).0, y), small, Tone::Dim);
    y += 1.35 * line;
    s.rules.push((left, right, y - 0.1 * line));
    let mut x = left;
    for (i, gr) in cheat_groups().iter().enumerate() {
        let tone = if i == v.state.group { Tone::Gold } else { Tone::Dim };
        s.text(gr.name, (x, y), px, tone);
        x += m(gr.name, px, tone == Tone::Gold).0 + 0.7 * px;
    }
    y += 1.3 * line;
    entry_rows(&mut s, v, &g.entries, (x0, y, w), px);
    y += line * CHEAT_ROWS as f64 + 0.2 * line;
    let status = wrap(m, &v.state.status, small, right - left);
    let tone = if v.state.bad { Tone::Bad } else { Tone::Ink };
    let used = status.len().max(2);
    for (i, l) in status.into_iter().enumerate() {
        s.text(l, (left, y + i as f64 * small * LINE_SPACING), small, tone);
    }
    y += used as f64 * small * LINE_SPACING + 0.3 * line;
    hint_line(&mut s, m, v.pad, (left, y + 0.65 * px), px);
    y += 1.3 * px + 0.5 * gap;
    s.plate = Area {
        x: x0,
        y: y0,
        w,
        h: y - y0,
    };
    s
}

impl DevOverlay {
    /// draw_cheats zeichnet das Menü in die Zelle.
    pub(super) fn draw_cheats(
        &self,
        dst: &mut dyn Canvas,
        fonts: &mut Fonts,
        art: Option<&Painted>,
        (c, st, pad, now): (&Cell, &CheatState, bool, &Now),
    ) {
        let v = CheatView {
            cell: c,
            state: st,
            toggles: &self.toggles,
            now,
            pad,
        };
        let sheet = cheat_sheet(&v, &measure_with(fonts.text.as_deref(), fonts.title.as_deref()));
        sheet.draw(dst, fonts, art);
    }
}
