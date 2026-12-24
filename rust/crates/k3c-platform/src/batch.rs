//! Sammlung je Bild: Rechteck-Instanzen (mit Matrix) und Dreiecke, geordnet nach Ebene, Ausschnitt und Aufruf;
//! aufeinanderfolgende Aufrufe mit gleicher Textur, Art und Mischung bilden einen Draw-Call (Bündel).
//!
//! Innerhalb von Ebene und Ausschnitt gilt die Aufrufreihenfolge wie bei Ebitengine (hinten nach vorn, B-1058);
//! es wird nicht nach Textur umsortiert, sonst verdeckten sich Figuren verschiedener Sheets falsch.
//!
//! Reine CPU-Seite ohne Grafikabhängigkeit; das Backend liest [`Frame::runs`], [`Frame::write_instances`],
//! [`Frame::write_vertices`] und [`Frame::indices`]. Vollfarbe (Rechtecke, Formen, Pixel-Schrift) trägt den
//! Schlüssel [`SOLID`] statt einer Textur.
//! `impl Canvas for Frame` steht in `frame_canvas.rs`, das Lesen des fertigen Bildes in `batch_read.rs`.

use crate::pixels::Space;
use crate::scene::{Art, Lamp, PaintInst, Rgb, Scene};
use crate::shape::Tris;
use crate::ttf::{Atlas, AtlasUpdate, Fonts};
use crate::{Blend, Filter, MirrorUniforms, Rect, RiverUniforms, Strip, TexId};

/// Größe einer Instanz in Byte (16 × f32).
pub const INST_BYTES: usize = 64;
/// Größe einer Ecke in Byte (8 × f32).
pub const VERT_BYTES: usize = 32;
/// Textur-Schlüssel der Vollfarbe (keine Textur).
pub const SOLID: u32 = u32::MAX;

/// Eine Rechteck-Instanz: Einheitsquadrat → `m` (a, b, c, d wie GeoM) plus Verschiebung `t.xy`, Farbe `c`,
/// Quelle als Anteil der Textur `uv` (u, v, w, h). `uv.z == 0` und `uv.w == 0` bedeutet Vollfarbe.
#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct Inst {
    pub m: [f32; 4],
    pub t: [f32; 4],
    pub c: [f32; 4],
    pub uv: [f32; 4],
}

impl Inst {
    /// Achsenparalleles Rechteck `dst`.
    pub fn rect(dst: Rect, c: [f32; 4], uv: [f32; 4]) -> Self {
        Self {
            m: [dst.w, 0.0, 0.0, dst.h],
            t: [dst.x, dst.y, 0.0, 0.0],
            c,
            uv,
        }
    }
}

/// Ecke eines Dreiecksnetzes (wie `ebiten.Vertex`): Ziel in logischen Einheiten, Quelle in Textur-Pixeln,
/// Farbe als Faktor auf die Textur.
#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct Vertex {
    pub pos: [f32; 2],
    pub uv: [f32; 2],
    pub color: [f32; 4],
}

/// Art eines Draw-Calls.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Kind {
    /// Instanzen `first..first+count` aus [`Frame::instances`].
    Quads,
    /// Indizes `first..first+count` aus [`Frame::indices`].
    Tris,
    /// Fluss-Shader: ein Aufruf aus [`Frame::river_calls`] an der Stelle `first` (`count` ist 1, nie gebündelt).
    River,
    /// Spiegel-Shader (RU55.3): ein Aufruf aus [`Frame::mirror_calls`] an der Stelle `first` (`count` ist 1, nie gebündelt);
    /// das Backend kopiert dafür das bisher Gezeichnete in eine Zwischentextur.
    Mirror,
    /// Beginn der gemalten Szene [`Frame::scene_calls`] an der Stelle `first`; sie umfasst alle folgenden Draw-Calls mit
    /// derselben Ebene und demselben Ausschnitt.
    Scene,
    /// Gemalte Stücke `first..first+count` aus [`Frame::paint_calls`].
    Paint(Art),
    /// Gemaltes Wasser der laufenden Szene; `tex` = Strichmuster.
    Water,
}

