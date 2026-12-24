//! Schilder der gemalten Welt (Entscheidung 015): Alle Preise, Wartetexte und Namen stehen auf einer Höhe knapp über der Krone
//! des Reiters, jede Bildhälfte zeigt nur die ihres eigenen Königs, und nie liegen zwei übereinander. Die Zeichner melden
//! ihre Schilder an (`board`), am Ende des Plans wählt `hang_boards` aus. Der Papierschnitt bleibt bei `top`.

use std::ops::Range;

use k3c_sim::state::World;

use super::listen::StageInfo;
use super::plan::{Item, Planner, Shape};
use super::sites::{PRICE_TAG_RANGE, nearest_tags};

/// `OVER_KING`: So hoch über dem Boden (Units) ist über der Krone des Reiters Platz.
pub const OVER_KING: f64 = 4.15;
/// So nah am König (Units) steht ein Wartetext ausgeschrieben; weiter weg bleibt nur sein Zeichen.
const NOTE_RANGE: f64 = 9.0;
/// Luft zwischen zwei Schildern in Units.
const AIR: f64 = 0.4;
/// Dunkler Hauch hinter Schrift und Münzen: Farbe mit Deckkraft und Überstand in Units.
const HAZE: [u8; 4] = [10, 14, 24, 128];
const HAZE_OVER: (f64, f64) = (1.5, 1.1);

/// Was ein Schild sagt.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    /// Preis; `true`: Hierhin geht die nächste Münze.
    Price(bool),
    /// Wartegrund oder Hinweis in Worten
    Note,
    /// Nur das Zeichen eines Wartegrunds
    Sign,
    /// Name eines Gebäudes
    Name,
}

/// Ein angemeldetes Schild: Ort, Art und seine Einträge in `Boards::items`.
#[derive(Clone, Debug)]
struct Board {
    x: f64,
    kind: Kind,
    items: Range<usize>,
    /// linker und rechter Rand
    span: (f64, f64),
}

/// Die Schilder eines Bilds und was der Planer dafür über die Zelle weiß.
#[derive(Debug, Default)]
pub struct Boards {
    list: Vec<Board>,
    items: Vec<Item>,
    /// Ort des Königs dieser Bildhälfte
    pub king: Option<f64>,
    /// Ziel, dessen Preisschild für diesen König steht
    pub tag: Option<i64>,
    tags: Vec<i64>,
    /// Vergrößerung der Schilder (geteiltes Bild); 0 = 1
    pub grow: f64,
}

/// Breite von `text` in der Titelschrift als Vielfaches der Schriftgröße; der Planer misst ohne Schrift, auf ein Zehntel genau.
pub(super) fn wide(text: &str) -> f64 {
    let letter = |c: char| match c {
        'i' | 'j' | 'l' | ' ' | ':' | '(' | ')' | '.' | ',' => 0.29,
        'f' | 'r' | 't' | '/' => 0.37,
        'm' | 'w' | 'M' | 'W' | 'D' | 'G' | 'H' | 'N' | 'O' | 'U' => 0.76,
        c if c.is_uppercase() => 0.62,
        _ => 0.52,
    };
    text.chars().map(letter).sum()
}

/// Rand eines Eintrags in Units: links, rechts, unten, oben.
fn edges(i: &Item) -> [f64; 4] {
    let (half, high) = match i.shape {
        Shape::Text => (wide(&i.text) * i.size / 2.0, 1.2 * i.size),
        Shape::Gem => (i.w, i.w),
        Shape::Rect => (i.w / 2.0, i.h),
        _ => (i.w.max(0.1) / 2.0, i.w),
    };
    [i.x - half, i.x + half, i.y, i.y + high]
}

/// Rand aller Einträge zusammen.
fn bounds(items: &[Item]) -> [f64; 4] {
    let none = [f64::INFINITY, f64::NEG_INFINITY, f64::INFINITY, f64::NEG_INFINITY];
    items.iter().map(edges).fold(none, |a, b| {
        [a[0].min(b[0]), a[1].max(b[1]), a[2].min(b[2]), a[3].max(b[3])]
    })
}

/// Ob das Schild mit dem Rand `e` den Balken `i` verdeckt.
fn covers(e: [f64; 4], i: &Item) -> bool {
    let half = i.w / 2.0;
    i.x + half > e[0] && i.x - half < e[1] && i.y + 0.2 > e[2] && i.y < e[3]
}

/// Vergrößert einen Eintrag um den Punkt (x, `OVER_KING`).
fn scale(i: &mut Item, x: f64, k: f64) {
    i.x = x + (i.x - x) * k;
    i.y = OVER_KING + (i.y - OVER_KING) * k;
    i.w *= k;
    i.h *= k;
    i.size *= k;
}

