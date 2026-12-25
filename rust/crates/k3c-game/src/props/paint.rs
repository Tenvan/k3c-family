//! Zeichnet die Zeichenliste: Bilder über `painted`, Schrift und Balken in Goldfassung, dazu einfarbige Rechtecke (Strich
//! unter großen Preisen).

use k3c_platform::{Canvas, Rect};

use super::painted::Works;
use super::plan::{HP_GREEN, Item, POOR_RED, STONE_GRAY, Shape};
use super::plan_combat::PORTAL_RED;
use super::plan_sites_cargo::FULL_CLR;
use super::rim;
use crate::actors::gauge;
use crate::art::{Library, gilt};
use crate::view::cell::Cell;

/// `paint` zeichnet die Einträge in Reihenfolge in `dst` (Zelle `c`).
pub fn paint(dst: &mut dyn Canvas, items: &[Item], (lib, works): (&mut Library, &Works), c: &Cell, clock: f64) {
    rims(dst, items, lib, works, c);
    for it in items {
        match it.shape {
            Shape::Sprite => works.sprite(dst, c, it),
            Shape::Tiles => works.tiles(dst, c, it),
            Shape::Glow => works.glow(dst, c, it),
            Shape::Text => gilded(dst, it, lib, c),
            Shape::Gem | Shape::Gauge => jewel(dst, it, c, clock),
            Shape::Rect => form(dst, it, c),
        }
    }
}

/// Metall der Schrift: Glut, wo etwas fehlt, voll oder gefährlich ist, Silber für Gesperrtes, sonst Gold.
pub(super) fn tones_of(clr: [u8; 4]) -> gilt::Tones {
    match clr {
        POOR_RED | FULL_CLR => gilt::EMBER,
        STONE_GRAY => gilt::SILVER,
        _ => gilt::GILT,
    }
}

/// Goldpunkt, Balken in Goldfassung.
fn jewel(dst: &mut dyn Canvas, it: &Item, c: &Cell, clock: f64) {
    let s = c.camera.scale;
    let (x, y, w) = (c.camera.screen_x(it.x), c.screen_y(it.y), it.w * s);
    match it.shape {
        Shape::Gem => {
            let beat = (clock * 0.7 - it.phase as f64 * 0.16).rem_euclid(1.0);
            let k = 0.45 + 0.55 * (1.0 - (beat * 3.0).min(1.0));
            gilt::gem(dst, x, y, w * (0.75 + 0.25 * k), k);
        }
        _ => {
            let fill = match it.clr {
                HP_GREEN => gauge::LIFE,
                PORTAL_RED => gauge::FOE,
                _ => gauge::WORK,
            };
            gauge::gauge(dst, (x, y, w), s, it.size, fill, 1.0);
        }
    }
}

/// Säume aller Schilder, bevor eines gezeichnet wird: So liegt keiner auf der Münze daneben.
fn rims(dst: &mut dyn Canvas, items: &[Item], l: &mut Library, works: &Works, c: &Cell) {
    for it in items {
        if it.shape == Shape::Text {
            let (at, size) = title_at(it, l, c);
            rim::letters(dst, &mut l.title, &it.text, at, size);
        } else if it.shape == Shape::Sprite {
            works.rim(dst, c, it);
        }
    }
}

/// Linke obere Ecke und Größe einer Schrift, mittig über y.
fn title_at(it: &Item, l: &Library, c: &Cell) -> ((f64, f64), f64) {
    let size = (it.size * c.camera.scale).max(8.0);
    let w = l.title.measure(&it.text, size).0;
    let at = (c.camera.screen_x(it.x) - w / 2.0, c.screen_y(it.y) - size * 1.2);
    (at, size)
}

/// Schrift im Goldverlauf (den Saum legt `rims`); was am Material fehlt, glüht rot.
fn gilded(dst: &mut dyn Canvas, it: &Item, l: &mut Library, c: &Cell) {
    let (at, size) = title_at(it, l, c);
    gilt::draw(dst, &mut l.title, tones_of(it.clr), &it.text, at, size, 1.0);
}

/// `straight` rechnet die vormultiplizierte Farbe `clr` (Go: `color.RGBA`) mit Deckkraft `alpha` (0 = voll) in die
/// gerade Farbe, die `Canvas` für Rechtecke und Tönungen erwartet.
fn straight(clr: [u8; 4], alpha: f32) -> [f32; 4] {
    let a0 = f32::from(clr[3]) / 255.0;
    if a0 <= 0.0 {
        return [0.0; 4];
    }
    let a = if alpha > 0.0 { alpha } else { 1.0 };
    let [r, g, b, _] = clr.map(|v| (f32::from(v) / 255.0 / a0).min(1.0));
    [r, g, b, a0 * a]
}

/// `form` zeichnet ein einfarbiges Rechteck, Mitte x, Unterkante y.
#[allow(clippy::cast_possible_truncation)]
fn form(dst: &mut dyn Canvas, it: &Item, c: &Cell) {
    #[cfg(test)]
    {
        let [r, g, b, _] = it.clr;
        crate::art::asked::form(&format!("{:?} #{r:02x}{g:02x}{b:02x}", it.shape));
    }
    let s = c.camera.scale;
    let (w, h) = (it.w * s, it.h * s);
    let (x, y) = (c.camera.screen_x(it.x) - w / 2.0, c.screen_y(it.y) - h);
    let at = Rect::new(x as f32, y as f32, w as f32, h as f32);
    dst.rect(at, straight(it.clr, it.alpha));
}
