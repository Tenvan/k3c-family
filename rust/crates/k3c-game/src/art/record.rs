//! Zeichenfläche für Tests: merkt je Bild Textur, Lage, Farbe, Ebene und Lichter, dazu Rechtecke und Texte, und zeichnet nichts.

use k3c_platform::{Affine, Canvas, Filter, FontId, Lamp, NullCanvas, Paint, Rect, Scene, Shot, Sky, TexId, Vertex};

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
    /// Farbe je Rechteck (gerade)
    tints: Vec<[f32; 4]>,
    /// Texte mit ihrer linken oberen Ecke
    pub texts: Vec<(String, f32, f32)>,
    /// Fertiges Bild für [`Canvas::take_shot`]
    pub shot: Option<Shot>,
    /// So oft wurde ein fertiges Bild gewünscht
    pub wishes: u32,
    /// Nimmt gemalte Szenen und Schriften an wie eine Grafikkarte
    whole: Option<NullCanvas>,
    layer: u32,
    made: u32,
}

/// Selbst hochgeladene Texturen liegen über denen von `art::dry`.
const OWN: u32 = 9_000_000;

impl Record {
    /// Eine Fläche für das ganze Spiel, mit gemalten Szenen und Schriften.
    pub fn whole() -> Record {
        Record {
            whole: Some(NullCanvas::painting()),
            ..Record::default()
        }
    }

    /// Nimmt das Gezeichnete heraus; das nächste Bild beginnt leer.
    pub fn cut(&mut self) -> Record {
        Record {
            stamps: std::mem::take(&mut self.stamps),
            lamps: std::mem::take(&mut self.lamps),
            rects: std::mem::take(&mut self.rects),
            tints: std::mem::take(&mut self.tints),
            texts: std::mem::take(&mut self.texts),
            ..Record::default()
        }
    }

    /// Alle Bilder der Textur `tex`.
    pub fn of(&self, tex: TexId) -> impl Iterator<Item = &Stamp> {
        self.stamps.iter().filter(move |s| s.tex == tex)
    }

    /// Stelle des ersten Bilds der Textur in der Reihenfolge des Zeichnens.
    pub fn first(&self, tex: TexId) -> Option<usize> {
        self.stamps.iter().position(|s| s.tex == tex)
    }

    /// Der Bildpunkt (x, y), wenn nur die Rechtecke über einem weißen Bild liegen.
    pub fn over_white(&self, x: f32, y: f32) -> [f32; 3] {
        let hit = |r: &Rect| (r.x..r.x + r.w).contains(&x) && (r.y..r.y + r.h).contains(&y);
        let over = self.rects.iter().zip(&self.tints).filter(|(r, _)| hit(r));
        over.fold([1.0; 3], |back, (_, c)| {
            [0, 1, 2].map(|i| c[i] * c[3] + back[i] * (1.0 - c[3]))
        })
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
    fn rect(&mut self, r: Rect, tint: [f32; 4]) {
        self.rects.push(r);
        self.tints.push(tint);
    }
    fn stroke_rect(&mut self, _: Rect, _: f32, _: [f32; 4]) {}
    fn fill_circle(&mut self, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_circle(&mut self, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn stroke_line(&mut self, _: f32, _: f32, _: f32, _: f32, _: f32, _: [f32; 4]) {}
    fn fill_path(&mut self, _: &[[f32; 2]], _: [f32; 4]) {}
    fn text(&mut self, s: &str, x: f32, y: f32, _: f32, _: [f32; 4]) {
        self.texts.push((s.to_string(), x, y));
    }
    fn font(&mut self, ttf: &[u8]) -> Result<FontId, String> {
        self.whole
            .as_mut()
            .map_or(Err("keine Schrift".to_string()), |w| w.font(ttf))
    }
    fn text_font(&mut self, _: FontId, s: &str, x: f32, y: f32, _: f32, _: [f32; 4]) {
        self.texts.push((s.to_string(), x, y));
    }
    fn text_width(&self, f: FontId, s: &str, px: f32) -> f32 {
        self.whole.as_ref().map_or(0.0, |w| w.text_width(f, s, px))
    }
    fn want_shot(&mut self) -> bool {
        self.wishes += 1;
        true
    }
    fn take_shot(&mut self) -> Option<Shot> {
        self.shot.take()
    }
    fn scene(&mut self, s: &Scene) -> bool {
        self.whole.as_mut().is_some_and(|w| w.scene(s))
    }
    fn sky(&self) -> Option<Sky> {
        self.whole.as_ref()?.sky()
    }
}