/// Eine gemalte Szene mit ihren Punktlichtern (Bereich in [`Frame::lamps`]).
#[derive(Clone, Debug, PartialEq)]
pub struct SceneCall {
    pub scene: Scene,
    pub lamps: std::ops::Range<u32>,
    /// logische Breite der Zeichenfläche
    pub width: f32,
}

/// Ein Fluss-Aufruf: Rechteck und Uniforms (B-1070).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RiverCall {
    pub dst: Rect,
    pub u: RiverUniforms,
}

/// Ein Spiegel-Aufruf: Rechteck und Uniforms (RU55.3).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct MirrorCall {
    pub dst: Rect,
    pub u: MirrorUniforms,
}

/// Ein Draw-Call: Ebene, Ausschnitt, Textur (`None` = Vollfarbe) und Bereich.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Run {
    pub layer: u32,
    /// Ausschnitt (Scissor) in logischen Einheiten; `None` = ganzes Bild.
    pub clip: Option<Rect>,
    pub tex: Option<TexId>,
    pub kind: Kind,
    pub blend: Blend,
    pub first: u32,
    pub count: u32,
}

/// Noch nicht hochgeladene Textur.
pub struct Pending {
    pub id: TexId,
    pub w: u32,
    pub h: u32,
    pub filter: Filter,
    pub rgba: Vec<u8>,
}

#[derive(Clone, Copy)]
enum Body {
    Quad(Inst),
    /// Bereich in `raw_idx` (Indizes schon auf `verts` bezogen).
    Tris(u32, u32),
    /// Index in `raw_rivers`.
    River(u32),
    /// Index in `raw_mirrors`.
    Mirror(u32),
    /// Index in `scenes`.
    Scene(u32),
    /// Index in `raw_paints`.
    Paint(u32, Art),
    Water,
}

#[derive(Clone, Copy)]
struct Item {
    layer: u32,
    clip: u32,
    tex: u32,
    seq: u32,
    blend: Blend,
    body: Body,
}

/// Sammelt die Zeichenaufrufe eines Bildes; implementiert [`crate::Canvas`].
#[derive(Default)]
pub struct Frame {
    items: Vec<Item>,
    runs: Vec<Run>,
    quads: Vec<Inst>,
    verts: Vec<Vertex>,
    raw_idx: Vec<u32>,
    idx: Vec<u32>,
    raw_rivers: Vec<RiverCall>,
    rivers: Vec<RiverCall>,
    raw_mirrors: Vec<MirrorCall>,
    mirrors: Vec<MirrorCall>,
    scenes: Vec<SceneCall>,
    lamps: Vec<Lamp>,
    raw_paints: Vec<PaintInst>,
    paints: Vec<PaintInst>,
    /// Wahr, wenn das Backend keine gemalte Szene kann (`Canvas::can_paint` meldet dann `false`).
    pub(crate) no_scene: bool,
    /// Einfache Sprites und Netze der gemalten Szene beleuchten (`Canvas::shade`).
    pub(crate) shade: bool,
    /// Ebene, Ausschnitt und mittleres Licht der laufenden gemalten Szene.
    scene_at: Option<(u32, u32, Rgb)>,
    /// Wahr, wenn das Backend keinen Spiegel kann (`Canvas::can_mirror` meldet dann `false`).
    pub(crate) no_mirror: bool,
    /// Logische Breite nach dem Fenster; `None` = 16:9.
    wide: Option<f32>,
    pub(crate) sizes: Vec<(u32, u32)>,
    /// Belegter Grafikspeicher je Textur in Byte.
    pub(crate) bytes: Vec<u64>,
    pub(crate) pending: Vec<Pending>,
    pub(crate) spaces: Vec<Space>,
    pub(crate) strips: Vec<(TexId, Strip)>,
    freed: Vec<TexId>,
    /// Ausschnitte dieses Bildes; `Item::clip` = Index + 1, 0 = ohne.
    pub(crate) clips: Vec<Rect>,
    pub(crate) layer: u32,
    pub(crate) clip: u32,
    pub(crate) blend: Blend,
    pub(crate) tris: Tris,
    pub(crate) fonts: Fonts,
    pub(crate) atlas: Atlas,
    /// Textur des Glyphen-Atlas (beim ersten TTF-Text angelegt).
    pub(crate) atlas_tex: Option<TexId>,
    pub(crate) atlas_updates: Vec<AtlasUpdate>,
}

