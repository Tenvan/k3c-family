//! `impl Canvas for Frame`: Aufrufe → Instanzen und Dreiecke (siehe `batch.rs`).

use std::sync::Arc;

use crate::batch::{Inst, Pending, SOLID, Vertex};
use crate::pixels::Space;
use crate::scene::PaintInst;
use crate::ttf::{ATLAS, quant_px};
use crate::{
    Affine, Art, Blend, Canvas, Filter, FontId, Frame, LOGICAL, Lamp, Paint, Pixels, Rect, Scene, Shot, Sky, Strip,
    TexId, font,
};

impl Canvas for Frame {
    fn size(&self) -> (f32, f32) {
        (self.width(), LOGICAL.1)
    }

    fn layer(&mut self, z: u32) {
        self.layer = z;
    }

    fn blend(&mut self, mode: Blend) {
        self.blend = mode;
    }

    fn clip(&mut self, area: Option<Rect>) {
        let Some(r) = area else {
            self.clip = 0;
            return;
        };
        // Gleicher Ausschnitt wie ein früherer: denselben Index nehmen, damit die Bündel zusammenfallen.
        let i = match self.clips.iter().position(|c| *c == r) {
            Some(i) => i,
            None => {
                self.clips.push(r);
                self.clips.len() - 1
            }
        };
        self.clip = i as u32 + 1;
    }

    fn clip_area(&self) -> Option<Rect> {
        self.clips.get((self.clip as usize).checked_sub(1)?).copied()
    }

    fn texture_with(&mut self, rgba: &[u8], w: u32, h: u32, filter: Filter) -> TexId {
        assert_eq!(rgba.len(), w as usize * h as usize * 4, "RGBA8 erwartet");
        self.add_texture((w, h), filter, rgba.to_vec())
    }

    fn texture_space(&mut self, like: &Pixels, normal: Option<TexId>) -> TexId {
        let id = self.new_texture(like.size(), like.bytes());
        if let Some(cut) = like.cut() {
            self.cuts.insert(id.0, Arc::clone(cut));
        }
        let (w, h) = like.level_size(0);
        self.spaces.push(Space {
            id,
            w,
            h,
            levels: like.levels().len() as u32,
            normal,
        });
        id
    }

    fn texture_rows(&mut self, t: TexId, s: Strip) {
        if self.tex_size(t).is_some() {
            self.strips.push((t, s));
        }
    }

    fn can_paint(&self) -> bool {
        !self.no_scene
    }

    fn want_shot(&mut self) -> bool {
        self.wish = self.can_shoot;
        self.can_shoot
    }

    fn take_shot(&mut self) -> Option<Shot> {
        self.shot.take()
    }

    fn scene(&mut self, s: &Scene) -> bool {
        if self.no_scene {
            return false;
        }
        self.push_scene(s);
        true
    }

    fn paint(&mut self, t: Option<TexId>, src: Rect, tf: Affine, p: &Paint) {
        let (key, size) = match t {
            None => (SOLID, (1.0, 1.0)),
            Some(t) => match self.tex_size(t) {
                Some(size) => (t.0, size),
                None => return,
            },
        };
        let Some((src, tf)) = self.packed(key, src, tf) else {
            return;
        };
        self.push_paint(key, p.art, PaintInst::new(src, size, tf, p));
    }

    fn shade(&mut self, on: bool) {
        self.shade = on;
    }

    fn memory(&self) -> u64 {
        self.bytes.iter().sum()
    }

    fn sky(&self) -> Option<Sky> {
        self.running_sky()
    }

    fn lamp(&mut self, l: &Lamp) {
        if l.k > 0.0 && l.r > 0.0 {
            self.push_lamp(l);
        }
    }

    fn water(&mut self, strokes: TexId) {
        if self.tex_size(strokes).is_some() {
            self.push_water(strokes);
        }
    }

    fn free_texture(&mut self, t: TexId) {
        self.free(t);
    }

    fn sprite(&mut self, t: TexId, src: Rect, dst: Rect, tint: [f32; 4]) {
        let Some((w, h)) = self.tex_size(t) else {
            return;
        };
        if (self.scene_light().is_some() || self.cuts.contains_key(&t.0)) && src.w != 0.0 && src.h != 0.0 {
            let tf = Affine {
                a: dst.w / src.w,
                d: dst.h / src.h,
                tx: dst.x,
                ty: dst.y,
                ..Affine::IDENTITY
            };
            self.sprite_tf(t, src, tf, tint);
            return;
        }
        let uv = [src.x / w, src.y / h, src.w / w, src.h / h];
        self.push_quad(t.0, Inst::rect(dst, tint, uv));
    }

    fn sprite_tf(&mut self, t: TexId, src: Rect, tf: Affine, tint: [f32; 4]) {
        let Some((w, h)) = self.tex_size(t) else {
            return;
        };
        if self.scene_light().is_some() {
            self.push_shaded(t, src, tf, tint);
            return;
        }
        let Some((src, tf)) = self.packed(t.0, src, tf) else {
            return;
        };
        // Einheitsquadrat → Quellgröße → GeoM (wie DrawImage auf ein SubImage).
        let inst = Inst {
            m: [tf.a * src.w, tf.b * src.h, tf.c * src.w, tf.d * src.h],
            t: [tf.tx, tf.ty, 0.0, 0.0],
            c: tint,
            uv: [src.x / w, src.y / h, src.w / w, src.h / h],
        };
        self.push_quad(t.0, inst);
    }

