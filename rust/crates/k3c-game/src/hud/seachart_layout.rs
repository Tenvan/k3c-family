//! Rechenregel der gemalten Seekarte (B-1382, NW8.3), 1:1 aus `tools/paint/assets/seachart/layout.ts`: Plätze für
//! beliebig viele Inseln, Grenzen, Wege und Fahrt; die Kamera rechnet `seachart_camera.rs`. Einheit ist ein Bildpunkt
//! bei 1080p, x wächst nach rechts ohne Ende. Die Werte stehen in data/painted-scenes/sea-chart.json. Reine Logik ohne
//! Zeichnen; die Listen füllen Puffer des Aufrufers, je Bild wird nichts belegt.
//!
//! Namen gegenüber layout.ts: `platziere` = `place`, `grenzen` = `bounds`, `wege` = `links`, `weg` = `link_curve`,
//! `punktauf` = `point_on`, `reise` = `crossing`, `fahrtverlauf` = `course`.

use k3c_data::scenes_sea::{Layout, RouteRule, VoyageRule};

/// Platz einer Insel: Fußpunkt, Größe, Spalte und Etappe (ab 0).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Place {
    pub x: f64,
    pub y: f64,
    pub s: f64,
    pub column: usize,
    pub stage: usize,
}

/// Kubische Bézierkurve.
pub type Curve = [[f64; 2]; 4];

/// Ob (x, y) auf der Insel am Platz `p` liegt: Uferellipse und Gipfeldreieck zum Umriss [Ufer x, Ufer y, Gipfel].
pub fn on_isle(p: &Place, x: f64, y: f64, [rx, ry, high]: [f64; 3]) -> bool {
    let h = (p.y - y) / (high * p.s);
    let (u, v) = ((x - p.x) / (rx * p.s), (y - p.y) / (ry * p.s));
    u * u + v * v < 1.0 || ((0.0..1.0).contains(&h) && u.abs() < 0.9 * (1.0 - h))
}

/// Bühne der Fahrt: nur Start (x = 0) und Ziel (x = ±`length`); `camera` = linker Bildrand am Anfang und am Ende,
/// `heading` = 1 nach rechts, -1 nach links.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Crossing {
    pub heading: f64,
    pub start: Place,
    pub goal: Place,
    pub curve: Curve,
    pub camera: [f64; 2],
}

impl Crossing {
    /// Linker Bildrand beim Verlauf `u` (`course`): derselbe Verlauf wie das Schiff, darum bleibt es im Bild.
    pub fn camera_at(&self, u: f64) -> f64 {
        self.camera[0] + (self.camera[1] - self.camera[0]) * u
    }
}

/// Plätze aller Inseln nach `out`; `counts[e]` = Zahl der Inseln in Etappe e, Reihenfolge wie auf der Reise.
pub fn place(rule: &Layout, counts: &[usize], out: &mut Vec<Place>) {
    out.clear();
    if rule.columns.is_empty() || rule.per_column == 0 {
        return;
    }
    let (mut column, mut x, mut before) = (0, 0.0, 0);
    for (stage, &count) in counts.iter().enumerate() {
        let mut rest = count;
        while rest > 0 {
            let here = rest.min(rule.per_column);
            let pattern = &rule.columns[column % rule.columns.len()];
            if column > 0 {
                let advance = match here + before {
                    2 => rule.advance.single,
                    3 => rule.advance.mixed,
                    _ => rule.advance.pair,
                };
                x += advance + pattern.shift;
            }
            let both = [pattern.upper, pattern.lower];
            let spots: &[[f64; 3]] = if here == 1 {
                std::slice::from_ref(&pattern.single)
            } else {
                &both
            };
            out.extend(spots.iter().map(|&[dx, y, s]| Place {
                x: x + dx,
                y,
                s,
                column,
                stage,
            }));
            before = here;
            rest -= here;
            column += 1;
        }
    }
}

/// Linker und rechter Rand des Meers um alle Inseln; ohne Inseln [0, 0].
pub fn bounds(rule: &Layout, places: &[Place]) -> [f64; 2] {
    if places.is_empty() {
        return [0.0, 0.0];
    }
    let left = places
        .iter()
        .map(|q| q.x - rule.reach * q.s)
        .fold(f64::INFINITY, f64::min);
    let right = places
        .iter()
        .map(|q| q.x + rule.reach * q.s)
        .fold(f64::NEG_INFINITY, f64::max);
    [left - rule.edge, right + rule.edge]
}

