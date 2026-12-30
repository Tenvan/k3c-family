//! Zeichnen der Tafel (B-1432): Mast, Querholz und Tuch (`Cloth`), darauf der Inhalt von `Board` mit `Pen`. Das Tuch rollt
//! aus dem Schild auf; jede Zeile erscheint, sobald es sie freigibt. Zwei Fassungen: allein mit großem Bild, zu zweit flach.

use k3c_platform::{Canvas, Rect as PRect};

use super::Hud;
use super::boardart::{BoardArt, Wide};
use super::boardplace::{Pose, Spot, UNDER_POLE, ramp, size};
use super::boardsheet::{Face, Mark, Sheet, Stamp};
use super::layout::Rect;
use super::paint::{Painter, Z_BOX, Z_CONTENT};
use super::state::SeatState;
use crate::art::gilt::{self, Tones};
use crate::art::{Clip, Font};

/// Farbe des Seils vom Knauf zu den Enden des Querholzes.
const ROPE: [f32; 4] = [0.79, 0.64, 0.36, 1.0];
/// Länge der gemalten Balkenteile.
const BAR: f64 = 160.0;
/// So weit (Punkte) reichen die Enden eines breiten Teils nach innen; nur dazwischen wird es gedehnt.
const CAP: f64 = 40.0;
/// Oberlänge der Schriften als Anteil ihrer Größe.
const ASCENT: f64 = 0.945;

/// Das aufgehängte Tuch und wohin man darauf zeichnet.
pub(super) struct Cloth<'a> {
    pub dst: &'a mut dyn Canvas,
    pub at: Spot,
    pose: Pose,
    /// Fortschritt und Deckkraft
    t: f64,
}

