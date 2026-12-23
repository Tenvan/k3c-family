//! Hochladen: neue Texturen, Glyphen, Instanzen, Ecken, Uniforms. Teil von `gpu.rs` (Zugriff auf die Felder von `Gfx`).

use super::super::mips;
use super::super::setup::{bind_texture, write};
use super::{Gfx, TexSlot};
use crate::batch::Pending;
use crate::river::{RIVER_BYTES, pack_river};
use crate::{Filter, Frame, INST_BYTES, VERT_BYTES};

impl Gfx {
    pub(super) fn upload_pending(&mut self, frame: &mut Frame) {
        for p in frame.take_pending() {
            let i = p.id.0 as usize;
            if self.texs.len() <= i {
                self.texs.resize_with(i + 1, || None);
            }
            self.texs[i] = Some(self.slot(&p));
        }
        if let Some((id, ups)) = frame.take_atlas_updates()
            && let Some(Some(slot)) = self.texs.get(id.0 as usize)
        {
            for u in ups {
                write(&self.queue, &slot.tex, (u.x, u.y, u.w, u.h), &u.rgba);
            }
        }
    }

    fn slot(&self, p: &Pending) -> TexSlot {
        let (d, q, size) = (&self.device, &self.queue, (p.w, p.h));
        let s = match p.filter {
            Filter::Linear => &self.linear,
            Filter::Nearest => &self.nearest,
        };
        let tex = mips::upload(d, q, size, &p.rgba, p.mips);
        let normal = p.normal.as_ref().map(|n| mips::upload(d, q, size, n, p.mips));
        TexSlot {
            bg: bind_texture(d, &self.bgl, s, &tex),
            pair: self.scene.as_ref().map(|g| g.pair(d, &tex, normal.as_ref())),
            tex,
        }
    }

    /// Schreibt die Uniforms der Fluss-Aufrufe (ein Abstand `river_stride` je Aufruf) und bindet sie.
    fn fill_rivers(&mut self, frame: &Frame) {
        let calls = frame.river_calls();
        self.river_bg = None;
        if calls.is_empty() || self.river_pipes.is_none() {
            return;
        }
        let stride = self.river_stride as usize;
        self.river_u.reserve(&self.device, (calls.len() * stride) as u64);
        self.scratch.clear();
        self.scratch.resize(calls.len() * stride, 0);
        for (c, slot) in calls.iter().zip(self.scratch.chunks_mut(stride)) {
            pack_river(c, slot);
        }
        self.queue.write_buffer(&self.river_u.buf, 0, &self.scratch);
        self.river_bg = Some(self.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("fluss"),
            layout: &self.river_bgl,
            entries: &[wgpu::BindGroupEntry {
                binding: 0,
                resource: wgpu::BindingResource::Buffer(wgpu::BufferBinding {
                    buffer: &self.river_u.buf,
                    offset: 0,
                    size: wgpu::BufferSize::new(RIVER_BYTES as u64),
                }),
            }],
        }));
    }

    pub(super) fn fill_buffers(&mut self, frame: &Frame) {
        let n = frame.instance_count() * INST_BYTES;
        if n > 0 {
            self.inst.reserve(&self.device, n as u64);
            self.scratch.resize(n, 0);
            frame.write_instances(&mut self.scratch);
            self.queue.write_buffer(&self.inst.buf, 0, &self.scratch);
        }
        let n = frame.vertices().len() * VERT_BYTES;
        if n > 0 {
            self.verts.reserve(&self.device, n as u64);
            self.scratch.resize(n, 0);
            frame.write_vertices(&mut self.scratch);
            self.queue.write_buffer(&self.verts.buf, 0, &self.scratch);
        }
        self.fill_rivers(frame);
        self.fill_mirrors(frame);
        if let Some(s) = &mut self.scene {
            s.fill(
                &self.device,
                &self.queue,
                frame,
                (self.config.width, self.config.height),
            );
        }
        let idx = frame.indices();
        if !idx.is_empty() {
            let n = idx.len() * 4;
            self.idx.reserve(&self.device, n as u64);
            self.scratch.clear();
            self.scratch.extend(idx.iter().flat_map(|i| i.to_ne_bytes()));
            self.queue.write_buffer(&self.idx.buf, 0, &self.scratch);
        }
    }
}
