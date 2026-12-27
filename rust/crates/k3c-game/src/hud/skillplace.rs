//! Lage der gemalten Skill-Seite (rein, getestet): Die vier Klassen stehen nebeneinander, darunter ihre Fertigkeiten Stufe für
//! Stufe in der Reihenfolge des Menüs. Weitere Linien (der Geldsack) folgen unter der letzten Klasse, jede mit eigener
//! Überschrift. Unten die Zeilen zur Auswahl und die Tasten.

use super::data::line_index;
use super::layout::Rect;
use super::skillmenu::{MenuEntry, RESPEC_ID};

/// Klassen nebeneinander.
pub const COLUMNS: usize = 4;

/// Maße der Seite in Pixeln bei 1080 Zeilen.
#[derive(Clone, Copy, Debug)]
pub struct Look {
    pub side: f64,
    pub title_y: f64,
    pub title_px: f64,
    pub rule_y: f64,
    top: f64,
    head_h: f64,
    pub head_px: f64,
    /// höchstens so viele Medaillons in einer Reihe
    per_row: usize,
    pitch: f64,
    detail_h: f64,
    /// Halbmesser des großen Medaillons
    pub big: f64,
    pub name_px: f64,
    pub tag_px: f64,
    pub text_px: f64,
    pub label_px: f64,
    pub value_px: f64,
    /// Werte rechts neben dem Satz statt darunter
    pub beside: bool,
    foot_up: f64,
    pub foot_px: f64,
    pub key_h: f64,
}

/// Der ganze Schirm.
pub const FULL: Look = Look {
    side: 110.0,
    title_y: 44.0,
    title_px: 76.0,
    rule_y: 148.0,
    top: 184.0,
    head_h: 84.0,
    head_px: 48.0,
    per_row: 3,
    pitch: 124.0,
    detail_h: 236.0,
    big: 92.0,
    name_px: 58.0,
    tag_px: 28.0,
    text_px: 32.0,
    label_px: 25.0,
    value_px: 42.0,
    beside: false,
    foot_up: 66.0,
    foot_px: 28.0,
    key_h: 42.0,
};

/// Eine Bildhälfte bei zwei Ansichten.
pub const HALF: Look = Look {
    side: 90.0,
    title_y: 8.0,
    title_px: 46.0,
    rule_y: 66.0,
    top: 76.0,
    head_h: 46.0,
    head_px: 32.0,
    per_row: 5,
    pitch: 84.0,
    detail_h: 112.0,
    big: 50.0,
    name_px: 42.0,
    tag_px: 25.0,
    text_px: 27.0,
    label_px: 24.0,
    value_px: 34.0,
    beside: true,
    foot_up: 46.0,
    foot_px: 25.0,
    key_h: 34.0,
};

/// Lage der Seite in Pixeln.
#[derive(Clone, Debug, Default)]
pub struct Plan {
    /// Mitte je Eintrag (ohne Respec) in der Reihenfolge des Menüs
    pub spots: Vec<(f64, f64)>,
    /// Linie (`line_index`), Mitte und Oberkante je Überschrift
    pub heads: Vec<(usize, f64, f64)>,
    /// Abstand zweier Medaillons
    pub pitch: f64,
    /// Breite einer Spalte
    pub column: f64,
    pub detail: Rect,
    /// Oberkante der Tastenzeile
    pub foot: f64,
}

/// Lage in Einheiten: Spalte, Überschriften und Reihen darüber.
#[derive(Clone, Copy, Debug, Default)]
struct Step {
    heads: usize,
    rows: usize,
}

/// Eine Reihe: Einträge `from`..`to` in Spalte `col`.
#[derive(Clone, Copy, Debug)]
struct Row {
    from: usize,
    to: usize,
    col: usize,
    at: Step,
}

/// Überschrift der Linie `line` in Spalte `col`.
#[derive(Clone, Copy, Debug)]
struct Head {
    line: usize,
    col: usize,
    at: Step,
}

