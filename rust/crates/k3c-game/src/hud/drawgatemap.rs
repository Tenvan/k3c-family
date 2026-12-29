//! B-1545: zeichnet die Inselkarte der Schnellreise in die Bildhälfte des Spielers, eine Zeile je Ebene.

use k3c_platform::Canvas;

use super::Hud;
use super::draw::rect_of;
use super::fonts::{Rgba, rgb, scale_of};
use super::gatemap::GateMenu;
use super::layout::Rect;
use super::texts::{Arg, tf, tr};
use crate::art::Font;
use crate::view::cell::Cell;
use k3c_sim::island::gate_travel::{GateMap, GateStop};

const PAPER: u32 = 0x00f2_e8d0;
const GOLD: u32 = 0x00f0_c060;
const DIM: u32 = 0x0080_7a6e;
const RED: u32 = 0x00e0_5040;
const INK: u32 = 0x0014_1210;

fn name<'a>(lang: &str, s: &GateStop) -> &'a str {
    let key = match (s.town, s.west) {
        (true, _) => "gate.town",
        (false, true) => "gate.west",
        (false, false) => "gate.east",
    };
    tr(lang, key)
}

fn floor(lang: &str, depth: i64) -> String {
    if depth == 0 {
        return tr(lang, "gate.surface").to_string();
    }
    tf(lang, "gate.depth", &[("n", Arg::Int(depth))])
}

/// Eine Zeile der Karte: Ort, Maß und die Portale der Ebene mit ihrem Platz in der Liste.
struct Row<'a> {
    x: f64,
    top: f64,
    w: f64,
    k: f64,
    depth: i64,
    stops: Vec<(usize, &'a GateStop)>,
}

impl Hud {
    /// Die offene Karte des Spielers der Zelle `c`.
    pub(super) fn draw_gate_map(&mut self, dst: &mut dyn Canvas, menu: &GateMenu, c: &Cell, mut f: Option<&mut Font>) {
        let Some(map) = &menu.map else { return };
        let area = rect_of(c.rect);
        let mut depths: Vec<i64> = map.stops.iter().map(|s| s.depth).collect();
        depths.dedup();
        // alle Ebenen müssen in die Bildhälfte passen
        let k = scale_of(c, self.cells as i64).min(area.h / (150.0 + 96.0 * depths.len() as f64));
        let w = (area.w - 40.0 * k).min(760.0 * k);
        let h = 130.0 * k + 96.0 * k * depths.len() as f64;
        let (x, y) = (area.x + (area.w - w) / 2.0, area.y + (area.h - h) / 2.0);
        self.paint.fill(dst, Rect { x, y, w, h }, rgb(INK, 0.86));
        self.paint.frame(dst, Rect { x, y, w, h }, 2.0 * k, rgb(GOLD, 0.8));
        let title = tr(&self.lang, "gate.title").to_string();
        let at = (x + w / 2.0, y + 16.0 * k);
        self.gate_text(dst, f.as_deref_mut(), &title, at, 34.0 * k, rgb(GOLD, 1.0));
        for (i, &depth) in depths.iter().enumerate() {
            let stops = (map.stops.iter().enumerate())
                .filter(|(_, s)| s.depth == depth)
                .collect();
            let top = y + 70.0 * k + 96.0 * k * i as f64;
            let row = Row {
                x,
                top,
                w,
                k,
                depth,
                stops,
            };
            self.gate_row(dst, f.as_deref_mut(), &row, (map, menu.cursor));
        }
        let foot = tf(&self.lang, "gate.coins", &[("n", Arg::Int(map.gold))]);
        let at = (x + w / 2.0, y + h - 36.0 * k);
        self.gate_text(dst, f, &foot, at, 20.0 * k, rgb(PAPER, 1.0));
    }

    fn gate_row(&mut self, dst: &mut dyn Canvas, mut f: Option<&mut Font>, r: &Row, (map, cursor): (&GateMap, usize)) {
        let (k, label_w) = (r.k, 150.0 * r.k);
        let alarm = r.stops.iter().any(|(_, s)| s.alarm);
        let ink = rgb(if alarm { RED } else { PAPER }, 1.0);
        let text = floor(&self.lang, r.depth);
        let at = (r.x + label_w / 2.0, r.top + 16.0 * k);
        self.gate_text(dst, f.as_deref_mut(), &text, at, 22.0 * k, ink);
        let step = (r.w - label_w - 20.0 * k) / r.stops.len().max(1) as f64;
        let mid = r.top + 28.0 * k;
        let line = Rect {
            x: r.x + label_w + step / 2.0,
            y: mid - k,
            w: step * (r.stops.len().saturating_sub(1)) as f64,
            h: 2.0 * k,
        };
        self.paint.fill(dst, line, rgb(if alarm { RED } else { DIM }, 0.7));
        for (col, &(i, s)) in r.stops.iter().enumerate() {
            let cx = r.x + label_w + step * (col as f64 + 0.5);
            self.gate_stop(dst, f.as_deref_mut(), s, (cx, mid, k), (map.gold, i == cursor));
        }
    }

    /// Ein Portal: Punkt, Name, Preis; `gold` bezahlbar, `picked` gewählt.
    fn gate_stop(
        &mut self,
        dst: &mut dyn Canvas,
        mut f: Option<&mut Font>,
        s: &GateStop,
        (cx, mid, k): (f64, f64, f64),
        (gold, picked): (i64, bool),
    ) {
        let ok = s.here || s.price <= gold;
        if picked {
            self.paint.circle(dst, cx, mid, 17.0 * k, rgb(GOLD, 1.0));
        }
        let dot = if s.here {
            GOLD
        } else if ok {
            PAPER
        } else {
            DIM
        };
        self.paint.circle(dst, cx, mid, 10.0 * k, rgb(dot, 1.0));
        let label = name(&self.lang, s).to_string();
        let clr = rgb(if ok { PAPER } else { DIM }, 1.0);
        self.gate_text(dst, f.as_deref_mut(), &label, (cx, mid + 20.0 * k), 20.0 * k, clr);
        let cost = if s.here {
            tr(&self.lang, "gate.here").to_string()
        } else {
            tf(&self.lang, "gate.price", &[("n", Arg::Int(s.price))])
        };
        let clr = rgb(if ok { GOLD } else { DIM }, 1.0);
        self.gate_text(dst, f, &cost, (cx, mid + 42.0 * k), 18.0 * k, clr);
    }

    /// Text, waagerecht um `at.0` zentriert.
    fn gate_text(&mut self, dst: &mut dyn Canvas, f: Option<&mut Font>, s: &str, at: (f64, f64), px: f64, clr: Rgba) {
        let Some(f) = f else { return };
        let (w, _) = f.measure(s, px);
        self.paint.text(dst, Some(f), s, at.0 - w / 2.0, at.1, px, clr);
    }
}