/// Wege zwischen benachbarten Spalten nach `out`, als Paare von Platznummern: eins zu eins, bei verschieden vielen
/// fächern sie auf. `places` stehen nach Spalten geordnet, wie `place` sie liefert.
pub fn links(places: &[Place], out: &mut Vec<(usize, usize)>) {
    out.clear();
    let mut before = 0..0;
    let mut first = 0;
    for column in places.chunk_by(|a, b| a.column == b.column) {
        let here = first..first + column.len();
        if !before.is_empty() {
            for i in 0..before.len().max(here.len()) {
                let a = before.start + i.min(before.len() - 1);
                out.push((a, here.start + i.min(here.len() - 1)));
            }
        }
        first = here.end;
        before = here;
    }
}

/// Weg von Insel `a` nach rechts zu Insel `b`: Kurve von Rand zu Rand, abwechselnd nach oben und unten gebogen.
pub fn link_curve(rule: &RouteRule, a: &Place, b: &Place) -> Curve {
    let side = if a.column % 2 == 1 { -1.0 } else { 1.0 };
    let w = ((b.y - a.y) * rule.flat).atan2(b.x - a.x);
    let (out_w, in_w) = (w + side * rule.turn, w - side * rule.turn);
    let [rx, ry] = rule.rim;
    let p = [a.x + out_w.cos() * rx * a.s, a.y + out_w.sin() * ry * a.s];
    let q = [b.x - in_w.cos() * rx * b.s, b.y - in_w.sin() * ry * b.s];
    let (dx, dy) = (q[0] - p[0], q[1] - p[1]);
    let length = dx.hypot(dy);
    let length = if length > 0.0 { length } else { 1.0 };
    let k = side * rule.bend_max.min(length * rule.bend);
    let (nx, ny) = ((-dy / length) * k, (dx / length) * k);
    let pull = rule.pull;
    [
        p,
        [p[0] + dx * pull + nx, p[1] + dy * pull + ny],
        [q[0] - dx * pull + nx, q[1] - dy * pull + ny],
        q,
    ]
}

/// Punkt der Kurve bei `t` (0 … 1).
pub fn point_on(curve: &Curve, t: f64) -> [f64; 2] {
    let u = 1.0 - t;
    let g = [u * u * u, 3.0 * u * u * t, 3.0 * u * t * t, t * t * t];
    [0, 1].map(|c| g[0] * curve[0][c] + g[1] * curve[1][c] + g[2] * curve[2][c] + g[3] * curve[3][c])
}

/// Bühne der Fahrt von Platz `from` nach `to` im Bild der Breite `width`; Höhe und Größe behalten beide. `None`, wenn
/// einer der Plätze fehlt.
pub fn crossing(rule: &VoyageRule, places: &[Place], from: usize, to: usize, width: f64) -> Option<Crossing> {
    let (a, b) = (*places.get(from)?, *places.get(to)?);
    let heading = if to > from { 1.0 } else { -1.0 };
    let start = Place { x: 0.0, ..a };
    let goal = Place {
        x: heading * rule.length,
        ..b
    };
    let x0 = heading * rule.rim * a.s;
    let x1 = goal.x - heading * rule.rim * b.s;
    let pull = (x1 - x0) * rule.pull;
    let (y0, y1) = (a.y + 60.0 * a.s, b.y + 60.0 * b.s);
    let camera = if heading > 0.0 {
        [-width * rule.start, goal.x - width * rule.end]
    } else {
        [-width * (1.0 - rule.start), goal.x - width * (1.0 - rule.end)]
    };
    let curve = [[x0, y0], [x0 + pull, rule.dip], [x1 - pull, rule.dip], [x1, y1]];
    Some(Crossing {
        heading,
        start,
        goal,
        curve,
        camera,
    })
}

/// Weicher Verlauf der Fahrt 0 … 1 zum Zeitanteil `t`; Schiff und Kamera nutzen denselben.
pub fn course(t: f64) -> f64 {
    let u = t.clamp(0.0, 1.0);
    u * u * u * (u * (u * 6.0 - 15.0) + 10.0)
}
