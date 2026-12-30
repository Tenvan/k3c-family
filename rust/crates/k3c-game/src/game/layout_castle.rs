//! B-1374: Im Split-Screen zoomt eine Bildhälfte vor der eigenen Burg heraus, bis deren Spitze hineinpasst
//! (`data/look.json › splitCastle`). Das Ziel hängt nur am Abstand zur Burg, darum pumpt beim Hin- und Herreiten nichts;
//! die Gehlinie bleibt, wo sie ist, weil sich nur der Maßstab ändert. Für einen entfernten Begleiter weitet sich das Bild
//! ebenso, auch ohne Teilung (`layout_companion.rs`, B-1333): Von beiden Zielen gilt der kleinere Maßstab.

use k3c_data::look::{self, SplitCastle};

use super::companion;
use crate::view::cell::Cell;
use crate::view::frame::Frame;

/// Zoom-Faktor einer Hälfte (1 = normaler Maßstab) und die Stufe, für die er gilt.
#[derive(Clone, Debug, Default)]
pub struct Zoom {
    seen: bool,
    /// Zahl der Zellen im Fenster: Kommt oder geht eine, springt das Bild ohnehin
    cells: usize,
    stage: i64,
    seed: String,
    factor: f64,
}

/// Wie weit herausgezoomt ist: 1 bis `full_units` Abstand, 0 ab `none_units`, dazwischen weich.
pub fn nearness(s: &SplitCastle, distance: f64) -> f64 {
    let span = (s.none_units - s.full_units).max(1e-6);
    let t = ((s.none_units - distance) / span).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// Kleinster Faktor, den die Zelle `c` für eine Burg der Höhe `height` braucht (nie über 1). `c.camera.scale` ist der
/// normale Maßstab.
#[allow(clippy::cast_precision_loss)]
pub fn needed(s: &SplitCastle, c: &Cell, height: f64) -> f64 {
    let room = c.world_rect().dy() as f64;
    let want = room / (height + s.margin_units).max(1e-6);
    let floor = look::current().min_figure_px / look::MONARCH_UNITS;
    (want.max(floor) / c.camera.scale.max(1e-6)).min(1.0)
}

/// Ziel-Faktor der Zelle `c` nach der Burg ihrer Stufe und dem Abstand ihres Monarchen.
fn target(s: &SplitCastle, f: &Frame, c: &Cell) -> f64 {
    let Some(w) = f.world(c).filter(|w| !w.unfounded) else {
        return 1.0;
    };
    let world = f
        .route
        .iter()
        .find(|r| r.id == f.campaign.island)
        .map_or("", |r| r.world.as_str());
    let full = needed(s, c, s.height_units.of(world, w.hub_level));
    let x = f.monarch(c.player).map_or(w.castle.x, |m| m.x);
    1.0 + (full - 1.0) * nearness(s, (x - w.castle.x).abs())
}

/// Der Faktor eines Takts; `cut`: Das Bild beginnt neu (andere Stufe, erste Zelle), nichts gleitet.
#[derive(Clone, Copy, Debug)]
pub struct Zoomed {
    pub factor: f64,
    pub cut: bool,
}

/// Der kleinere Faktor von Burg (nur in der Hälfte) und Begleitern.
fn wanted(s: &SplitCastle, f: &Frame, c: &Cell, n: usize) -> f64 {
    let castle = if n >= 2 { target(s, f, c) } else { 1.0 };
    let reach = f.monarch(c.player).zip(f.companion_span(c));
    let helper = reach.map_or(1.0, |(m, span)| {
        companion::factor(&look::current().companion, (c, n), m.x, span)
    });
    castle.min(helper)
}

impl Zoom {
    /// Faktor dieses Takts bei `n` Zellen: Auf einer neuen Stufe gilt das Ziel sofort, sonst nähert er sich höchstens um
    /// `max_step`.
    pub fn update(&mut self, f: &Frame, c: &Cell, n: usize) -> Zoomed {
        let s = &look::current().split_castle;
        let goal = wanted(s, f, c, n);
        let index = f.seat(c.player).map_or(0, |seat| seat.stage);
        let seed = f.world(c).map_or("", |w| w.seed.as_str());
        let cut = !(self.seen && self.cells == n && self.stage == index && self.seed == seed);
        if !cut {
            self.factor += (goal - self.factor).clamp(-s.max_step, s.max_step);
        } else {
            (self.seen, self.cells, self.stage, self.factor) = (true, n, index, goal);
            self.seed.clear();
            self.seed.push_str(seed);
        }
        Zoomed {
            factor: self.factor,
            cut,
        }
    }

    /// Ohne Hälfte: Beim nächsten Mal gilt das Ziel sofort.
    pub fn forget(&mut self) {
        self.seen = false;
    }
}

#[cfg(test)]
#[path = "layout_castle_tests.rs"]
mod layout_castle_tests;
