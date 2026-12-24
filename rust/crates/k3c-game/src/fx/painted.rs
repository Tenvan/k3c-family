//! Gemalte Effekte (Entscheidung 015): In gemalten Stufen treten Blätter aus `gemalt/effekte` an die Stelle der Kreise und
//! Ringe. Staub liegt in der Farbe und nimmt das Licht der Szene an, Glühendes wird addiert und wirft ein kurzes Punktlicht.
//! Hier stehen Pinsel und feste Streuung; welches Blatt ein Ereignis zeigt, sagt `painted_leaves`, Zeichen am Boden und an
//! Figuren zeichnet `painted_marks`, Geschosse, Münzen und das Fest `painted_shots`.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::{Affine, Art, Canvas, Lamp, Paint, Rgb};
use k3c_sim::state::World;

use super::Fx;
use super::effects::{Effect, Kind, UNIT_PX};
use super::painted_bars::BAR;
use super::painted_leaves::{IDLE, Part, SPARK_SECONDS, SWING, leaves};
use super::texts::is_no_target;
use crate::art::brush::{Brush, Luck, Place, UNIT, View, WALK};
use crate::art::{Clip, Library, Painted};
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use crate::view::layer::{Drawer, Layer};

pub const GLOW: &str = "effekte/schein";
pub const SPARK: &str = "effekte/lichtfunke";
/// Zahl der Lichtfunken über einem fertigen Bau.
const SPARKS: usize = 22;
const NO_TARGET: &str = "effekte/kein-ziel";
pub const GOLD: Rgb = [1.0, 0.76, 0.36];
const FIRE: Rgb = [1.0, 0.58, 0.26];
const NIGHT_DUST: f32 = 0.45;

/// Blätter, ohne die ein Effekt unsichtbar bliebe. Fehlt eines, zeigt die Stufe alle Effekte im Papierschnitt; Zauber
/// (`spells`) prüfen ihre Blätter selbst.
pub const NEEDED: [(&str, &str); 16] = [
    (GLOW, IDLE),
    (SPARK, IDLE),
    (NO_TARGET, IDLE),
    (SWING, IDLE),
    (BAR, "rahmen"),
    ("effekte/bodenring", IDLE),
    ("effekte/funken", "schlag-1"),
    ("effekte/funken", "schlag-2"),
    ("effekte/sturz", IDLE),
    ("effekte/baustaub", IDLE),
    ("effekte/baufertig", IDLE),
    ("effekte/muenzglanz", IDLE),
    ("effekte/pfeil", IDLE),
    ("effekte/goblinpfeil", IDLE),
    ("effekte/splitter", IDLE),
    ("icons/muenze", IDLE),
];

/// Das erste fehlende Blatt der Effekte.
pub fn missing(art: &Painted) -> Option<&'static str> {
    NEEDED
        .iter()
        .find(|(id, a)| art.clip(id, a).is_none())
        .map(|(id, _)| *id)
}

/// Die gemalte Grafik der Stufe `level`, wenn sie samt allen Effekten geladen ist (`None`: Papierschnitt).
pub fn art_for(lib: &Library, level: &str) -> Option<Rc<Painted>> {
    lib.painted_level(level).filter(|a| missing(a).is_none())
}

/// Pinsel der gemalten Effekte einer Zelle für ein Bild.
pub struct Show<'a> {
    pub art: &'a Painted,
    pub b: Brush<'a>,
    pub clock: f64,
    /// Aufhellung des Staubs: nachts dunkler als am Tag, aber noch zu sehen
    pub dust: f32,
    /// Sekunden, die das Bild dem Takt der Welt nachläuft (angekündigte Flächen laufen so glatt weiter)
    pub lag: f64,
    /// Punktlichter, die Zauber in dieser Bildhälfte noch werfen dürfen
    pub lamps_left: usize,
}

/// Licht der Farbe `tint`, addiert mit der Stärke `k`.
pub fn light(tint: Rgb, k: f32) -> Paint {
    Paint {
        haze: 1.0,
        light: k,
        tint,
        ..Paint::new(Art::Color)
    }
}

/// Farbe aus 0xRRGGBB, leicht aufgehellt: Reine Palettenfarben wirken addiert zu bunt.
#[allow(clippy::cast_precision_loss)]
pub fn soft(hex: u32) -> Rgb {
    [16, 8, 0].map(|s| 0.16 + 0.84 * (hex >> s & 0xff) as f32 / 255.0)
}

