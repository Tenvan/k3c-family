//! Gemalter Look der Entwickler-Anzeigen (B-1399): eine Tafel als Liste von Teilen (`Sheet`), die erst gerechnet und
//! dann gezeichnet wird, damit Tests Lage und Größe prüfen. Farben aus `art::gilt` und `art::ink`, Tasten aus den Blättern der
//! Anzeige (`anzeige/taste`, `anzeige/taste-pad`); fehlen sie, steht eine einfache Kappe.

use k3c_platform::{Affine, Canvas, Rect as PRect};

use crate::art::gilt::{self, EMBER, GILT, SILVER, Tones};
use crate::art::ink::{BLACK, INK, Rgba, rgb, straight};
use crate::art::{Clip, Font, LINE_SPACING, Painted, scale_alpha};

/// Deckkraft der Tafel: Das Spiel dahinter bleibt zu ahnen.
const PLATE_ALPHA: f64 = 0.82;
/// Höhe der Blätter in Einheiten: runde Taste und Goldplatte, dazu halbe Breite und Ende der Goldplatte (`hud`).
const ROUND_UNITS: f64 = 46.0;
const CAP_UNITS: f64 = 42.0;
const CAP_CUT: (f64, f64) = (40.0, 16.0);
/// Beschriftung einer Kappe und ihr Rand je Seite als Anteil der Höhe.
const CAP_LABEL: f64 = 0.62;
const CAP_SIDE: f64 = 0.36;

/// Area ist ein Rechteck in Bildpunkten.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Area {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

impl Area {
    fn rect(self) -> PRect {
        PRect::new(self.x as f32, self.y as f32, self.w as f32, self.h as f32)
    }

    /// Ob `o` ganz in `self` liegt (halber Bildpunkt Spiel).
    pub fn holds(&self, o: Area) -> bool {
        o.x >= self.x - 0.5
            && o.y >= self.y - 0.5
            && o.x + o.w <= self.x + self.w + 0.5
            && o.y + o.h <= self.y + self.h + 0.5
    }
}

/// Tone ist die Farbe eines Textes.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Tone {
    Ink,
    Dim,
    Bad,
    /// Überschrift und Gewähltes: Gold mit Verlauf, in der Titelschrift
    Gold,
}

/// Round ist eine runde gemalte Controller-Taste.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Round {
    A,
    B,
    Up,
    Down,
    Left,
    Right,
}

const ROUND: [(Round, &str, &str, &str); 6] = [
    (Round::A, "anzeige/taste", "a", "A"),
    (Round::B, "anzeige/taste-pad", "b", "B"),
    (Round::Up, "anzeige/taste", "oben", "↑"),
    (Round::Down, "anzeige/taste-pad", "unten", "↓"),
    (Round::Left, "anzeige/taste-pad", "links", "←"),
    (Round::Right, "anzeige/taste-pad", "rechts", "→"),
];

/// Item ist ein Teil einer Tafel.
#[derive(Clone, Debug, PartialEq)]
pub enum Item {
    Text {
        text: String,
        x: f64,
        y: f64,
        px: f64,
        tone: Tone,
    },
    /// Goldplatte einer Taste der Tastatur, links bei `x`, mittig bei `mid`
    Cap { label: String, x: f64, mid: f64, h: f64 },
    /// runde Controller-Taste
    Key { key: Round, x: f64, mid: f64, h: f64 },
    /// Krone vor dem Gewählten, Mitte unten bei `(x, y)`
    Crown { x: f64, y: f64, w: f64 },
}

/// Fonts sind die Schriften eines Zeichendurchlaufs (`None`: ohne Grafik-Bibliothek).
pub struct Fonts<'a> {
    pub text: Option<&'a mut Font>,
    pub title: Option<&'a mut Font>,
}

/// Measure liefert Breite und Höhe eines Textes: `(text, px, titelschrift)`.
pub type Measure<'a> = &'a dyn Fn(&str, f64, bool) -> (f64, f64);

