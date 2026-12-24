//! Hochladen: neue Texturen, Streifen, Glyphen, Instanzen, Ecken, Uniforms. Teil von `gpu.rs` (Zugriff auf die Felder von `Gfx`).

use super::super::setup::{bind_texture, write};
use super::{Gfx, TexSlot};
use crate::batch::Pending;
use crate::pixels::Space;
use crate::river::{RIVER_BYTES, pack_river};
use crate::{Filter, Frame, INST_BYTES, Strip, TexId, VERT_BYTES};

/// Nach so vielen Byte wartet das Hochladen auf die Grafikkarte, damit sie ihre Zwischenpuffer freigibt. Das trifft nur den
/// Programmstart; im Spiel kommt je Bild weit weniger.
const FLUSH: u64 = 64 << 20;

impl Gfx {
    pub(super) fn upload_pending(&mut self, frame: &mut Frame) {
        for p in frame.take_pending() {
            let slot = self.slot(&p);
            self.put(p.id, slot);
        }
        for s in frame.take_spaces() {
            let slot = self.space(&s);
            self.put(s.id, slot);
        }
        let mut waiting = 0;
        for (id, s) in frame.take_strips() {
            if let Some(Some(slot)) = self.texs.get(id.0 as usize) {
                self.strip(slot, &s);
                waiting += s.bytes();
            }
            if waiting >= FLUSH {
                self.queue.submit([]);
                // Ein Fehler hier hieße Gerät verloren; das meldet das Zeichnen
                let _ = self.device.poll(wgpu::PollType::wait_indefinitely());
                waiting = 0;
            }
        }
        if let Some((id, ups)) = frame.take_atlas_updates()
            && let Some(Some(slot)) = self.texs.get(id.0 as usize)
        {
            for u in ups {
                write(&self.queue, &slot.tex, (u.x, u.y, u.w, u.h), &u.rgba);
            }
        }
    }

    fn put(&mut self, id: TexId, slot: TexSlot) {
        let i = id.0 as usize;
        if self.texs.len() <= i {
            self.texs.resize_with(i + 1, || None);
        }
        self.texs[i] = Some(slot);
    }

    fn slot(&self, p: &Pending) -> TexSlot {
        let s = match p.filter {
            Filter::Linear => &self.linear,
            Filter::Nearest => &self.nearest,
        };
        let tex = filled(&self.device, &self.queue, (p.w, p.h), &p.rgba);
        TexSlot {
            bg: bind_texture(&self.device, &self.bgl, s, &tex),
            pair: self.scene.as_ref().map(|g| g.pair(&self.device, &tex, None)),
            tex,
            normal: None,
        }
    }

    fn space(&self, s: &Space) -> TexSlot {
        let d = &self.device;
        let tex = blank(d, (s.w, s.h), s.levels);
        let normal = s.normal.then(|| blank(d, (s.w, s.h), s.levels));
        TexSlot {
            bg: bind_texture(d, &self.bgl, &self.linear, &tex),
            pair: self.scene.as_ref().map(|g| g.pair(d, &tex, normal.as_ref())),
            tex,
            normal,
        }
    }

    fn strip(&self, slot: &TexSlot, s: &Strip) {
        let Some(texture) = (if s.normal {
            slot.normal.as_ref()
        } else {
            Some(&slot.tex)
        }) else {
            return;
        };
        let (w, px) = s.data();
        if px.is_empty() {
            return;
        }
        let rows = s.rows.end - s.rows.start;
        self.queue.write_texture(
            wgpu::TexelCopyTextureInfo {
                texture,
                mip_level: s.level,
                origin: wgpu::Origin3d {
                    x: 0,
                    y: s.rows.start,
                    z: 0,
                },
                aspect: wgpu::TextureAspect::All,
            },
            px,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(w * 4),
                rows_per_image: Some(rows),
            },
            wgpu::Extent3d {
                width: w,
                height: rows,
                depth_or_array_layers: 1,
            },
        );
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

/// Textur ohne Verkleinerungsstufen; zu kurze Daten lassen sie leer.
pub fn filled(device: &wgpu::Device, queue: &wgpu::Queue, (w, h): (u32, u32), px: &[u8]) -> wgpu::Texture {
    let (w, h) = (w.max(1), h.max(1));
    let tex = blank(device, (w, h), 1);
    if px.len() >= (w * h * 4) as usize {
        write(queue, &tex, (0, 0, w, h), px);
    }
    tex
}

/// Leere Textur mit `levels` Stufen.
fn blank(device: &wgpu::Device, (w, h): (u32, u32), levels: u32) -> wgpu::Texture {
    device.create_texture(&wgpu::TextureDescriptor {
        label: None,
        size: wgpu::Extent3d {
            width: w.max(1),
            height: h.max(1),
            depth_or_array_layers: 1,
        },
        mip_level_count: levels.max(1),
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format: wgpu::TextureFormat::Rgba8Unorm,
        usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
        view_formats: &[],
    })
}
