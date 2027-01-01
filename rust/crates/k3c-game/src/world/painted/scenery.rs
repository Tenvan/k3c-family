//! Zeichnet die Zeilen einer Ebene (`data/painted/<ebene>.json`) in ihrer Folge: Panoramen, einzelne Stücke, Bündel an der
//! Lichtquelle, Wolken, Waldgrund und Strahlen. Streuung: `scatter.rs`, Bäume der Simulation: `trees.rs`.

use k3c_data::painted::{Art as Look, From, Glow, Kind, Light, Row, Shine, Tint, When};
use k3c_platform::{Art, Paint, Rgb};
use k3c_sim::state::World as SimWorld;

use super::cover::Cover;
use super::heaven::{Heaven, Seat, each_source, hang};
use super::pieces::Drawn;
use super::places::{Places, Site};
use super::regions::{Regions, backdrop, cross};
use crate::art::Clip;
use crate::art::brush::{Brush, MID, Place};

/// Quellen so weit neben dem Bild tragen noch Stücke hinein (Lichtbahnen sind breit).
const SOURCE_MARGIN: f32 = 1400.0;
/// Länge der wandernden Glut in Punkten: So weit kommt sie in einer Dauer des Pulses.
const WAVE: f32 = 900.0;

/// Alles, was die Zeilen vom Augenblick wissen müssen.
pub struct Scenery<'a> {
    pub cover: Cover<'a>,
    pub sky: &'a Heaven,
    pub light: &'a Light,
    pub seat: Seat,
    pub wd: &'a SimWorld,
    /// Orte, an denen keine Deko stehen darf, aufsteigend in Units.
    pub keep: &'a [f64],
    /// Orte je Chunk-Art und ihre Zeilen.
    pub places: &'a Places,
    pub sites: &'a [Site],
    pub landmarks: &'a Places,
    pub regions: &'a Regions,
    pub clock: f32,
    /// Umgebungslicht für Blüten und Beeren.
    pub ambient: Rgb,
    /// Wetter: Wolken dichter.
    pub storm: bool,
    /// Deckung aller Zeilen; unter 1 nur für das Ufer, das im Hochwasser versinkt.
    pub shown: f32,
}

/// Leuchtendes Bild: wird addiert.
fn glowing(alpha: f32) -> Paint {
    Paint {
        haze: 1.0,
        alpha,
        ..Paint::new(Art::Color)
    }
}

fn art(a: Look) -> Art {
    match a {
        Look::Far => Art::Far,
        Look::Cloud => Art::Cloud,
        Look::Fog => Art::Fog,
        Look::Trunk => Art::Trunk,
        Look::Leaf => Art::Leaf,
        Look::Grass => Art::Grass,
        Look::Bank => Art::Bank,
        Look::Body => Art::Body,
        Look::Color => Art::Color,
        Look::Front => Art::Front,
    }
}

/// Spielart nach der Nummer der Quelle, nicht gewürfelt: Loch, Ranken und Lichtbahn derselben Quelle passen so zusammen.
pub(super) fn by_number(clips: &[Clip], number: i32) -> Option<&Clip> {
    let n = i32::try_from(clips.len()).ok().filter(|n| *n > 0)?;
    clips.get(usize::try_from(number.rem_euclid(n)).ok()?)
}

/// Ob ein Stück auf seinem Fußpunkt steht. Ketten, Tiegel und Teile der Kaimauer hängen darunter und berühren keinen Boden.
fn stands(c: &Clip) -> bool {
    c.foot.1 * 2.0 > c.h
}