impl Frame {
    pub fn new() -> Self {
        Self::default()
    }

    /// Für Zeichner ohne gemalte Szene (Software-Rasterer): [`crate::Canvas::can_paint`] meldet dann `false`.
    pub fn without_scene() -> Self {
        Self {
            no_scene: true,
            ..Self::default()
        }
    }

    /// Beginnt ein Bild; behält die Puffer, damit im Leerlauf nichts alloziert wird.
    pub fn begin(&mut self) {
        self.items.clear();
        self.runs.clear();
        self.verts.clear();
        self.raw_idx.clear();
        self.raw_rivers.clear();
        self.raw_mirrors.clear();
        self.scenes.clear();
        self.lamps.clear();
        self.raw_paints.clear();
        self.clips.clear();
        self.layer = 0;
        self.clip = 0;
        self.blend = Blend::Over;
        self.shade = false;
        self.scene_at = None;
        self.atlas.begin_frame();
    }

    /// Ordnet nach Ebene, Ausschnitt und Aufruf und bildet die Draw-Calls; Instanzen und Indizes liegen danach je
    /// Bündel zusammenhängend.
    pub fn finish(&mut self) {
        self.items.sort_unstable_by_key(|i| (i.layer, i.clip, i.seq));
        self.quads.clear();
        self.idx.clear();
        self.rivers.clear();
        self.mirrors.clear();
        self.paints.clear();
        for n in 0..self.items.len() {
            let it = self.items[n];
            let (kind, first, count) = self.place(it.body);
            let clip = it.clip.checked_sub(1).map(|c| self.clips[c as usize]);
            let tex = (it.tex != SOLID).then_some(TexId(it.tex));
            let bundles = matches!(kind, Kind::Quads | Kind::Tris | Kind::Paint(_));
            match self.runs.last_mut() {
                Some(r)
                    if bundles
                        && (r.layer, r.clip, r.tex, r.kind, r.blend) == (it.layer, clip, tex, kind, it.blend) =>
                {
                    r.count += count;
                }
                _ => self.runs.push(Run {
                    layer: it.layer,
                    clip,
                    tex,
                    kind,
                    blend: it.blend,
                    first,
                    count,
                }),
            }
        }
        for i in 0..self.scenes.len() {
            let end = self
                .scenes
                .get(i + 1)
                .map_or(self.lamps.len() as u32, |n| n.lamps.start);
            self.scenes[i].lamps.end = end;
        }
        self.fit_width();
    }

    /// Legt den Inhalt eines Aufrufs an seinen Platz in den geordneten Puffern: Art, erste Stelle, Zahl.
    fn place(&mut self, body: Body) -> (Kind, u32, u32) {
        match body {
            Body::Quad(inst) => {
                self.quads.push(inst);
                (Kind::Quads, self.quads.len() as u32 - 1, 1)
            }
            Body::Tris(a, n) => {
                let first = self.idx.len() as u32;
                self.idx.extend_from_slice(&self.raw_idx[a as usize..(a + n) as usize]);
                (Kind::Tris, first, n)
            }
            Body::River(i) => {
                self.rivers.push(self.raw_rivers[i as usize]);
                (Kind::River, self.rivers.len() as u32 - 1, 1)
            }
            Body::Mirror(i) => {
                self.mirrors.push(self.raw_mirrors[i as usize]);
                (Kind::Mirror, self.mirrors.len() as u32 - 1, 1)
            }
            Body::Scene(i) => (Kind::Scene, i, 1),
            Body::Paint(i, art) => {
                self.paints.push(self.raw_paints[i as usize]);
                (Kind::Paint(art), self.paints.len() as u32 - 1, 1)
            }
            Body::Water => (Kind::Water, 0, 1),
        }
    }

