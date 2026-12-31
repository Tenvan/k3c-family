//! Aufteilung der Tafel am Gatter (B-1433): links das Tier, daneben Name, Preis und Fähigkeit, darunter Tempo und Ausdauer als
//! Balken. Bis zum Hufeisen, dem Wert des eigenen Tiers, sind sie matt, was darüber hinausgeht, leuchtet. Maße wie in
//! `boardsheet.rs`.

use super::boardplace::size;
use super::boardsheet::{
    ASIDE, CHALK, Face, LACKING, MUST, Mark, Measure, Sheet, fit, fit_price, price_width, two_lines,
};
use crate::art::gilt::{GILT, Tones};
use crate::view::board::{Board, Steed};

/// Goldschrift der eisernen Tafel: von Weiß nach Glut.
const HOT: Tones = [0xfff2c8, 0xffd88a, 0xffb257, 0xfb8a3a, 0xef6f31, 0xd85a2c];
/// Abstand zwischen Wort und Balken, und zwischen Balken und nächstem Wort.
const GAP: f64 = 15.0;
/// Platz des Hufeisens vor seinem Wort.
const SHOE: f64 = 32.0;

/// Rechte Kante des Texts und Mitte des Zweigs der flachen Fassung.
pub(super) const RIM: f64 = 38.0;
pub(super) const FLAT_RIM: f64 = 30.0;
pub(super) const FLAT_TWIG: f64 = -21.0;

fn gold(st: &Steed) -> Tones {
    if st.iron { HOT } else { GILT }
}

/// Verteilt das Reittier `st` der Tafel `b`.
pub(super) fn steed_sheet(b: &Board, st: &Steed, flat: bool, m: Measure) -> Sheet {
    let mut s = Sheet::default();
    if flat {
        half(&mut s, b, st, m)
    } else {
        whole(&mut s, b, st, m)
    }
    s
}

/// Was unten links steht: was fehlt, dass er es schon hat oder dass der Tausch frei ist.
fn verdict<'a>(b: &'a Board, st: &'a Steed) -> (&'a str, Tones) {
    if st.owned.is_empty() {
        (&b.next.note, LACKING)
    } else {
        (&st.owned, gold(st))
    }
}

/// Allein: Die Fähigkeit trägt die Tafel, eine Zeile je Latte.
fn whole(s: &mut Sheet, b: &Board, st: &Steed, m: Measure) {
    let w = size(false).0;
    let (left, right) = (-w / 2.0 + 252.0, w / 2.0 - RIM);
    let room = right - left;
    s.stamp(Mark::Picture, (-w / 2.0 + 128.0, 210.0), (216.0, 186.0));
    let price = price_width(m, &b.next.price, 54.0);
    s.price_in(m, &b.next.price, (right - price, 59.0), 54.0, gold(st));
    let name = fit(m, Face::Title, &b.title, 58.0, room - price - 24.0, MUST);
    s.write(&b.title, (Face::Title, gold(st)), (left, 59.0), name);
    let px = fit(m, Face::Title, &b.purpose, 42.0, room, MUST);
    s.write(&b.purpose, (Face::Title, gold(st)), (left, 113.0), px);
    let words: f64 = st.gauges.iter().map(|g| m(Face::Plain, &g.label, 29.0)).sum();
    let bar = ((room - words - 2.0 * GAP - 28.0) / 2.0).min(170.0);
    let mut x = left;
    for g in &st.gauges {
        s.write(&g.label, (Face::Plain, CHALK), (x, 162.0), 29.0);
        x += m(Face::Plain, &g.label, 29.0) + GAP;
        s.gauge((g.value, g.own), (x, 152.0), bar);
        x += bar + 28.0;
    }
    let legend = right - m(Face::Plain, &st.legend, 29.0);
    s.write(&st.legend, (Face::Plain, CHALK), (legend, 208.0), 29.0);
    s.stamp(Mark::Shoe, (legend - 24.0, 198.0), (1.0, 1.0));
    let (text, tones) = verdict(b, st);
    let px = fit(m, Face::Plain, text, 30.5, legend - 64.0 - left, MUST);
    s.write(text, (Face::Plain, tones), (left, 208.0), px);
}

/// Zu zweit: Bild, Name und Fähigkeit links, Preis und Vergleich rechts vom Zweig.
fn half(s: &mut Sheet, b: &Board, st: &Steed, m: Measure) {
    let (w, h) = size(true);
    let (left, right, next) = (-w / 2.0 + 166.0, w / 2.0 - FLAT_RIM, FLAT_TWIG + 24.0);
    let room = FLAT_TWIG - 22.0 - left;
    s.stamp(Mark::Picture, (-w / 2.0 + 88.0, h - 12.0), (140.0, 114.0));
    let px = fit(m, Face::Title, &b.title, 46.0, room, MUST);
    s.write(&b.title, (Face::Title, gold(st)), (left, 48.0), px);
    let (px, a, z) = two_lines(m, &b.purpose, MUST, room, ASIDE);
    s.write(&a, (Face::Plain, CHALK), (left, 86.0), px);
    s.write(&z, (Face::Plain, CHALK), (left, 120.0), px);
    if !st.iron {
        s.stamp(Mark::Twig, (FLAT_TWIG, h - 16.0), (1.0, 1.0));
    }
    let price = fit_price(m, &b.next.price, 44.0, 0.4 * (right - next));
    let mut x = s.price_in(m, &b.next.price, (next, 48.0), price, gold(st));
    let (text, tones) = verdict(b, st);
    let px = fit(m, Face::Plain, text, MUST, right - x, ASIDE);
    if st.owned.is_empty() {
        x = right - m(Face::Plain, text, px); // mit Preis davor rechtsbündig
    }
    s.write(text, (Face::Plain, tones), (x, 47.0), px);
    let (one, two) = st.legend.split_once(' ').unwrap_or((&st.legend, ""));
    let legend = right - m(Face::Plain, one, ASIDE).max(m(Face::Plain, two, ASIDE));
    s.write(one, (Face::Plain, CHALK), (legend, 87.0), ASIDE);
    s.write(two, (Face::Plain, CHALK), (legend, 114.0), ASIDE);
    s.stamp(Mark::Shoe, (legend - 19.0, 93.0), (1.0, 1.0));
    let label = |g: &crate::view::board::Gauge| m(Face::Plain, &g.label, MUST);
    let from = next + st.gauges.iter().map(label).fold(0.0, f64::max) + GAP;
    for (g, y) in st.gauges.iter().zip([87.0, 120.0]) {
        s.write(&g.label, (Face::Plain, CHALK), (next, y), MUST);
        s.gauge((g.value, g.own), (from, y - 9.0), legend - SHOE - 16.0 - from);
    }
}

#[cfg(test)]
#[path = "boardsteed_tests.rs"]
mod boardsteed_tests;