impl Planner {
    /// Ob die Schilder der gemalten Welt gelten.
    pub fn gilded(&self) -> bool {
        self.art.is_some()
    }

    /// Beginnt ein Bild: der König dieser Hälfte und sein nächstes Ziel mit Preis.
    pub(super) fn clear_boards(&mut self, w: &World, info: Option<&StageInfo>) {
        let b = &mut self.boards;
        b.list.clear();
        b.items.clear();
        b.tags.clear();
        let king = self.viewer.and_then(|i| w.players.get(i));
        b.king = king.map(|p| p.x);
        if let Some(info) = info
            && let Some(p) = king.filter(|p| p.crown.is_none())
        {
            nearest_tags(&mut b.tags, &info.cands, &[p.x]);
        }
        b.tag = b.tags.first().copied();
    }

    /// Ob hier das Preisschild von `id` steht: gemalt nur das des eigenen Königs, sonst das jedes Monarchen.
    pub(super) fn tagged(&self, info: Option<&StageInfo>, id: i64) -> bool {
        if self.gilded() {
            self.boards.tag == Some(id)
        } else {
            super::listen::info_tagged(info, id)
        }
    }

    /// Ob ein König vor dem Gebäude bei `x` steht: gemalt nur der eigene.
    pub(super) fn king_before(&self, info: Option<&StageInfo>, x: f64, full: f64) -> bool {
        if self.gilded() {
            self.boards.king.is_some_and(|k| (k - x).abs() <= full / 2.0 + 0.5)
        } else {
            super::plan_sites::monarch_before(info, x, full)
        }
    }

    /// Meldet das Schild an, das `draw` bei `x` in `top` legt (Unterkante `OVER_KING`).
    pub(super) fn board(&mut self, x: f64, kind: Kind, draw: impl FnOnce(&mut Planner)) {
        let from = self.top.len();
        draw(self);
        if self.top.len() == from {
            return;
        }
        let b = &mut self.boards;
        let first = b.items.len();
        b.items.extend(self.top.drain(from..));
        let k = b.grow.max(1.0);
        b.items[first..].iter_mut().for_each(|i| scale(i, x, k));
        let e = bounds(&b.items[first..]);
        b.list.push(Board {
            x,
            kind,
            items: first..b.items.len(),
            span: (e[0], e[1]),
        });
    }

    /// Wählt die Schilder aus und legt sie samt Hauch in `top`: das nächste zuerst, höchstens ein Preis, keine Überdeckung.
    pub(super) fn hang_boards(&mut self) {
        let mut b = std::mem::take(&mut self.boards);
        let king = b.king;
        let far = |x: f64| king.map_or(0.0, |k| (k - x).abs());
        let weight = |b: &Board| {
            far(b.x)
                + match b.kind {
                    Kind::Price(true) => -10.0,
                    Kind::Price(false) | Kind::Note => 0.0,
                    Kind::Name => 3.0,
                    Kind::Sign => 100.0,
                }
        };
        b.list.retain(|b| match b.kind {
            Kind::Price(_) => far(b.x) <= PRICE_TAG_RANGE,
            Kind::Note => far(b.x) <= NOTE_RANGE,
            Kind::Sign | Kind::Name => true,
        });
        b.list.sort_by(|p, q| weight(p).total_cmp(&weight(q)));
        let (mut kept, mut priced) = (0, false);
        for i in 0..b.list.len() {
            let price = matches!(b.list[i].kind, Kind::Price(_));
            let (l, r) = b.list[i].span;
            let free = b.list[..kept].iter().all(|o| r + AIR < o.span.0 || l - AIR > o.span.1);
            if !free || (price && priced) {
                continue;
            }
            priced |= price;
            let e = bounds(&b.items[b.list[i].items.clone()]);
            self.top.retain(|i| i.shape != Shape::Gauge || !covers(e, i)); // kein Balken quer durch ein Schild
            self.hang(&b.items[b.list[i].items.clone()]);
            b.list.swap(kept, i);
            kept += 1;
        }
        self.boards = b;
    }

    fn hang(&mut self, items: &[Item]) {
        let [l, r, d, u] = bounds(items);
        self.top.push(Item {
            shape: Shape::Haze,
            x: (l + r) / 2.0,
            y: (d + u) / 2.0,
            w: (r - l) / 2.0 + HAZE_OVER.0,
            h: (u - d) / 2.0 + HAZE_OVER.1,
            clr: HAZE,
            ..Default::default()
        });
        self.top.extend_from_slice(items);
    }
}