    /// Größe der Textur; `None`, wenn unbekannt oder freigegeben.
    pub(crate) fn tex_size(&self, t: TexId) -> Option<(f32, f32)> {
        match self.sizes.get(t.0 as usize) {
            Some(&(w, h)) if w > 0 => Some((w as f32, h as f32)),
            _ => None,
        }
    }

    pub(crate) fn free(&mut self, t: TexId) {
        if self.tex_size(t).is_some() {
            self.sizes[t.0 as usize] = (0, 0);
            if let Some(b) = self.bytes.get_mut(t.0 as usize) {
                *b = 0;
            }
            self.pending.retain(|p| p.id != t);
            self.spaces.retain(|s| s.id != t);
            self.strips.retain(|(id, _)| *id != t);
            self.freed.push(t);
        }
    }

    pub(crate) fn push_quad(&mut self, tex: u32, inst: Inst) {
        self.push(tex, Body::Quad(inst));
    }

    /// Dreiecke aus `verts` (Quelle in Textur-Pixeln, wird hier auf Anteile umgerechnet) und `idx`.
    pub(crate) fn push_mesh(&mut self, tex: u32, size: (f32, f32), verts: &[Vertex], idx: &[u16]) {
        let base = self.verts.len() as u32;
        let l = self.scene_light().unwrap_or([1.0; 3]);
        self.verts.extend(verts.iter().map(|v| Vertex {
            uv: [v.uv[0] / size.0, v.uv[1] / size.1],
            color: premul([v.color[0] * l[0], v.color[1] * l[1], v.color[2] * l[2], v.color[3]]),
            ..*v
        }));
        let first = self.raw_idx.len() as u32;
        let n = verts.len() as u32;
        self.raw_idx
            .extend(idx.iter().map(|&i| base + u32::from(i).min(n.saturating_sub(1))));
        self.push(tex, Body::Tris(first, idx.len() as u32 / 3 * 3));
    }

    /// Dreiecke aus dem Form-Puffer `tris` in Vollfarbe (vormultipliziert); leert den Puffer.
    pub(crate) fn push_shape(&mut self, color: [f32; 4]) {
        let base = self.verts.len() as u32;
        let color = premul(color);
        self.verts.extend(self.tris.pos.iter().map(|&pos| Vertex {
            pos,
            uv: [0.0; 2],
            color,
        }));
        let first = self.raw_idx.len() as u32;
        self.raw_idx.extend(self.tris.idx.iter().map(|&i| base + i));
        let n = self.tris.idx.len() as u32;
        self.tris.clear();
        if n > 0 {
            self.push(SOLID, Body::Tris(first, n));
        }
    }

    /// Fluss-Aufruf (Vollfarbe-Schlüssel, eigener Run).
    pub(crate) fn push_river(&mut self, dst: Rect, u: &RiverUniforms) {
        self.raw_rivers.push(RiverCall { dst, u: *u });
        self.push(SOLID, Body::River(self.raw_rivers.len() as u32 - 1));
    }

    /// Spiegel-Aufruf (Vollfarbe-Schlüssel, eigener Run).
    pub(crate) fn push_mirror(&mut self, dst: Rect, u: &MirrorUniforms) {
        self.raw_mirrors.push(MirrorCall { dst, u: *u });
        self.push(SOLID, Body::Mirror(self.raw_mirrors.len() as u32 - 1));
    }

    fn push(&mut self, tex: u32, body: Body) {
        let seq = self.items.len() as u32;
        self.items.push(Item {
            layer: self.layer,
            clip: self.clip,
            tex,
            seq,
            blend: self.blend,
            body,
        });
    }
}

/// Gerade Farbe → vormultipliziert (wie `ColorScaleModeStraightAlpha` bei Ebitengine).
fn premul(c: [f32; 4]) -> [f32; 4] {
    [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]]
}

#[path = "batch_read.rs"]
mod read;
#[path = "batch_scene.rs"]
mod scene_calls;
#[path = "batch_wide.rs"]
mod wide;

#[cfg(test)]
#[path = "batch_tests.rs"]
mod tests;