    fn mesh(&mut self, t: TexId, verts: &[Vertex], idx: &[u16]) {
        let Some(size) = self.tex_size(t) else {
            return;
        };
        if verts.is_empty() || idx.len() < 3 {
            return;
        }
        self.push_mesh(t.0, size, verts, idx);
    }

    fn rect(&mut self, dst: Rect, color: [f32; 4]) {
        self.push_quad(SOLID, Inst::rect(dst, color, [0.0; 4]));
    }

    fn stroke_rect(&mut self, r: Rect, width: f32, color: [f32; 4]) {
        let h = width / 2.0;
        let (x0, y0) = (r.x - h, r.y - h);
        self.rect(Rect::new(x0, y0, r.w + width, width), color);
        self.rect(Rect::new(x0, r.y + r.h - h, r.w + width, width), color);
        if r.h > width {
            let side = r.h - width;
            self.rect(Rect::new(x0, r.y + h, width, side), color);
            self.rect(Rect::new(r.x + r.w - h, r.y + h, width, side), color);
        }
    }

    fn fill_circle(&mut self, cx: f32, cy: f32, r: f32, color: [f32; 4]) {
        self.tris.circle(cx, cy, r);
        self.push_shape(color);
    }

    fn stroke_circle(&mut self, cx: f32, cy: f32, r: f32, width: f32, color: [f32; 4]) {
        self.tris.ring(cx, cy, r, width);
        self.push_shape(color);
    }

    fn stroke_line(&mut self, x0: f32, y0: f32, x1: f32, y1: f32, width: f32, color: [f32; 4]) {
        let (dx, dy) = (x1 - x0, y1 - y0);
        let len = (dx * dx + dy * dy).sqrt();
        if len == 0.0 || !len.is_finite() {
            return;
        }
        // Quadrat: x läuft die Linie entlang, y quer mit Breite `width`, mittig.
        let (nx, ny) = (-dy / len * width, dx / len * width);
        let inst = Inst {
            m: [dx, nx, dy, ny],
            t: [x0 - nx / 2.0, y0 - ny / 2.0, 0.0, 0.0],
            c: color,
            uv: [0.0; 4],
        };
        self.push_quad(SOLID, inst);
    }

    fn fill_path(&mut self, points: &[[f32; 2]], color: [f32; 4]) {
        self.tris.polygon(points);
        self.push_shape(color);
    }

    fn text(&mut self, s: &str, x: f32, y: f32, px: f32, color: [f32; 4]) {
        let k = px / font::GLYPH_H as f32;
        let mut cx = x;
        for ch in s.chars() {
            font::runs(ch, |gx, gy, n| {
                let r = Rect::new(cx + gx as f32 * k, y + gy as f32 * k, n as f32 * k, k);
                self.rect(r, color);
            });
            cx += font::ADVANCE as f32 * k;
        }
    }

    fn font(&mut self, ttf: &[u8]) -> Result<FontId, String> {
        self.fonts.load(ttf)
    }

    fn text_font(&mut self, f: FontId, s: &str, x: f32, y: f32, px: f32, color: [f32; 4]) {
        let tex = self.atlas_texture();
        self.atlas
            .layout(&self.fonts, (f, quant_px(px)), s, (x, y), &mut self.atlas_updates);
        let k = 1.0 / ATLAS as f32;
        for i in 0..self.atlas.quads.len() {
            let (src, dst) = self.atlas.quads[i];
            let uv = [src.x * k, src.y * k, src.w * k, src.h * k];
            self.push_quad(tex.0, Inst::rect(dst, color, uv));
        }
    }

    fn text_width(&self, f: FontId, s: &str, px: f32) -> f32 {
        self.fonts.width(f, s, px)
    }

    fn text_height(&self, f: FontId, px: f32) -> f32 {
        self.fonts.height(f, px)
    }
}

impl Frame {
    /// Ausschnitt und Abbildung im dicht gepackten Blatt; `None`, wo es leer ist. Andere Texturen bleiben, wie sie sind.
    fn packed(&self, key: u32, src: Rect, tf: Affine) -> Option<(Rect, Affine)> {
        match self.cuts.get(&key) {
            Some(cut) => cut.place(src, tf),
            None => Some((src, tf)),
        }
    }

    /// Einfaches Sprite als beleuchtete, flache Figur der Szene.
    fn push_shaded(&mut self, t: TexId, src: Rect, tf: Affine, [r, g, b, alpha]: [f32; 4]) {
        let p = Paint {
            tint: [r, g, b],
            alpha,
            ..Paint::new(Art::Body)
        };
        self.paint(Some(t), src, tf, &p);
    }

    /// Legt die Atlas-Textur beim ersten Bedarf an (leer; Glyphen kommen als Teil-Updates).
    fn atlas_texture(&mut self) -> TexId {
        if let Some(t) = self.atlas_tex {
            return t;
        }
        let blank = vec![0; (ATLAS * ATLAS * 4) as usize];
        let id = self.add_texture((ATLAS, ATLAS), Filter::Linear, blank);
        self.atlas_tex = Some(id);
        id
    }

    /// Vergibt die Nummer einer Textur mit `bytes` Byte auf der Grafikkarte.
    fn new_texture(&mut self, (w, h): (u32, u32), bytes: u64) -> TexId {
        let id = TexId(self.sizes.len() as u32);
        self.sizes.push((w.max(1), h.max(1)));
        self.bytes.push(bytes);
        id
    }

    fn add_texture(&mut self, (w, h): (u32, u32), filter: Filter, rgba: Vec<u8>) -> TexId {
        let id = self.new_texture((w, h), rgba.len() as u64);
        self.pending.push(Pending { id, w, h, filter, rgba });
        id
    }
}