impl Scenery<'_> {
    /// Verschattung an der Stelle x des Bilds.
    pub fn dense(&self, b: &Brush, x: f32) -> f32 {
        self.cover.at(b.v.units(x))
    }

    /// Höhe eines Stücks: `y` ab Gehlinie des Vorbilds oder ab der Kante der Zelle.
    pub fn level(b: &Brush, r: &Row, y: f32) -> f32 {
        match r.from {
            From::Walk => y,
            From::Top => r.limit.map_or(b.v.top, |l| b.v.top.max(l)) + y,
            From::Bottom => b.v.bottom + y,
        }
    }

    fn when(&self, w: When, source: f32) -> f32 {
        let night = if self.sky.night > 0.01 { self.sky.night } else { 0.0 };
        match w {
            When::Always => 1.0,
            When::Night => night,
            When::Day => 1.0 - night,
            When::Source => source,
        }
    }

    /// Deckkraft einer Zeile nach der Gegend: Panoramen nach der Kamera, alles andere steht ganz da oder fehlt (`here`).
    fn region(&self, b: &Brush, r: &Row) -> f32 {
        if r.mask != 0 && backdrop(r) {
            cross(self.regions.share(r.mask, b.v.units(MID)))
        } else {
            1.0
        }
    }

    /// Malweise einer Zeile an der Stelle x; `source` = Stärke der Quelle, zu der das Stück gehört.
    pub fn paint(&self, b: &Brush, r: &Row, x: f32, source: f32) -> Paint {
        let light = match r.light {
            Shine::Fixed(k) => k,
            // Außen im Licht hell, innen gedämpft
            Shine::Ground => 0.66 + 0.42 * self.cover.light(b.v.units(x)),
        };
        let tint = match r.tint {
            Tint::Fixed(c) => c,
            Tint::Ray => self.sky.palette.ray.map(|c| c * self.sky.palette.k.ray_k * source),
            Tint::Ambient => self.ambient,
        };
        Paint {
            ramp: r.slot(),
            haze: r.haze,
            light,
            alpha: r.alpha * self.when(r.when, source) * self.shown * self.region(b, r),
            tint,
            cover: r.cover,
            strength: r.strength,
            foot: (0.0, r.soft),
            ..Paint::new(art(r.art))
        }
    }

    /// Stärke der Glut einer Zeile; `x` = Stelle im Bild, `None` beim Panorama.
    fn glow(&self, b: &Brush, r: &Row, x: Option<f32>) -> f32 {
        match r.glow {
            Glow::Fixed(k) => k,
            // Fenster: am Tag aus, abends erste Lichter, nachts alle
            Glow::Evening => (self.sky.night + 0.7 * (1.0 - self.sky.source.height * 4.0).max(0.0)).min(1.0),
            Glow::Pulse => self.light.beat(self.seat.clock),
            // Stelle in der Welt des Stücks, sonst flackerte es beim Reiten
            Glow::Wave => {
                let scroll = if r.kind == Kind::Light {
                    self.light.scroll
                } else {
                    r.scroll
                };
                let away = x.map_or(0.0, |x| (x - MID + b.v.cam * scroll) / WAVE);
                self.light.wave(self.seat.clock, away)
            }
        }
    }

    /// Setzt ein Stück der Zeile samt Glut. Steht es in Figurenlicht, färbt der Boden seinen Fuß.
    pub fn stamp(&self, b: &mut Brush, r: &Row, c: &Clip, at: Place, paint: &Paint) {
        let frame = c.at(self.seat.clock);
        let mut paint = *paint;
        if paint.art == Art::Body {
            paint.foot = if stands(c) { (at.y, 1.0) } else { (0.0, 0.0) };
        }
        b.stamp(c, frame, at, &paint);
        if let Some(tex) = c.glow {
            b.stamp(
                &Clip { tex, ..*c },
                frame,
                at,
                &glowing(self.glow(b, r, Some(at.x)) * paint.alpha),
            );
        }
    }

    /// Zeichnet eine Liste von hinten nach vorn.
    pub fn draw(&self, b: &mut Brush, rows: &[Drawn]) {
        for d in rows {
            self.row(b, d);
        }
    }

    fn row(&self, b: &mut Brush, d: &Drawn) {
        let r = &d.row;
        let own = self.sky.source.strength;
        match r.kind {
            Kind::Sky => {
                b.whole(d.clips.first().map(|c| c.tex), &Paint::new(Art::Sky));
            }
            Kind::Strip => self.strip(b, d),
            Kind::Scatter => self.scatter(b, d),
            Kind::One => {
                let x = r.x - (b.v.cam - self.seat.hub) * r.scroll;
                self.each_clip(b, d, 0, Place::new(x, Self::level(b, r, r.height().0)), own);
            }
            Kind::Light => each_source(self.light, &self.seat, SOURCE_MARGIN, |x, strength, number| {
                if self.regions.share(r.mask, b.v.units(x)) < 0.5 {
                    return;
                }
                let (y, k) = hang(self.light, &self.seat);
                let at = Place::new(x + r.dx * k, y + r.dy * k).sized(k);
                self.each_clip(b, d, number, at, strength);
            }),
            Kind::Moon => {
                if self.sky.moon {
                    let s = &self.sky.source;
                    let paint = Paint {
                        alpha: s.strength,
                        ..Paint::new(Art::Color)
                    };
                    d.clips.iter().for_each(|c| b.stamp(c, 0, Place::new(s.x, s.y), &paint));
                }
            }
            Kind::Clouds => self.clouds(b, d),
            Kind::Depths => {
                let paint = Paint {
                    alpha: r.alpha,
                    ..Paint::new(Art::Depths)
                };
                b.whole(None, &paint);
            }
            Kind::Rays => {
                let paint = Paint {
                    alpha: r.alpha,
                    haze: r.dark,
                    strength: r.valley,
                    ..Paint::new(Art::Rays)
                };
                b.whole(None, &paint);
            }
            Kind::Stem => self.stems(b, d),
            Kind::Crown => self.crowns(b, d),
            Kind::Lone => self.lone(b, d),
            Kind::Place => {} // nur unter `places`: places.rs
        }
    }

    /// Einzelnes Stück einer Zeile, dazu das zweite auf derselben Stelle.
    fn each_clip(&self, b: &mut Brush, d: &Drawn, number: i32, at: Place, source: f32) {
        for d in std::iter::once(d).chain(d.also.as_deref()) {
            if let Some(c) = by_number(&d.clips, number) {
                let paint = self.paint(b, &d.row, at.x, source);
                self.stamp(b, &d.row, c, at, &paint);
            }
        }
    }

    fn strip(&self, b: &mut Brush, d: &Drawn) {
        let (r, Some(c)) = (&d.row, d.clips.first()) else {
            return;
        };
        let paint = self.paint(b, r, MID, self.sky.source.strength);
        let run = (r.scroll, r.offset + self.clock * r.speed);
        let at = (Self::level(b, r, r.height().0), r.ky);
        b.strip(c, run, at, &paint);
        if let Some(tex) = c.glow {
            b.strip(
                &Clip { tex, ..*c },
                run,
                at,
                &glowing(self.glow(b, r, None) * paint.alpha),
            );
        }
    }

    /// Wolken ziehen langsam; jede kommt links wieder, wenn sie rechts verschwunden ist.
    #[allow(clippy::cast_precision_loss)]
    fn clouds(&self, b: &mut Brush, d: &Drawn) {
        let alpha = if self.storm { 1.0 } else { self.sky.palette.k.cloud };
        for (i, (c, &(x, y, flip))) in d.clips.iter().zip(&d.row.at).enumerate() {
            let paint = Paint {
                alpha,
                ..Paint::new(Art::Cloud)
            };
            let run = self.clock * (3.0 + 0.9 * i as f32) - b.v.cam * 0.015;
            let (from, span) = (b.v.left - 560.0, b.v.right - b.v.left + 1120.0);
            let at = from + (x + run - from).rem_euclid(span);
            b.stamp(c, 0, Place::new(at, y).flipped(flip), &paint);
        }
    }
}