/// Feste Streuung eines Effekts aus Art, Takt, Stelle und Reihenfolge.
#[allow(clippy::cast_possible_truncation)]
pub fn luck_of(e: &Effect) -> Luck {
    let (tick, spot) = ((e.start * 30.0).round() as i64, (e.x * 10.0).round() as i64);
    // Funken und Splitter eines Treffers fliegen in dieselbe Richtung
    let kind = if e.kind == Kind::Damage { Kind::Hit } else { e.kind };
    Luck::of(kind as u32 + 1, tick * 8191 + spot * 13 + i64::from(e.nth))
}

#[allow(clippy::cast_possible_truncation)]
impl<'a> Show<'a> {
    pub fn new(art: &'a Painted, dst: &'a mut dyn Canvas, c: &Cell, clock: f64) -> Show<'a> {
        let v = View::new(c);
        let dust = 1.5 + NIGHT_DUST * dst.sky().map_or(0.0, |s| s.night);
        Show {
            art,
            b: Brush { dst, v },
            clock,
            dust,
            lag: 0.0,
            lamps_left: 0,
        }
    }

    /// Punkt des Vorbilds zu Welt-x und Höhe in Units.
    pub fn at(&self, x: f64, up: f32) -> Place {
        Place::new(self.b.v.x(x), WALK - up * UNIT)
    }

    /// Leuchtendes Bild `i` eines Blatts.
    pub fn shine(&mut self, id: &str, i: i64, at: Place, tint: Rgb, k: f32) {
        if let Some(c) = self.art.clip(id, IDLE)
            && let Some(tex) = c.glow
        {
            self.b.stamp(&Clip { tex, ..*c }, i, at, &light(tint, k));
        }
    }

    /// Deckt mit der Farbebene eines Blatts ab, getönt und ohne Licht der Szene.
    pub fn cover(&mut self, id: &str, i: i64, at: Place, tint: Rgb, alpha: f32) {
        if let Some(c) = self.art.clip(id, IDLE) {
            let paint = Paint {
                tint,
                alpha,
                ..Paint::new(Art::Color)
            };
            self.b.stamp(c, i, at, &paint);
        }
    }

    /// Weicher Schein mit Halbmesser `r` in Units.
    pub fn halo(&mut self, at: Place, r: f32, tint: Rgb, k: f32) {
        self.shine(GLOW, 0, at.sized(r * UNIT / 47.0), tint, k);
    }

    /// Lichtstrich von (x0, y0) nach (x1, y1) in Punkten des Vorbilds: der Schein, in die Länge gezogen.
    pub fn streak(&mut self, (x0, y0): (f32, f32), (x1, y1): (f32, f32), wide: f32, tint: Rgb, k: f32) {
        let Some(c) = self.art.clip(GLOW, IDLE) else {
            return;
        };
        let (dx, dy, s) = (x1 - x0, y1 - y0, self.b.v.s);
        let long = dx.hypot(dy).max(1e-3);
        let (ux, uy) = (dx / long, dy / long);
        let (kx, ky) = (long * s / c.w, wide * s / c.h);
        let (mx, my) = self.b.v.at((x0 + x1) / 2.0, (y0 + y1) / 2.0);
        let (a, b, cc, d) = (ux * kx, -uy * ky, uy * kx, ux * ky);
        let tf = Affine {
            a,
            b,
            c: cc,
            d,
            tx: mx - (a * c.w + b * c.h) / 2.0,
            ty: my - (cc * c.w + d * c.h) / 2.0,
        };
        self.b.dst.paint(c.glow, c.src(0), tf, &light(tint, k));
    }

    /// Kurzes Punktlicht mit Reichweite `r` in Punkten; beleuchtet Boden und Figuren ringsum. `false` außerhalb des Bilds.
    pub fn lamp(&mut self, at: Place, r: f32, color: Rgb, k: f32) -> bool {
        let v = &self.b.v;
        if k <= 0.0 || at.x < v.left - r || at.x > v.right + r {
            return false;
        }
        let (x, y) = v.at(at.x, at.y);
        let r = r * v.s;
        self.b.dst.lamp(&Lamp { x, y, r, k, color });
        true
    }

    /// Alle Effekte: erst Staub, dann Licht darüber.
    pub fn effects(&mut self, list: &[Effect], w: &World) {
        for part in [Part::Dust, Part::Light] {
            for e in list {
                let t = self.clock - e.start;
                self.sheets(e, part, t);
                if part == Part::Light && t >= 0.0 {
                    self.special(e, w, t);
                }
            }
        }
    }

    /// Zeichnet die Blätter der Art `part` zum Effekt, `t` Sekunden nach dem Ereignis.
    fn sheets(&mut self, e: &Effect, part: Part, t: f64) {
        for l in leaves(e.kind).iter().filter(|l| l.part == part) {
            let mut luck = luck_of(e);
            let anim = luck.pick(l.anims).copied().unwrap_or(IDLE);
            let (flip, lean) = (luck.chance(0.5), luck.between(-l.lean, l.lean));
            let (size, shift) = (luck.between(0.88, 1.14), luck.between(-0.12, 0.12));
            let Some(c) = self.art.clip(l.id, anim) else {
                continue;
            };
            let i = c.at(t - l.delay);
            if t < l.delay || i >= c.frames {
                continue;
            }
            let up = l.up.unwrap_or(e.y as f32 / UNIT_PX as f32 + shift);
            let at = self.at(e.x, up).sized(l.size * size).flipped(flip).leaning(lean);
            if part == Part::Dust {
                let paint = Paint {
                    foot: (WALK, 0.6),
                    light: self.dust,
                    ..Paint::new(Art::Body)
                };
                self.b.stamp(c, i, at, &paint);
            } else if let Some(tex) = c.glow {
                // Weitere Lichter an derselben Stelle leuchten schwächer
                let k = 1.0 / (1.0 + 0.7 * e.nth as f32);
                self.b.stamp(&Clip { tex, ..*c }, i, at, &light([1.0; 3], k));
            }
        }
    }

    /// Licht, das kein Blatt allein trägt: Punktlicht, Funken über dem Bau, Schwung, Zauber, Zeichen, Münzen.
    fn special(&mut self, e: &Effect, w: &World, t: f64) {
        let p = (t / e.look.duration).clamp(0.0, 1.0) as f32;
        let up = e.y as f32 / UNIT_PX as f32;
        match e.kind {
            Kind::Hit => {
                let k = 0.3 * (1.0 - p) * (1.0 - p);
                self.lamp(self.at(e.x, up), 130.0, FIRE, k);
            }
            Kind::Built => self.finished(e, t as f32),
            Kind::Swing => self.swing(e, w, t),
            Kind::Skill => self.skill(e, p),
            Kind::NoTarget if is_no_target(&e.text) => {
                let k = 0.9 * (p * 8.0).min(1.0) * (1.0 - p);
                self.shine(NO_TARGET, 0, self.at(e.x, up + 0.35 * p).sized(1.25), [1.0; 3], k);
            }
            Kind::CoinLoss => self.coins(e, t),
            _ => {}
        }
    }

    /// Fertiger Bau: Goldfunken steigen aus dem Staub, warmes Licht fällt auf die Umgebung.
    fn finished(&mut self, e: &Effect, t: f32) {
        let warm = (t * 5.0).min(1.0) * (1.0 - t / SPARK_SECONDS as f32).max(0.0);
        self.lamp(self.at(e.x, 0.9), 230.0, GOLD, 0.34 * warm);
        let mut luck = luck_of(e);
        for n in 0..SPARKS {
            let (x, from, wait) = (luck.between(-2.4, 2.4), luck.between(0.1, 0.7), luck.between(0.0, 0.6));
            let (rise, sway, size) = (luck.between(1.3, 3.3), luck.between(0.0, 6.3), luck.between(0.9, 1.9));
            let q = (t - wait) / (SPARK_SECONDS as f32 - 0.6);
            if !(0.0..1.0).contains(&q) {
                continue;
            }
            let (sin, slow) = ((sway + t * 2.6).sin(), 1.0 - (1.0 - q) * (1.0 - q));
            let at = self.at(e.x + f64::from(x * (1.0 + 0.12 * q) + 0.14 * sin), from + rise * slow);
            let k = (q * 9.0).min(1.0) * (1.0 - q);
            self.shine(SPARK, (t * 12.0) as i64 + n as i64, at.sized(size), GOLD, k);
        }
    }

    /// Schwungbogen in Blickrichtung des Königs; im Stand schlägt die Figur selbst (`actors::gestures`).
    fn swing(&mut self, e: &Effect, w: &World, t: f64) {
        let p = w.players.iter().find(|p| p.id == e.by);
        let own = self.art.clip("figuren/monarch", "hieb").is_some();
        if own && p.is_some_and(|p| p.vx.abs() < 0.05 && p.mount.is_empty()) {
            return;
        }
        let (x, dir) = p.map_or((e.x, 1.0), |p| (p.x, if p.facing < 0 { -1.0 } else { 1.0 }));
        let at = self.at(x + 0.55 * dir, 1.9).sized(1.15).flipped(dir < 0.0);
        if let Some(c) = self.art.clip(SWING, IDLE).filter(|c| c.at(t) < c.frames) {
            self.shine(SWING, c.at(t), at, [1.0; 3], 1.0);
        }
    }
}

