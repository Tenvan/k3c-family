//! Gemalte Bauten und Dinge (Entscheidung 015): Dieses Modul zeichnet die Bilder der Zeichenliste,
//! beleuchtet von der Szene, mit Schatten, leuchtenden Fenstern und lebendigem Feuer.

use k3c_platform::{Art, Canvas, Paint, Sky};

use super::plan::Item;
use super::veins::MARKED;
use crate::art::brush::{Brush, LEAF, Place, UNIT, View, WALK};
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;

/// Lebendige Flammen, die an den Merkpunkten der Bauten brennen.
const FIRE: (&str, &str) = ("gebaeude-paper/feuer", "idle");
const FLAME: (&str, &str) = ("gebaeude-paper/feuer", "klein");
/// Funkeln an den Spitzen der Kristall-Ader
const SPARK: (&str, &str) = ("objekte/ader-kristall-funkeln", "idle");
/// Merkpunkte und was dort brennt.
const FLAMES: [(&str, (&str, &str)); 11] = [
    ("feuer", FIRE),
    ("flamme", FLAME),
    ("flamme2", FLAME),
    ("funkeln-1", SPARK),
    ("funkeln-2", SPARK),
    ("funkeln-3", SPARK),
    ("funkeln-4", SPARK),
    ("funkeln-5", SPARK),
    ("funkeln-6", SPARK),
    ("funkeln-7", SPARK),
    ("funkeln-8", SPARK),
];
const PORTAL: &str = "objekte/portal";
const WHIRL: (&str, &str) = ("objekte/portal-wirbel", "idle");
/// Der Steinkreis (Portal in Britannien) hat seinen eigenen Wirbel, gezeichnet hinter den Steinen.
const HENGE: &str = "objekte/steinkreis";
const HENGE_WHIRL: (&str, &str) = ("objekte/steinkreis-wirbel", "idle");

/// Wirbel zum Bild `asset` und ob er vor dem Bild gezeichnet wird (also dahinter liegt).
fn whirl_of(asset: &str) -> Option<((&'static str, &'static str), bool)> {
    match asset {
        PORTAL => Some((WHIRL, false)),
        HENGE => Some((HENGE_WHIRL, true)),
        _ => None,
    }
}

/// Pinsel der Bauten einer Zelle für ein Bild.
pub struct Works<'a> {
    pub art: &'a Painted,
    pub clock: f64,
    /// Beleuchtet (Bauten) oder in eigener Farbe (Preise, Icons darüber).
    pub lit: bool,
}

/// Leuchtendes Bild, addiert mit der Stärke `k`.
fn light(k: f32) -> Paint {
    Paint {
        haze: 1.0,
        light: k,
        ..Paint::new(Art::Color)
    }
}

/// Wie stark Fenster und Laternen eines Baus leuchten: am Tag kaum, abends früh, nachts voll.
fn windows(asset: &str, sky: Option<Sky>) -> f32 {
    let Some(s) = sky.filter(|_| asset.starts_with("gebaeude-paper/") && asset != FIRE.0) else {
        return 1.0;
    };
    let low = 0.7 * (1.0 - s.height * 3.0).max(0.0);
    (0.1 + s.night.max(low)).min(1.0)
}

/// Ein gefällter Baum der Baumschule sinkt zusammen (`Item::sy`).
#[allow(clippy::cast_possible_truncation)]
fn shrink(it: &Item) -> f32 {
    if it.sy > 0.0 && it.look.asset.starts_with("landschaft/") {
        it.sy as f32
    } else {
        1.0
    }
}

