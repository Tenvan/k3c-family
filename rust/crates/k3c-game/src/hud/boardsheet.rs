//! Aufteilung der Tafel (B-1432): wo Name, Stufe, Zweck, Bild, Wirkung und Preis stehen und wie groß. Reine Rechnung;
//! Maße in Pixeln bei 1080 Zeilen ab der Mitte der Oberkante des Tuchs. Ein anderer Inhalt baut sein eigenes `Sheet`
//! (B-1433), gezeichnet wird es immer von `drawboard.rs`.

use super::boardplace::size;
use super::boardsteed::steed_sheet;
use crate::art::gilt::{GILT, Tones};
use crate::view::board::{Board, Price};

/// Kreide: Fließtext der Tafel.
pub(super) const CHALK: Tones = [0xfaf1da, 0xf5e9cb, 0xefdfbd, 0xebd8b1, 0xe6d2a7, 0xe2cb9f];
/// Was fehlt.
pub(super) const LACKING: Tones = [0xffc6b0, 0xffb398, 0xff9f80, 0xfa9074, 0xf58068, 0xf07f60];
/// Kleinste Schrift: Pflichtangaben und Nebenangaben.
pub(super) const MUST: f64 = 28.0;
pub(super) const ASIDE: f64 = 24.0;

/// Schrift eines Texts.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum Face {
    Title,
    Plain,
}

/// Eine Zeile Text, `at` = linkes Ende der Grundlinie.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct Words {
    pub text: String,
    pub face: Face,
    pub tones: Tones,
    pub at: (f64, f64),
    pub px: f64,
}

/// Ein gemaltes Zeichen auf der Tafel.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) enum Mark {
    /// Zinne der Stufe `i` (ab 0), erreicht oder nur ihr Umriss
    Merlon(usize, bool),
    Twig,
    /// Rohstoff oder Münze, `px` hoch
    Good(&'static str),
    /// Bild der nächsten Stufe oder des Reittiers
    Picture,
    /// Balken mit Wert und Wert des eigenen Tiers (0 … 1); Fußpunkt = linkes Ende, `size.0` = Länge
    Bar(f64, f64),
    /// Hufeisen
    Shoe,
}

/// Zeichen mit Fußpunkt (Rohstoff: Mitte) und Maß: Zinnen und Zweig `size.0`-fach, Bild und Rohstoff in Breite und Höhe.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Stamp {
    pub mark: Mark,
    pub at: (f64, f64),
    pub size: (f64, f64),
}

/// Alles, was auf dem Tuch steht.
#[derive(Clone, Debug, Default, PartialEq)]
pub(super) struct Sheet {
    pub words: Vec<Words>,
    pub stamps: Vec<Stamp>,
}

/// Breite eines Texts in einer Schrift und Größe.
pub(super) type Measure<'a> = &'a dyn Fn(Face, &str, f64) -> f64;

/// Spalten und Zeilen einer Fassung.
struct Grid {
    flat: bool,
    /// linker Rand, Beginn der rechten Spalte, rechter Rand, Mitte des Zweigs
    left: f64,
    next: f64,
    right: f64,
    twig: f64,
    /// Breite der linken Spalte
    room: f64,
    /// Grundlinien
    y: [f64; 4],
}

impl Grid {
    fn of(flat: bool) -> Grid {
        let (w, _) = size(flat);
        let (rim, room, gap, over, y) = if flat {
            (30.0, 358.0, 25.0, 88.0, [49.0, 49.0, 87.0, 120.0])
        } else {
            (38.0, 390.0, 31.0, 122.0, [70.0, 114.0, 160.0, 198.0])
        };
        let left = rim - w / 2.0;
        let twig = left + room + gap;
        Grid {
            flat,
            left,
            next: twig + over,
            right: w / 2.0 - rim,
            twig,
            room,
            y,
        }
    }

    fn pick(&self, whole: f64, flat: f64) -> f64 {
        if self.flat { flat } else { whole }
    }
}

/// Größe `px`, bei der `text` in `room` passt, aber nicht unter `least`.
pub(super) fn fit(m: Measure, face: Face, text: &str, px: f64, room: f64, least: f64) -> f64 {
    let w = m(face, text, px);
    if w <= room { px } else { (px * room / w).max(least) }
}