impl Fx {
    /// Zeichnet, was hinter die Figuren gehört (nur in gemalten Stufen). Fragt nach den Blättern wie `draw_painted`, damit
    /// beide Hälften desselben Feuers im selben Bild erscheinen.
    fn draw_behind(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        let stage = f.seat(c.player).and_then(|s| f.stage(s.stage));
        let (Some(st), Some(lib), Some(w)) = (stage, self.lib.as_ref(), f.world(c)) else {
            return;
        };
        let art = art_for(&lib.borrow(), &st.level).filter(|_| dst.can_paint());
        if let (Some(art), Some(own)) = (art, self.stage(st.index)) {
            let mut s = Show::new(&art, dst, c, self.time.at(f.clock));
            s.lag = self.lag(f);
            s.burning_ground(w);
            s.slams_behind(&own.slams, own.no_flash);
            s.spells_behind(&own.spells, w);
        }
    }

    /// Zeichnet die Effekte der Zelle gemalt; `false` = Papierschnitt.
    pub(super) fn draw_painted(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) -> bool {
        let stage = f.seat(c.player).and_then(|s| f.stage(s.stage));
        let (Some(st), Some(lib)) = (stage, self.lib.as_ref()) else {
            return false;
        };
        let Some(w) = st.world.as_deref() else {
            return false;
        };
        let art = art_for(&lib.borrow(), &st.level).filter(|_| dst.can_paint());
        let Some(art) = art else {
            return false;
        };
        let own = self.stage(st.index);
        let now = self.time.at(f.clock);
        let mut s = Show::new(&art, dst, c, now);
        s.lag = self.lag(f);
        s.festival(w);
        if !self.behind {
            s.burning_ground(w);
            if let Some(o) = own {
                s.slams_behind(&o.slams, o.no_flash);
            }
        }
        s.warn(w);
        if let Some(o) = own {
            s.marks((&o.marks, w), true, o.no_flash);
        }
        s.shots(w, own.map(|o| &o.flights));
        if let Some(o) = own {
            s.spells(&o.spells, w, self.behind);
            s.fire_lamps(w);
            s.front_flames(w);
            s.slams_front(&o.slams, o.no_flash);
            s.effects(&o.effects, w);
            s.marks((&o.marks, w), false, o.no_flash);
            let texts = o
                .effects
                .iter()
                .filter(|e| e.kind == Kind::NoTarget && !is_no_target(&e.text));
            let k = super::scale_of(c, self.cells);
            for e in texts {
                let p = (now - e.start) / e.look.duration;
                let mut l = lib.borrow_mut();
                self.paint.borrow_mut().rising(dst, e, Some(&mut l.font), c, p, k * 0.8);
            }
        }
        true
    }
}

/// Zweiter Zeichner derselben Effekte, hinter den Figuren: die Flammen des letzten Gefechts.
pub struct Behind(Rc<RefCell<Fx>>);

impl Behind {
    pub fn new(fx: &Rc<RefCell<Fx>>) -> Behind {
        fx.borrow_mut().behind = true;
        Behind(Rc::clone(fx))
    }
}

impl Drawer for Behind {
    /// Nach den Bauten: `fx` meldet sich hinter `props` an.
    fn layer(&self) -> Layer {
        Layer::BUILDINGS
    }

    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        self.0.borrow().draw_behind(dst, f, c);
    }
}

#[cfg(test)]
#[path = "painted_tests.rs"]
mod painted_tests;