#[allow(clippy::cast_possible_truncation)]
impl Works<'_> {
    fn clip(&self, it: &Item) -> Option<Clip> {
        self.art.clip(it.look.asset, it.look.anim).copied()
    }

    /// Farbe oder Licht für einen Eintrag.
    fn paint(&self, it: &Item, y: f32) -> Paint {
        if it.look.asset.starts_with("landschaft/") {
            return Paint {
                ramp: LEAF,
                foot: (y, 1.0),
                cover: 0.6,
                ..Paint::new(Art::Leaf) // Bäume der Baumschule: Farbe aus der Laubreihe der Tageszeit
            };
        }
        let shade = 1.0 - it.shade;
        Paint {
            alpha: if it.alpha > 0.0 { it.alpha } else { 1.0 },
            tint: [shade; 3],
            foot: (y, 1.0),
            ..Paint::new(Art::Body)
        }
    }

    /// Dunkler Saum um ein Zeichen über den Bauten; Bauten selbst haben keinen.
    pub fn rim(&self, dst: &mut dyn Canvas, c: &Cell, it: &Item) {
        if !self.lit
            && let Some(clip) = self.clip(it)
        {
            super::rim::icon(dst, c, &clip, it.phase + clip.at(self.clock), it);
        }
    }

    /// Zeichnet ein einzelnes Bild.
    pub fn sprite(&self, dst: &mut dyn Canvas, c: &Cell, it: &Item) {
        let Some(clip) = self.clip(it) else {
            #[cfg(test)]
            crate::art::asked::lack(it.look.asset, it.look.anim);
            return;
        };
        let v = View::new(c);
        let y = WALK - it.y as f32 * UNIT;
        let at = Place::new(v.x(it.x), y).sized(if it.w > 0.0 { it.w as f32 } else { shrink(it) });
        let sky = dst.sky();
        let b = &mut Brush { dst, v };
        let i = it.phase + clip.at(self.clock);
        let paint = self.paint(it, y);
        if !self.lit {
            return b.sign(&clip, i, at, paint.alpha);
        }
        if it.y == 0.0 && it.look.anim != MARKED {
            b.shadow(self.art, clip.w * UNIT / clip.density, at, sky, paint.alpha);
        }
        if let Some((whirl, true)) = whirl_of(it.look.asset) {
            self.burn(b, whirl, at, it.x);
        }
        b.stamp(&clip, i, at, &paint);
        if let Some(tex) = clip.glow {
            b.stamp(
                &Clip { tex, ..clip },
                i,
                at,
                &light(windows(it.look.asset, sky) * paint.alpha),
            );
        }
        self.alive(b, it, at);
    }

    /// Der Teil eines Bauwerks unter der Gehlinie samt Fenstern (B-1565: Rumpf des Schiffs über dem Wasser).
    pub fn hull(&self, dst: &mut dyn Canvas, c: &Cell, it: &Item) {
        let Some(clip) = self.clip(it) else {
            return;
        };
        let v = View::new(c);
        let y = WALK - it.y as f32 * UNIT;
        let at = Place::new(v.x(it.x), y);
        let sky = dst.sky();
        let paint = self.paint(it, y);
        let frame = it.phase + clip.at(self.clock);
        let b = &mut Brush { dst, v };
        b.stamp_below(&clip, frame, at, &paint, WALK);
        if let Some(tex) = clip.glow {
            let lit = light(windows(it.look.asset, sky) * paint.alpha);
            b.stamp_below(&Clip { tex, ..clip }, frame, at, &lit, WALK);
        }
    }

    /// Reines Licht über den Bauten, in voller Farbe addiert (Kristalle der Adern).
    pub fn glow(&self, dst: &mut dyn Canvas, c: &Cell, it: &Item) {
        if let Some(clip) = self.clip(it) {
            let v = View::new(c);
            let at = Place::new(v.x(it.x), WALK - it.y as f32 * UNIT);
            Brush { dst, v }.stamp(&clip, clip.at(self.clock), at, &light(1.0));
        }
    }

    /// Feuer an den Merkpunkten, Wirbel im Portal.
    fn alive(&self, b: &mut Brush, it: &Item, at: Place) {
        for (name, (asset, anim)) in FLAMES {
            if let Some([x, y]) = self.art.point(it.look.asset, it.look.anim, name, 0) {
                let at = Place::new(at.x + x as f32 * UNIT, at.y + y as f32 * UNIT);
                self.burn(b, (asset, anim), at, it.x + x);
            }
        }
        if let Some((whirl, false)) = whirl_of(it.look.asset) {
            self.burn(b, whirl, at, it.x);
        }
    }

    /// Bewegtes Leuchten mit eigenem Takt je Ort `x`.
    fn burn(&self, b: &mut Brush, (asset, anim): (&str, &str), at: Place, x: f64) {
        if let Some(clip) = self.art.clip(asset, anim) {
            let i = clip.at(self.clock + x * 0.37);
            b.stamp(clip, i, at, &Paint::new(Art::Body));
            if let Some(tex) = clip.glow {
                b.stamp(&Clip { tex, ..*clip }, i, at, &light(1.0));
            }
        }
    }

    /// Kachelt die Hintergrundmauer von x bis x2.
    pub fn tiles(&self, dst: &mut dyn Canvas, c: &Cell, it: &Item) {
        let Some(clip) = self.clip(it) else {
            #[cfg(test)]
            crate::art::asked::lack(it.look.asset, it.look.anim);
            return;
        };
        let wide = f64::from(clip.w / clip.density);
        if wide <= 0.0 {
            return;
        }
        let v = View::new(c);
        let foot = f64::from(clip.foot.0 / clip.density);
        let (y, paint) = (WALK, self.paint(it, WALK));
        let b = &mut Brush { dst, v };
        let mut x = it.x;
        while x < it.x2 {
            // Die letzte Kachel endet bündig: nur ihr linker Teil
            let part = ((it.x2 - x) / wide).min(1.0) as f32;
            b.stamp_part(&clip, part, Place::new(v.x(x + foot), y), &paint);
            x += wide;
        }
    }
}

#[cfg(test)]
#[path = "painted_tests.rs"]
mod painted_tests;