/// Teilt `text` an Leerzeichen in höchstens zwei Zeilen; `None`: Zwei Zeilen reichen nicht.
fn wrap(m: Measure, text: &str, px: f64, room: f64) -> Option<(String, String)> {
    if m(Face::Plain, text, px) <= room {
        return Some((text.to_string(), String::new()));
    }
    let cuts = text.char_indices().filter(|(_, c)| *c == ' ').map(|(i, _)| i);
    let first = cuts.filter(|i| m(Face::Plain, &text[..*i], px) <= room).last()?;
    let (a, b) = (&text[..first], &text[first + 1..]);
    (m(Face::Plain, b, px) <= room).then(|| (a.to_string(), b.to_string()))
}

/// Die größte Schrift zwischen `px` und `least`, in der `text` auf zwei Zeilen geht.
pub(super) fn two_lines(m: Measure, text: &str, px: f64, room: f64, least: f64) -> (f64, String, String) {
    let mut at = px;
    while at > least {
        if let Some((a, b)) = wrap(m, text, at, room) {
            return (at, a, b);
        }
        at -= 0.5;
    }
    let (a, b) = wrap(m, text, least, room).unwrap_or_else(|| (text.to_string(), String::new()));
    (least, a, b)
}

impl Sheet {
    pub(super) fn write(&mut self, text: &str, (face, tones): (Face, Tones), at: (f64, f64), px: f64) {
        if !text.is_empty() {
            self.words.push(Words {
                text: text.to_string(),
                face,
                tones,
                at,
                px,
            });
        }
    }

    pub(super) fn stamp(&mut self, mark: Mark, at: (f64, f64), size: (f64, f64)) {
        self.stamps.push(Stamp { mark, at, size });
    }

    /// Preis ab `at`, `px` hoch: je Posten Zeichen und Zahl. Liefert das rechte Ende.
    pub fn price(&mut self, m: Measure, price: &[Price], at: (f64, f64), px: f64) -> f64 {
        self.price_in(m, price, at, px, GILT)
    }

    /// Wie `price`, was reicht, in den Farben `rich`.
    pub fn price_in(&mut self, m: Measure, price: &[Price], at: (f64, f64), px: f64, rich: Tones) -> f64 {
        let mut x = at.0;
        for p in price {
            self.stamp(
                Mark::Good(p.res),
                (x + 0.55 * px, at.1 - 0.33 * px),
                (1.2 * px, 1.2 * px),
            );
            x += px * 1.18;
            let tones = if p.lacks { LACKING } else { rich };
            self.write(&p.text, (Face::Title, tones), (x, at.1), px);
            x += m(Face::Title, &p.text, px) + 0.4 * px;
        }
        x
    }

    /// Balken der Länge `long` ab `at`, darauf das Hufeisen.
    pub fn gauge(&mut self, (value, own): (f64, f64), at: (f64, f64), long: f64) {
        self.stamp(Mark::Bar(value, own), at, (long, 1.0));
        self.stamp(Mark::Shoe, (at.0 + own * long, at.1), (1.0, 1.0));
    }
}

/// Breite des Preises bei `px`.
pub(super) fn price_width(m: Measure, price: &[Price], px: f64) -> f64 {
    let all: f64 = price.iter().map(|p| 1.58 * px + m(Face::Title, &p.text, px)).sum();
    (all - 0.4 * px).max(0.0)
}

/// Verteilt den Inhalt `b` auf die Tafel.
pub(super) fn sheet_of(b: &Board, flat: bool, m: Measure) -> Sheet {
    if let Some(st) = &b.steed {
        return steed_sheet(b, st, flat, m);
    }
    let g = Grid::of(flat);
    let mut s = Sheet::default();
    today(&mut s, b, &g, m);
    s.stamp(Mark::Twig, (g.twig, size(flat).1 - g.pick(24.0, 16.0)), (1.0, 1.0));
    let (reach, high) = (g.pick(98.0, 72.0), g.pick(178.0, 114.0));
    let foot = (g.twig + g.pick(66.0, 48.0), size(flat).1 - g.pick(22.0, 13.0));
    s.stamp(Mark::Picture, foot, (reach, high));
    coming(&mut s, b, &g, m);
    s
}