/// Teilt die Einträge in Reihen: Linie für Linie, je Stufe eine, die Stufen III und IV (je ein Skill) zusammen; was nicht in
/// eine Reihe passt, verteilt sich gleichmäßig auf mehrere.
fn rows_of(entries: &[MenuEntry], per_row: usize) -> (Vec<Row>, Vec<Head>, [Step; COLUMNS]) {
    let (mut rows, mut heads, mut used) = (Vec::new(), Vec::new(), [Step::default(); COLUMNS]);
    let group = |e: &MenuEntry| (line_index(&e.line), e.tier.min(3));
    let n = entries.iter().take_while(|e| e.id != RESPEC_ID).count();
    let (mut from, mut line) = (0, usize::MAX);
    while from < n {
        let g = group(&entries[from]);
        let len = entries[from..n].iter().take_while(|e| group(e) == g).count();
        let col = g.0.min(COLUMNS - 1);
        if g.0 != line {
            line = g.0;
            heads.push(Head {
                line,
                col,
                at: used[col],
            });
            used[col].heads += 1;
        }
        let parts = len.div_ceil(per_row);
        for i in 0..parts {
            let (a, b) = (from + (len * i).div_ceil(parts), from + (len * (i + 1)).div_ceil(parts));
            rows.push(Row {
                from: a,
                to: b,
                col,
                at: used[col],
            });
            used[col].rows += 1;
        }
        from += len;
    }
    (rows, heads, used)
}

/// Der Nachbar des Eintrags `cursor` in Richtung `(dx, dy)` auf der Seite (B-1507); `None`, wenn dort keiner liegt.
/// Hoch und runter bleiben in der Spalte der Klasse. Der Respec-Eintrag liegt unter allem.
pub(super) fn neighbour(entries: &[MenuEntry], wide: bool, cursor: usize, (dx, dy): (i32, i32)) -> Option<usize> {
    let (rows, _, _) = rows_of(entries, if wide { FULL.per_row } else { HALF.per_row });
    let mut grid: Vec<(f64, f64)> = Vec::new();
    for r in &rows {
        let half = (r.to - r.from - 1) as f64 / 2.0;
        let y = (r.at.heads + r.at.rows) as f64;
        grid.extend((0..r.to - r.from).map(|i| (r.col as f64 * 10.0 + i as f64 - half, y)));
    }
    let Some(&(x, y)) = grid.get(cursor) else {
        // vom Respec-Eintrag führt nur „hoch“ räumlich weiter
        return (dy < 0).then(|| grid.len().saturating_sub(1));
    };
    let ahead = |&(_, p): &(usize, &(f64, f64))| {
        let (ex, ey) = (p.0 - x, p.1 - y);
        if dx != 0 {
            // zur Seite: in derselben Reihe oder hinüber in eine andere Spalte
            ex * f64::from(dx) > 0.1 && (ey.abs() < 0.1 || ex.abs() > 5.0)
        } else {
            ey * f64::from(dy) > 0.1 && ex.abs() < 5.0
        }
    };
    let far = |p: &(f64, f64)| {
        let (ex, ey) = ((p.0 - x).abs(), (p.1 - y).abs());
        if dx != 0 { ex + 3.0 * ey } else { ey * 10.0 + ex }
    };
    let best = grid
        .iter()
        .enumerate()
        .filter(ahead)
        .min_by(|a, b| far(a.1).total_cmp(&far(b.1)));
    let respec = (dy > 0 && entries.len() > grid.len()).then_some(grid.len());
    best.map(|b| b.0).or(respec)
}

/// place legt die Seite in die Zelle `cell` beim Maßstab `k`.
pub fn place(cell: Rect, k: f64, l: &Look, entries: &[MenuEntry]) -> Plan {
    let (rows, heads, used) = rows_of(entries, l.per_row);
    let foot = cell.y + cell.h - l.foot_up * k;
    let detail_y = foot - (l.detail_h + 8.0) * k;
    let left = cell.x + l.side * k;
    let column = (cell.w - 2.0 * l.side * k) / COLUMNS as f64;
    let (top, head_h) = (cell.y + l.top * k, l.head_h * k);
    let widest = rows.iter().map(|r| r.to - r.from).max().unwrap_or(1).max(1);
    let mut pitch = (l.pitch * k).min(0.96 * column / widest as f64);
    for u in used.iter().filter(|u| u.rows > 0) {
        pitch = pitch.min((detail_y - top - u.heads as f64 * head_h) / u.rows as f64);
    }
    let mid = |col: usize| left + (col as f64 + 0.5) * column;
    let y_of = |s: Step| top + s.heads as f64 * head_h + s.rows as f64 * pitch;
    let mut spots = Vec::with_capacity(entries.len());
    for r in &rows {
        let half = (r.to - r.from - 1) as f64 / 2.0;
        for i in 0..r.to - r.from {
            spots.push((mid(r.col) + (i as f64 - half) * pitch, y_of(r.at) + pitch / 2.0));
        }
    }
    Plan {
        spots,
        heads: heads.into_iter().map(|h| (h.line, mid(h.col), y_of(h.at))).collect(),
        pitch,
        column,
        detail: Rect::new(left, detail_y, cell.w - 2.0 * l.side * k, l.detail_h * k),
        foot,
    }
}

#[cfg(test)]
#[path = "skillplace_tests.rs"]
mod skillplace_tests;
