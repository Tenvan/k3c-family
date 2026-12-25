//! Das fertige Bild auf einer echten Grafikkarte (ohne Karte übersprungen): Größe und Farben der Fläche, und ohne Wunsch keine Kopie.

use super::*;
use crate::Rect;

/// Größe, deren Zeilen im Puffer länger sind als im Bild (16:10, F12 bei 1920×1200 im Kleinen).
const SIZE: (u32, u32) = (300, 188);

fn open(format: wgpu::TextureFormat) -> Option<Offscreen> {
    let off = Offscreen::open_as(SIZE.0, SIZE.1, format);
    off.map_err(|e| eprintln!("übersprungen: keine Grafikkarte: {e}")).ok()
}

/// Links rot, rechts unten grün, der Rest halb durchsichtig blau über dem Grund.
fn paint(c: &mut dyn Canvas) {
    let (w, h) = c.size();
    c.rect(Rect::new(0.0, 0.0, w, h), [0.0, 0.0, 1.0, 0.5]);
    c.rect(Rect::new(0.0, 0.0, w / 2.0, h), [1.0, 0.0, 0.0, 1.0]);
    c.rect(Rect::new(w / 2.0, h / 2.0, w / 2.0, h / 2.0), [0.0, 1.0, 0.0, 1.0]);
}

/// Der Punkt bei den Anteilen `x`, `y` des Bilds.
fn at(s: &Shot, x: f32, y: f32) -> [u8; 4] {
    let (x, y) = ((x * s.width as f32) as u32, (y * s.height as f32) as u32);
    let i = ((y * s.width + x) * 4) as usize;
    s.rgba[i..i + 4].try_into().unwrap()
}

/// B-1345 AC-01: Das Bild hat Größe und Farben der Fläche, auch wenn sie wie im Fenster Blau vor Rot speichert.
#[test]
fn bild_auf_wunsch_wie_die_flaeche() {
    for format in [wgpu::TextureFormat::Rgba8Unorm, wgpu::TextureFormat::Bgra8Unorm] {
        let Some(mut off) = open(format) else { return };
        paint(off.canvas());
        assert!(off.canvas().want_shot(), "{format:?}: die Fläche ist lesbar");
        assert_eq!(off.canvas().take_shot(), None, "das Bild ist noch nicht gezeichnet");
        let seen = off.shoot().unwrap();
        let shot = off.canvas().take_shot().expect("Bild");
        assert_eq!((shot.width, shot.height), SIZE);
        assert_eq!(shot.rgba.len(), (SIZE.0 * SIZE.1 * 4) as usize);
        assert_eq!(at(&shot, 0.2, 0.5), [255, 0, 0, 255], "{format:?}: links rot");
        assert_eq!(at(&shot, 0.9, 0.9), [0, 255, 0, 255], "{format:?}: rechts unten grün");
        let [r, g, b, a] = at(&shot, 0.9, 0.1);
        assert!(r < 40 && g < 40 && b > 120 && a == 255, "{format:?}: {r} {g} {b} {a}");
        assert!(shot.rgba == seen, "{format:?}: gleich dem gezeichneten Bild");
    }
}

/// B-1345 AC-02: Ohne Wunsch entsteht keine Kopie; ein Wunsch gilt für genau ein Bild und ändert es nicht.
#[test]
fn ohne_wunsch_keine_kopie() {
    let Some(mut off) = open(wgpu::TextureFormat::Rgba8Unorm) else {
        return;
    };
    let mut images = Vec::new();
    for wish in [false, true, false] {
        paint(off.canvas());
        if wish {
            off.canvas().want_shot();
        }
        off.frame.finish();
        let Target::Image(tex) = &off.gfx.target else {
            unreachable!("ohne Fenster")
        };
        let tex = tex.clone();
        off.gfx.fill_buffers(&off.frame);
        assert_eq!(
            off.gfx.submit(&tex, &mut off.frame).is_some(),
            wish,
            "Kopie nur auf Wunsch"
        );
        images.push(off.gfx.read_image().unwrap());
        off.frame.begin();
    }
    assert!(
        images[0] == images[1] && images[1] == images[2],
        "der Wunsch ändert das Bild"
    );
}

/// Formate mit mehr als 8 Bit je Farbe liest das Spiel nicht; F12 sagt es dann.
#[test]
fn fremde_formate_sind_nicht_lesbar() {
    use wgpu::TextureFormat as F;
    assert!(readable(F::Bgra8Unorm) && readable(F::Bgra8UnormSrgb) && readable(F::Rgba8Unorm));
    assert!(!readable(F::Rgba16Float) && !readable(F::Rgb10a2Unorm));
}