/// measure_with misst mit den Schriften, ohne sie aus festen Maßen (halbe Schriftgröße je Zeichen).
pub fn measure_with<'a>(
    text: Option<&'a Font>,
    title: Option<&'a Font>,
) -> impl Fn(&str, f64, bool) -> (f64, f64) + 'a {
    move |s, px, big| match if big { title } else { text } {
        Some(f) => f.measure(s, px),
        None => (s.chars().count() as f64 * px * 0.5, px * LINE_SPACING),
    }
}

/// cap_width ist die Breite der Goldplatte der Höhe `h` um die Beschriftung `label`.
pub fn cap_width(m: Measure, label: &str, h: f64) -> f64 {
    (m(label, CAP_LABEL * h, false).0 + 2.0 * CAP_SIDE * h).max(1.1 * h)
}

impl Item {
    /// bounds ist der Platz des Teils.
    pub fn bounds(&self, m: Measure) -> Area {
        match self {
            Item::Text { text, x, y, px, tone } => {
                let (w, h) = m(text, *px, *tone == Tone::Gold);
                Area { x: *x, y: *y, w, h }
            }
            Item::Cap { label, x, mid, h } => Area {
                x: *x,
                y: mid - h / 2.0,
                w: cap_width(m, label, *h),
                h: *h,
            },
            Item::Key { x, mid, h, .. } => Area {
                x: *x,
                y: mid - h / 2.0,
                w: *h,
                h: *h,
            },
            Item::Crown { x, y, w } => Area {
                x: x - w / 2.0,
                y: y - 0.8 * w,
                w: *w,
                h: 0.8 * w,
            },
        }
    }
}

/// Sheet ist eine fertig gerechnete Tafel.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Sheet {
    pub plate: Area,
    /// Goldlinien `(von x, bis x, y)`
    pub rules: Vec<(f64, f64, f64)>,
    /// Hinterlegung der gewählten Zeile
    pub mark: Option<Area>,
    pub items: Vec<Item>,
}

impl Sheet {
    pub fn text(&mut self, text: impl Into<String>, (x, y): (f64, f64), px: f64, tone: Tone) {
        let text = text.into();
        self.items.push(Item::Text { text, x, y, px, tone });
    }

    /// draw zeichnet die Tafel: Grund, Goldrand, Linien, Marke und Teile.
    pub fn draw(&self, dst: &mut dyn Canvas, fonts: &mut Fonts, art: Option<&Painted>) {
        plate(dst, self.plate);
        if let Some(a) = self.mark {
            dst.rect(a.rect(), straight(rgb(GILT[5], 0.3)));
        }
        for &(from, to, y) in &self.rules {
            gilt::rule(dst, (from, to), y, 1.5, (false, true), 1.0);
        }
        for item in &self.items {
            draw_item(dst, fonts, art, item);
        }
    }
}

/// plate zeichnet den dunklen Grund mit feinem Goldrand (wie die Rückfrage der Menüs).
fn plate(dst: &mut dyn Canvas, a: Area) {
    let gold = straight(rgb(GILT[4], 0.9));
    let edge = Area {
        x: a.x - 1.5,
        y: a.y - 1.5,
        w: a.w + 3.0,
        h: a.h + 3.0,
    };
    dst.rect(a.rect(), straight(scale_alpha(BLACK, PLATE_ALPHA)));
    for side in [
        Area { h: 1.5, ..edge },
        Area {
            y: a.y + a.h,
            h: 1.5,
            ..edge
        },
        Area { w: 1.5, ..edge },
        Area {
            x: a.x + a.w,
            w: 1.5,
            ..edge
        },
    ] {
        dst.rect(side.rect(), gold);
    }
}

fn gold_text(dst: &mut dyn Canvas, f: Option<&mut Font>, s: &str, at: (f64, f64), px: f64, tones: Tones) {
    if let Some(f) = f {
        gilt::draw(dst, f, tones, s, at, px, 1.0);
    }
}

fn tone_color(tone: Tone) -> Rgba {
    match tone {
        Tone::Ink => INK,
        Tone::Dim => rgb(SILVER[3], 1.0),
        Tone::Bad => rgb(EMBER[2], 1.0),
        Tone::Gold => rgb(GILT[2], 1.0),
    }
}

