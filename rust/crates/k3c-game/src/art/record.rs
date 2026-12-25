//! Zeichenfläche für Tests: merkt je Bild Textur, Lage, Farbe, Ebene und Lichter, dazu die Rechtecke, und zeichnet nichts.

use k3c_platform::{Affine, Canvas, Filter, FontId, Lamp, Paint, Rect, TexId, Vertex};

/// Ein gezeichnetes Bild: Fläche auf dem Schirm, Farbe samt Deckkraft, bei gemalten Stücken auch die Art des Lichts.
#[derive(Clone, Copy, Debug)]
pub struct Stamp {
    pub tex: TexId,
    pub src: Rect,
    pub at: Rect,
    pub tint: [f32; 4],
    pub layer: u32,
    pub paint: Option<Paint>,
}

#[derive(Debug, Default)]
pub struct Record {
    pub stamps: Vec<Stamp>,
    pub lamps: Vec<Lamp>,
    pub rects: Vec<Rect>,
    layer: u32,
    made: u32,
}

/// Selbst hochgeladene Texturen liegen über denen von `art::dry`.
const OWN: u32 = 9_000_000;

impl Record {
    /// Alle Bilder der Textur `tex`.
    pub fn of(&self, tex: TexId) -> impl Iterator<Item = &Stamp> {
        self.stamps.iter().filter(move |s| s.tex == tex)
    }

    /// Stelle des ersten Bilds der Textur in der Reihenfolge des Zeichnens.
    pub fn first(&self, tex: TexId) -> Option<usize> {
        self.stamps.iter().position(|s| s.tex == tex)
    }

    fn push(&mut self, tex: TexId, src: Rect, tf: Affine, tint: [f32; 4], paint: Option<Paint>) {
        let (w, h) = (tf.a * src.w, tf.d * src.h);
        let at = Rect::new(tf.tx + w.min(0.0), tf.ty + h.min(0.0), w.abs(), h.abs());
        self.stamps.push(Stamp {
            tex,
            src,
            at,
            tint,
            layer: self.layer,
            paint,
        });
    }
}

impl Canvas for Record {
    fn size(&self) -> (f32, f32) {
        (1920.0, 1080.0)
    }
    fn can_paint(&self) -> bool {
        true
    }
    fn texture_with(&mut self, _: &[u8], _: u32, _: u32, _: Filter) -> TexId {
        self.made += 1;
        TexId(OWN + self.made)
    }
    fn free_texture(&mut self, _: TexId) {}
    fn layer(&mut self, z: u32) {
        self.layer = z;
    }
    fn lamp(&mut self, l: &Lamp) {
        self.lamps.push(*l);
    }
    fn paint(&mut self, t: Option<TexId>, src: Rect, tf: Affine, p: &Paint) {
        if let Some(t) = t {
            self.push(t, src, tf, [p.tint[0], p.tint[1], p.tint[2], p.alpha], Some(*p));
        }
    }
    fn sprite(&mut self, t: TexId, src: Rect, to: Rect, tint: [f32; 4]) {
        let tf = Affine {
            a: to.w / src.w.max(1e-6),
            d: to.h / src.h.max(1e-6),
            tx: to.x,
            ty: to.y,
            ..Affine::IDENTITY
        };
        self.push(t, src, tf, tint, None);
    }
    fn sprite_tf(&mut self, t: TexId, src: Rect, tf: Affine, tint: [f32; 4]) {
        self.push(t, src, tf, tint, None);
    }
    fn mesh(&mut self, _: TexId, _: &[Vertex], _: &[u16]) {}
    fn rect(&mut self, r: Rect, _: [f32; 4]) {
        self.rects.push(r);
    }
    fn stroke_rect(&mut self, _: Rect, _: f32, _: [f32; 4]) {}
    fn fill_circle(&mut self, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_circle(&mut self, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_line(&mut self, _: f32, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn fill_path(&mut self, _: &[[f32; 2]], _: [f32; 4]) {}
    fn text(&mut self, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn font(&mut self, _: &[u8]) -> Result<FontId, String> {
        Err("keine Schrift".to_string())
    }
    fn text_font(&mut self, _: FontId, _: &str, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn text_width(&self, _: FontId, _: &str, _: f32) -> f32 {
        0.0
    }
}
