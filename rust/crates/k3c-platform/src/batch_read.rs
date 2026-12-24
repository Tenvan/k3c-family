//! Lesen des fertigen Bildes nach [`Frame::finish`]: Draw-Calls und Puffer für das Backend.

use super::{Frame, INST_BYTES, Inst, MirrorCall, Pending, RiverCall, Run, SceneCall, VERT_BYTES, Vertex};
use crate::pixels::Space;
use crate::scene::{Lamp, PaintInst};
use crate::ttf::AtlasUpdate;
use crate::{Strip, TexId};

impl Frame {
    pub fn runs(&self) -> &[Run] {
        &self.runs
    }

    pub fn instance_count(&self) -> usize {
        self.quads.len()
    }

    /// Instanzen in Zeichenreihenfolge (nach `finish`).
    pub fn instances(&self) -> impl Iterator<Item = &Inst> {
        self.quads.iter()
    }

    /// Ecken der Dreiecke (Quelle schon als Anteil der Textur).
    pub fn vertices(&self) -> &[Vertex] {
        &self.verts
    }

    /// Indizes der Dreiecke in Zeichenreihenfolge (nach `finish`).
    pub fn indices(&self) -> &[u32] {
        &self.idx
    }

    /// Fluss-Aufrufe in Zeichenreihenfolge (nach `finish`); ein [`Kind::River`]-Run zeigt mit `first` auf einen.
    pub fn river_calls(&self) -> &[RiverCall] {
        &self.rivers
    }

    /// Spiegel-Aufrufe in Zeichenreihenfolge (nach `finish`); ein [`Kind::Mirror`]-Run zeigt mit `first` auf einen.
    pub fn mirror_calls(&self) -> &[MirrorCall] {
        &self.mirrors
    }

    /// Das Backend meldet, ob es den Spiegel kann (Standard ja); ohne ihn zeichnet das Spiel die Wellen.
    pub fn set_mirror_support(&mut self, ok: bool) {
        self.no_mirror = !ok;
    }

    /// Schreibt die Instanzen als Bytes (`INST_BYTES` je Stück) in `out`.
    pub fn write_instances(&self, out: &mut [u8]) {
        let (chunks, _) = out.as_chunks_mut::<INST_BYTES>();
        for (chunk, i) in chunks.iter_mut().zip(&self.quads) {
            put_floats(chunk, i.m.iter().chain(&i.t).chain(&i.c).chain(&i.uv));
        }
    }

    /// Schreibt die Ecken als Bytes (`VERT_BYTES` je Stück) in `out`.
    pub fn write_vertices(&self, out: &mut [u8]) {
        let (chunks, _) = out.as_chunks_mut::<VERT_BYTES>();
        for (chunk, v) in chunks.iter_mut().zip(&self.verts) {
            put_floats(chunk, v.pos.iter().chain(&v.uv).chain(&v.color));
        }
    }

    /// Texturen, die das Backend noch hochladen muss.
    pub fn take_pending(&mut self) -> std::vec::Drain<'_, Pending> {
        self.pending.drain(..)
    }

    /// Neue Plätze für Bilder in Streifen (vor [`Frame::take_strips`]).
    pub fn take_spaces(&mut self) -> std::vec::Drain<'_, Space> {
        self.spaces.drain(..)
    }

    /// Streifen dieses Bilds.
    pub fn take_strips(&mut self) -> std::vec::Drain<'_, (TexId, Strip)> {
        self.strips.drain(..)
    }

    /// Texturen, die das Backend am Bildende freigeben soll.
    pub fn take_freed(&mut self) -> std::vec::Drain<'_, TexId> {
        self.freed.drain(..)
    }

    /// Neue Glyphen für die Atlas-Textur (nach dem Hochladen der Textur einzuspielen).
    pub fn take_atlas_updates(&mut self) -> Option<(TexId, std::vec::Drain<'_, AtlasUpdate>)> {
        Some((self.atlas_tex?, self.atlas_updates.drain(..)))
    }

    /// Gemalte Szenen in Aufrufreihenfolge; ein [`super::Kind::Scene`]-Run zeigt mit `first` auf eine.
    pub fn scene_calls(&self) -> &[SceneCall] {
        &self.scenes
    }

    /// Punktlichter aller Szenen.
    pub fn lamps(&self) -> &[Lamp] {
        &self.lamps
    }

    /// Gemalte Stücke in Zeichenreihenfolge (nach `finish`).
    pub fn paint_calls(&self) -> &[PaintInst] {
        &self.paints
    }

    /// Das Backend meldet, ob es gemalte Szenen kann (Standard ja); ohne sie zeichnet das Spiel den Papierschnitt.
    pub fn set_scene_support(&mut self, ok: bool) {
        self.no_scene = !ok;
    }
}

fn put_floats<'a, const N: usize>(chunk: &mut [u8; N], floats: impl Iterator<Item = &'a f32>) {
    let (cells, _) = chunk.as_chunks_mut::<4>();
    for (cell, v) in cells.iter_mut().zip(floats) {
        *cell = v.to_ne_bytes();
    }
}