impl<'a> Cloth<'a> {
    pub fn new(dst: &'a mut dyn Canvas, at: Spot, t: f64) -> Cloth<'a> {
        Cloth {
            dst,
            at,
            pose: Pose::at(t),
            t,
        }
    }

    /// Achse des Querholzes gerade jetzt.
    fn pole_y(&self) -> f64 {
        self.at.foot + (self.at.y - self.at.foot) * self.pose.up
    }

    /// Fenster-x des Punkts `x` auf dem Tuch.
    fn sx(&self, x: f64) -> f64 {
        self.at.mast + (self.at.x + x * self.at.k - self.at.mast) * self.pose.wide
    }

    /// Fenster-y des Punkts `y` unter der Oberkante des Tuchs.
    fn sy(&self, y: f64) -> f64 {
        self.pole_y() + (UNDER_POLE + y) * self.at.k
    }

    /// Wie weit die Zeile, die bei `y` endet, schon ausgerollt ist (0 … 1).
    fn seen(&self, y: f64) -> f64 {
        let (_, h) = size(self.at.flat);
        let wide = ramp(0.97, 1.0, self.pose.wide);
        wide * ramp(0.0, 14.0, self.pose.down * h - y)
    }

    /// Legt ein Teil mit seinem Fußpunkt auf (x, y) im Fenster, `wide` quer und `high` hoch gestreckt.
    fn lay(&mut self, c: &Clip, at: (f64, f64), stretch: (f64, f64), layer: u32, a: f64) {
        let s = self.at.k / f64::from(c.density);
        self.part(c, at, (s * stretch.0, s * stretch.1), c.h, layer, a);
    }

    /// Wie `lay`, nur die obersten `rows` Zeilen des Blatts; `s` = Pixel je gemaltem Punkt.
    fn part(&mut self, c: &Clip, at: (f64, f64), s: (f64, f64), rows: f32, layer: u32, a: f64) {
        let rows = rows.clamp(0.0, c.h);
        let x = at.0 - f64::from(c.foot.0) * s.0;
        let to = (x, x + f64::from(c.w) * s.0);
        self.columns(c, (0.0, f64::from(c.w)), to, (at.1, s.1), rows, (layer, a));
    }

    /// Die Spalten `from` des Blatts (oberste `rows` Zeilen) auf die Fenster-x `to`; der Fußpunkt liegt auf `y`.
    fn columns(
        &mut self,
        c: &Clip,
        from: (f64, f64),
        to: (f64, f64),
        (y, sy): (f64, f64),
        rows: f32,
        (layer, a): (u32, f64),
    ) {
        if a <= 0.0 || rows <= 0.0 {
            return;
        }
        let mut src = c.src(0);
        (src.x, src.w, src.h) = (src.x + from.0 as f32, (from.1 - from.0) as f32, rows);
        let to = PRect::new(
            to.0 as f32,
            (y - f64::from(c.foot.1) * sy) as f32,
            (to.1 - to.0) as f32,
            (f64::from(rows) * sy) as f32,
        );
        self.dst.layer(layer);
        self.dst.sprite(c.tex, src, to, [1.0, 1.0, 1.0, a.min(1.0) as f32]);
    }

    /// Ein breites Teil mit seiner Mitte auf (x, y), auf die Breite der Tafel gebracht: Die Enden behalten ihr Maß, nur die
    /// Mitte wird gedehnt oder gestaucht. `high` streckt es hoch.
    fn spread(&mut self, p: &Wide, (x, y): (f64, f64), high: f64, rows: f32) {
        let (c, d, k) = (&p.clip, f64::from(p.clip.density), self.at.k);
        let (w, _) = size(self.at.flat);
        let (mid, end, s) = (f64::from(c.foot.0), f64::from(c.w), k / d * self.pose.wide);
        let (cut, goal) = ((p.made / 2.0 - CAP) * d, (w / 2.0 - CAP) * k * self.pose.wide);
        let (l, r) = (mid - cut, mid + cut);
        let row = (y, k / d * high);
        let rows = rows.clamp(0.0, c.h);
        for (from, to) in [
            ((0.0, l), (x - goal - l * s, x - goal)),
            ((l, r), (x - goal, x + goal)),
            ((r, end), (x + goal, x + goal + (end - r) * s)),
        ] {
            self.columns(c, from, to, row, rows, (Z_BOX, 1.0));
        }
    }

    /// Mast, Tuch, Rolle und Querholz.
    pub fn hang(&mut self, p: &mut Painter, art: &BoardArt) {
        let (k, y, pose, flat) = (self.at.k, self.pole_y(), self.pose, self.at.flat);
        let (mast, x, (w, h)) = (self.at.mast, self.sx(0.0), size(flat));
        let down = h * pose.down;
        let shadow = Rect::new(self.sx(-w / 2.0), y, w * k * pose.wide, down * k);
        p.shade_near(self.dst, shadow, 0.55 * ramp(0.2, 0.8, self.t));
        if let Some(c) = &art.mast {
            let rows = f64::from(c.foot.1) + (self.at.foot - y) / k * f64::from(c.density);
            let s = k / f64::from(c.density);
            self.part(c, (mast, y), (s, s), rows as f32, Z_BOX, 1.0);
        }
        let whole = pose.down > 0.995;
        if let Some(c) = &art.cloth {
            let (all, d) = (&c.clip, f64::from(c.clip.density));
            let rows = if whole { all.h } else { all.foot.1 + (down * d) as f32 };
            let top = y + UNDER_POLE * k;
            if down > 1.0 {
                self.spread(c, (x, top), 1.0, rows);
            }
        }
        if let Some(c) = art.roll.as_ref().filter(|_| !whole) {
            let r = 5.0 + 13.0 * (1.0 - pose.down).sqrt();
            let at = (x, y + (UNDER_POLE + down) * k);
            self.spread(c, at, r / 12.0, c.clip.h);
        }
        if !flat && art.loop_.is_some() {
            self.rope(w, y);
        }
        if let Some(c) = &art.pole {
            self.spread(c, (x, y), 1.0, c.clip.h);
        }
        if flat {
            self.sleeve(art);
            return;
        }
        if let Some(c) = &art.loop_ {
            for end in [-1.0, 1.0] {
                let at = (self.sx(end * (w / 2.0 + 8.0)), y);
                self.lay(c, at, (pose.wide, 1.0), Z_BOX, 1.0);
            }
        }
        if let Some(c) = &art.finial {
            self.lay(c, (mast, y), (1.0, 1.0), Z_BOX, 1.0);
        }
        self.sleeve(art);
    }

    /// Seil vom Knauf zu beiden Enden des Querholzes.
    fn rope(&mut self, w: f64, y: f64) {
        let (k, from) = (self.at.k, (self.at.mast, y - 22.0 * self.at.k));
        self.dst.layer(Z_BOX);
        for end in [-1.0, 1.0] {
            let to = (self.sx(end * (w / 2.0 + 8.0)), y - 4.0 * k);
            for (off, thick, clr) in [(1.0, 3.4, [0.1, 0.08, 0.06, 0.6]), (0.0, 2.0, ROPE)] {
                let (a, b) = (off * k, (thick * k) as f32);
                self.dst.stroke_line(
                    from.0 as f32,
                    (from.1 + a) as f32,
                    to.0 as f32,
                    (to.1 + a) as f32,
                    b,
                    clr,
                );
            }
        }
    }

    /// Hülse, mit der der Mast auf dem Schild sitzt.
    fn sleeve(&mut self, art: &BoardArt) {
        if let Some(c) = &art.sleeve {
            let at = (self.at.mast, self.at.foot);
            self.lay(c, at, (1.0, 1.0), Z_BOX, ramp(0.0, 0.12, self.t));
        }
    }

    /// Ein Bild auf dem Tuch: im Raum über (x, y) mittig, höchstens `room` breit und hoch, dahinter warmes Licht.
    pub fn picture(&mut self, p: &mut Painter, c: &Clip, at: (f64, f64), room: (f64, f64)) {
        let a = self.seen(at.1 - 0.5 * room.1);
        let (w, h) = (f64::from(c.w), f64::from(c.foot.1));
        let fit = (room.0 / w).min(room.1 / h);
        let lift = 0.5 * (room.1 - h * fit);
        let (x, y, k) = (self.sx(at.0), self.sy(at.1 - lift), self.at.k);
        p.glow(
            self.dst,
            (x, y - 0.5 * h * fit * k),
            0.62 * room.1 * k,
            0xf2ad5c,
            0.34 * a,
        );
        // Mittig nach dem Bild, nicht nach dem Fußpunkt
        let off = (f64::from(c.foot.0) - w / 2.0) * fit * k;
        self.part(c, (x + off, y), (fit * k, fit * k), c.h, Z_CONTENT, a);
    }

    /// Ein Zeichen, `px` groß und mit seiner Mitte bei `at`.
    fn icon(&mut self, c: &Clip, at: (f64, f64), px: f64) {
        let (w, h) = (f64::from(c.w), f64::from(c.h));
        let s = px / w.max(h) * self.at.k;
        let (x, y, a) = (self.sx(at.0), self.sy(at.1), self.seen(at.1));
        let foot = (f64::from(c.foot.0) - w / 2.0, f64::from(c.foot.1) - h / 2.0);
        self.part(c, (x + foot.0 * s, y + foot.1 * s), (s, s), c.h, Z_CONTENT, a);
    }

    /// Ein Teil des Blatts der Tafel am Punkt (x, y), `scale`-fach.
    pub fn stamp(&mut self, c: &Clip, at: (f64, f64), scale: f64) {
        let (a, x, y) = (self.seen(at.1), self.sx(at.0), self.sy(at.1));
        self.lay(c, (x, y), (scale, scale), Z_CONTENT, a);
    }

    /// Balken der Länge `long` ab `at`: Rinne, matt bis zum eigenen Wert, was darüber hinausgeht, leuchtet.
    fn bar(&mut self, art: &BoardArt, (value, own): (f64, f64), at: (f64, f64), long: f64) {
        let parts = [
            (art.trough, 0.0, 1.0),
            (art.strap, 0.0, value.min(own)),
            (art.shine, own, value),
        ];
        for (c, from, to) in parts {
            if let Some(c) = c.filter(|_| to > from) {
                self.slice(&c, (from, to), at, long);
            }
        }
    }

    /// Das Stück `from` bis `to` (Anteile der Länge) eines Balkenteils; ganz am Rand samt seiner Kante.
    fn slice(&mut self, c: &Clip, (from, to): (f64, f64), at: (f64, f64), long: f64) {
        let (d, mid, a) = (f64::from(c.density), f64::from(c.foot.0), self.seen(at.1));
        if a <= 0.0 {
            return;
        }
        let col = |v: f64| mid + (v - 0.5) * BAR * d;
        let x0 = if from <= 0.0 { 0.0 } else { col(from) };
        let x1 = if to >= 1.0 { f64::from(c.w) } else { col(to) };
        let (s, sy) = (long / BAR / d * self.at.k * self.pose.wide, self.at.k / d);
        let (x, y) = (self.sx(at.0 + 0.5 * long), self.sy(at.1));
        let to = (x + (x0 - mid) * s, x + (x1 - mid) * s);
        self.columns(c, (x0, x1), to, (y, sy), c.h, (Z_CONTENT, a));
    }

    /// Text mit Grundlinie `at.1`.
    fn text(&mut self, f: Option<&mut Font>, tones: Tones, s: &str, at: (f64, f64), px: f64) {
        let (k, a) = (self.at.k, self.seen(at.1));
        let Some(f) = f.filter(|_| a > 0.0) else {
            return;
        };
        let (x, y) = (self.sx(at.0), self.sy(at.1) - ASCENT * px * k);
        self.dst.layer(Z_CONTENT);
        gilt::draw(self.dst, f, tones, s, (x.round(), y.round()), px * k, a);
    }

    /// Alles, was auf dem Tuch steht.
    pub fn fill(&mut self, p: &mut Painter, s: &Sheet, art: &BoardArt, (f, title): Fonts) {
        for Stamp { mark, at, size } in &s.stamps {
            if let Mark::Bar(value, own) = *mark {
                self.bar(art, (value, own), *at, size.0);
                continue;
            }
            let clip = match *mark {
                Mark::Merlon(i, true) => art.reached.get(i).copied().flatten(),
                Mark::Merlon(_, false) => art.ahead,
                Mark::Twig => art.twig,
                Mark::Good(res) => art.of(res),
                Mark::Picture => art.picture,
                Mark::Shoe => art.shoe,
                Mark::Bar(..) => None,
            };
            let Some(c) = clip else { continue };
            match mark {
                Mark::Good(_) => self.icon(&c, *at, size.0),
                Mark::Picture => self.picture(p, &c, *at, *size),
                _ => self.stamp(&c, *at, size.0),
            }
        }
        let (mut f, mut title) = (f, title);
        for w in &s.words {
            let font = match w.face {
                Face::Title => title.as_deref_mut(),
                Face::Plain => f.as_deref_mut(),
            };
            self.text(font, w.tones, &w.text, w.at, w.px);
        }
    }
}

/// Textschrift und Titelschrift.
type Fonts<'a> = (Option<&'a mut Font>, Option<&'a mut Font>);

impl Hud {
    /// Zeichnet die Tafel des Spielers, solange sie offen ist oder klappt.
    pub(super) fn draw_board(
        &mut self,
        dst: &mut dyn Canvas,
        st: &mut SeatState,
        at: Spot,
        art: &BoardArt,
        fonts: Fonts,
    ) {
        let t = st.board.at(st.lean.lag(self.now));
        if t <= 0.0 {
            return;
        }
        let measure = |face: Face, s: &str, px: f64| {
            let f = match face {
                Face::Title => fonts.1.as_deref(),
                Face::Plain => fonts.0.as_deref(),
            };
            f.map_or(0.0, |f| f.measure(s, px).0)
        };
        let sheet = st.board.sheet(at.flat, &measure);
        let mut cloth = Cloth::new(dst, at, t);
        cloth.hang(&mut self.paint, art);
        cloth.fill(&mut self.paint, sheet, art, fonts);
    }
}