fn draw_item(dst: &mut dyn Canvas, fonts: &mut Fonts, art: Option<&Painted>, item: &Item) {
    match item {
        Item::Text {
            text,
            x,
            y,
            px,
            tone: Tone::Gold,
        } => gold_text(dst, fonts.title.as_deref_mut(), text, (*x, *y), *px, GILT),
        Item::Text { text, x, y, px, tone } => {
            if let Some(f) = fonts.text.as_deref_mut() {
                f.draw(dst, text, *x, *y, *px, tone_color(*tone));
            }
        }
        Item::Cap { label, x, mid, h } => draw_cap(dst, fonts, art, label, (*x, *mid), *h),
        Item::Key { key, x, mid, h } => {
            let Some((_, id, anim, sign)) = ROUND.iter().find(|r| r.0 == *key) else {
                return;
            };
            match art.and_then(|p| p.clip(id, anim)) {
                Some(c) => draw_round(dst, c, (x + h / 2.0, *mid), h / ROUND_UNITS),
                None => draw_cap(dst, fonts, None, sign, (*x, *mid), *h),
            }
        }
        Item::Crown { x, y, w } => gilt::crown(dst, *x, *y, *w, 1.0),
    }
}

/// Runde Taste mit dem Fußpunkt bei `at`, `k` Bildpunkte je Einheit.
fn draw_round(dst: &mut dyn Canvas, c: &Clip, at: (f64, f64), k: f64) {
    if c.density <= 0.0 {
        return;
    }
    let s = (k / f64::from(c.density)) as f32;
    let mut g = Affine::IDENTITY;
    g.translate(-c.foot.0, -c.foot.1)
        .scale(s, s)
        .translate(at.0 as f32, at.1 as f32);
    dst.sprite_tf(c.tex, c.src(0), g, [1.0; 4]);
}

/// Goldplatte mit Beschriftung; ohne Blatt eine helle Kappe.
fn draw_cap(dst: &mut dyn Canvas, fonts: &mut Fonts, art: Option<&Painted>, label: &str, (x, mid): (f64, f64), h: f64) {
    let px = CAP_LABEL * h;
    let (tw, th) = measure_with(fonts.text.as_deref(), None)(label, px, false);
    let w = (tw + 2.0 * CAP_SIDE * h).max(1.1 * h);
    let at = (x + (w - tw) / 2.0, mid - 0.52 * th);
    match art.and_then(|p| p.clip("anzeige/taste", "kappe")) {
        Some(c) if c.density > 0.0 => {
            cap_strip(dst, c, (x, x + w), mid, h / CAP_UNITS);
            gold_text(dst, fonts.text.as_deref_mut(), label, at, px, GILT);
        }
        _ => {
            let a = Area {
                x,
                y: mid - h / 2.0,
                w,
                h,
            };
            dst.rect(a.rect(), straight(INK));
            if let Some(f) = fonts.text.as_deref_mut() {
                f.draw(dst, label, at.0, at.1, px, BLACK);
            }
        }
    }
}

/// Legt die Goldplatte zwischen `x.0` und `x.1`: Die Enden behalten ihre Form, nur die Mitte streckt sich.
fn cap_strip(dst: &mut dyn Canvas, c: &Clip, x: (f64, f64), mid: f64, k: f64) {
    let (d, (half, cap), src) = (f64::from(c.density), CAP_CUT, c.src(0));
    let (s, fx, w) = (k / d, f64::from(c.foot.0), f64::from(c.w));
    let (l, r) = (fx - (half - cap) * d, fx + (half - cap) * d);
    let (x0, x1) = (x.0 + cap * k, x.1 - cap * k);
    let parts = [(0.0, l, x0 - l * s, x0), (l, r, x0, x1), (r, w, x1, x1 + (w - r) * s)];
    let top = (mid - f64::from(c.foot.1) * s) as f32;
    for (from, to, left, right) in parts.into_iter().filter(|p| p.1 > p.0 && p.3 > p.2) {
        dst.sprite(
            c.tex,
            PRect::new(src.x + from as f32, src.y, (to - from) as f32, c.h),
            PRect::new(left as f32, top, (right - left) as f32, (f64::from(c.h) * s) as f32),
            [1.0; 4],
        );
    }
}