/// Links: Name, Stufe von heute und Zweck.
fn today(s: &mut Sheet, b: &Board, g: &Grid, m: Measure) {
    let (big, small) = (g.pick(66.0, 46.0), g.pick(31.0, MUST));
    let level = m(Face::Plain, &b.level, small);
    let (scale, step) = (g.pick(1.0, 0.75), g.pick(36.0, 27.0));
    let mut merlons = b.steps.1.clamp(0, 5) as f64;
    let mut rest = 0.0;
    if g.flat {
        // Alles in einer Zeile: Reicht der Platz nicht, wird erst der Name kleiner, dann entfallen die Zinnen
        let needs = |n: f64| 14.0 + level + if n > 0.0 { 9.0 + n * step } else { 0.0 };
        if m(Face::Title, &b.title, 36.0) + needs(merlons) > g.room + 10.0 {
            merlons = 0.0;
        }
        rest = needs(merlons);
    }
    let px = fit(m, Face::Title, &b.title, big, g.room + g.pick(0.0, 10.0) - rest, MUST);
    s.write(&b.title, (Face::Title, GILT), (g.left, g.y[0]), px);
    let x = g.left
        + if g.flat {
            m(Face::Title, &b.title, px) + 14.0
        } else {
            0.0
        };
    s.write(&b.level, (Face::Plain, CHALK), (x, g.y[1]), small);
    let from = x + level + g.pick(14.0, 9.0) + step / 2.0;
    for i in 0..merlons as usize {
        let reached = (i as i64) < b.steps.0;
        s.stamp(
            Mark::Merlon(i, reached),
            (from + i as f64 * step, g.y[1] - 3.0),
            (scale, scale),
        );
    }
    let (px, a, z) = two_lines(m, &b.purpose, g.pick(30.5, MUST), g.room + 8.0, ASIDE);
    s.write(&a, (Face::Plain, CHALK), (g.left, g.y[2]), px);
    s.write(&z, (Face::Plain, CHALK), (g.left, g.y[3]), px);
}

/// Rechts: was als Nächstes kommt.
fn coming(s: &mut Sheet, b: &Board, g: &Grid, m: Measure) {
    let (n, room, chalk) = (&b.next, g.right - g.next, (Face::Plain, CHALK));
    let (big, small) = (g.pick(46.0, 40.0), g.pick(31.0, MUST));
    let mut title = fit(m, Face::Title, &n.title, big, room, MUST);
    let note = fit(m, Face::Plain, &n.note, small, room, ASIDE);
    let mut effect_y = g.pick(g.y[1], g.y[2]);
    let mut effect_shown = true;
    if g.flat && !n.price.is_empty() {
        // Der Preis steht neben der Überschrift; ist er dafür zu lang, bekommt er die Zeile der Wirkung
        let own = m(Face::Title, &n.title, title.min(36.0));
        let beside = fit_price(m, &n.price, 37.0, room - own - 16.0);
        if beside >= MUST {
            title = fit(
                m,
                Face::Title,
                &n.title,
                title,
                room - 16.0 - price_width(m, &n.price, beside),
                MUST,
            );
            let x = g.right - price_width(m, &n.price, beside);
            s.price(m, &n.price, (x, g.y[0]), beside);
        } else {
            let px = fit_price(m, &n.price, 34.0, room);
            effect_shown = n.note.is_empty();
            effect_y = g.y[3];
            s.price(m, &n.price, (g.next, g.y[2]), px);
        }
    }
    s.write(
        &n.title,
        (Face::Title, GILT),
        (g.next, g.y[0] - g.pick(3.0, 0.0)),
        title,
    );
    s.write(&n.note, (Face::Plain, LACKING), (g.next, g.y[3]), note);
    if g.flat {
        let free = n.note.is_empty() && effect_y < g.y[3];
        if effect_shown {
            effect(s, &n.effect, (g.next, effect_y, g.y[3]), (small, room, free), m);
        }
        return;
    }
    if n.price.is_empty() {
        effect(s, &n.effect, (g.next, effect_y, g.y[2] - 8.0), (small, room, true), m);
        return;
    }
    s.write(
        &n.effect,
        chalk,
        (g.next, effect_y),
        fit(m, Face::Plain, &n.effect, small, room, ASIDE),
    );
    s.price(m, &n.price, (g.next, g.y[2] + 2.0), fit_price(m, &n.price, 44.0, room));
}

/// Größe des Preises in `room`, höchstens `px`.
pub(super) fn fit_price(m: Measure, price: &[Price], px: f64, room: f64) -> f64 {
    let w = price_width(m, price, px);
    if w > room { px * room / w } else { px }
}

/// Die Wirkung, auf zwei Zeilen, wenn darunter Platz ist (`free`).
fn effect(s: &mut Sheet, text: &str, (x, y, y2): (f64, f64, f64), (px, room, free): (f64, f64, bool), m: Measure) {
    let chalk = (Face::Plain, CHALK);
    if !free {
        return s.write(text, chalk, (x, y), fit(m, Face::Plain, text, px, room, ASIDE));
    }
    let (px, a, b) = two_lines(m, text, px, room, ASIDE);
    s.write(&a, chalk, (x, y), px);
    s.write(&b, chalk, (x, y2), px);
}

#[cfg(test)]
#[path = "boardsheet_tests.rs"]
pub(crate) mod boardsheet_tests;
