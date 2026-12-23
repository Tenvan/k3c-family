//! Durchgänge einer gemalten Szene.

use super::targets::Targets;
use super::{SceneGpu, textures};
use crate::backend::gpu::{TexSlot, begin_pass, scissor};
use crate::scene::PAINT_BYTES;
use crate::{Frame, Kind, Run, SceneCall};

/// Was die übrigen Zeichenaufrufe einer Szene brauchen (Rechtecke, Dreiecke, Bilder der Plattform).
pub struct Plain<'a> {
    pub inst: &'a wgpu::Buffer,
    pub verts: &'a wgpu::Buffer,
    pub idx: &'a wgpu::Buffer,
    pub white: &'a wgpu::BindGroup,
    pub texs: &'a [Option<TexSlot>],
}

/// Eine Szene mit ihren Draw-Calls, bereit zum Zeichnen.
pub struct Job<'a> {
    pub index: u32,
    pub runs: &'a [Run],
    pub frame: &'a Frame,
    pub plain: Plain<'a>,
}

type Px = (u32, u32, u32, u32);

/// Ende der Szene ab `at`: alle folgenden Draw-Calls mit derselben Ebene und demselben Ausschnitt.
pub fn scene_end(runs: &[Run], at: usize) -> usize {
    let (layer, clip) = (runs[at].layer, runs[at].clip);
    let same = |r: &&Run| r.layer == layer && r.clip == clip && r.kind != Kind::Scene;
    at + 1 + runs[at + 1..].iter().take_while(same).count()
}

/// Ausschnitt der Zelle auf einer um `n` verkleinerten Fläche, mit `pad` Pixeln Rand.
fn small((x, y, w, h): Px, n: u32, pad: u32, size: (u32, u32)) -> Px {
    let (lim_w, lim_h) = (size.0.div_ceil(n), size.1.div_ceil(n));
    let x0 = (x / n).saturating_sub(pad);
    let y0 = (y / n).saturating_sub(pad);
    let x1 = ((x + w).div_ceil(n) + pad).min(lim_w);
    let y1 = ((y + h).div_ceil(n) + pad).min(lim_h);
    (x0, y0, x1.saturating_sub(x0).max(1), y1.saturating_sub(y0).max(1))
}

fn colors<const N: usize>(
    enc: &mut wgpu::CommandEncoder,
    views: [&wgpu::TextureView; N],
    load: wgpu::LoadOp<wgpu::Color>,
) -> wgpu::RenderPass<'static> {
    let atts = views.map(|view| {
        Some(wgpu::RenderPassColorAttachment {
            view,
            depth_slice: None,
            resolve_target: None,
            ops: wgpu::Operations {
                load,
                store: wgpu::StoreOp::Store,
            },
        })
    });
    enc.begin_render_pass(&wgpu::RenderPassDescriptor {
        color_attachments: &atts,
        ..Default::default()
    })
    .forget_lifetime()
}

const BLACK: wgpu::LoadOp<wgpu::Color> = wgpu::LoadOp::Clear(wgpu::Color::TRANSPARENT);

impl SceneGpu {
    /// Zeichnet die Szene `job` und legt sie auf das Fenster `view`.
    pub fn draw(&self, device: &wgpu::Device, enc: &mut wgpu::CommandEncoder, view: &wgpu::TextureView, job: &Job) {
        let (Some(t), Some(bind)) = (&self.targets, &self.bind) else {
            return;
        };
        let call = &job.frame.scene_calls()[job.index as usize];
        let Some(area) = scissor(Some(call.scene.rect), t.size.0, t.size.1) else {
            return;
        };
        let offset = [(u64::from(job.index) * self.stride) as u32];
        self.lights(enc, t, (bind, &offset), call);
        self.shade(enc, t, (bind, &offset), job);
        self.rays(enc, t, (bind, &offset), area);
        self.world(device, enc, t, (bind, &offset), job);
        self.bloom(enc, t, (bind, &offset), area);
        let mut p = begin_pass(enc, view, wgpu::LoadOp::Load);
        p.set_pipeline(&self.pipes.finish);
        p.set_bind_group(0, Some(bind), &offset);
        p.set_bind_group(1, Some(&t.bind.finish), &[]);
        p.draw(0..6, 0..1);
    }

    /// Punktlichter in zwei kleine Flächen: Farbe und Richtung.
    fn lights(
        &self,
        enc: &mut wgpu::CommandEncoder,
        t: &Targets,
        (bind, offset): (&wgpu::BindGroup, &[u32]),
        call: &SceneCall,
    ) {
        let mut p = colors(enc, [&t.light.view, &t.direction.view], BLACK);
        if call.lamps.is_empty() {
            return;
        }
        p.set_pipeline(&self.pipes.lamp);
        p.set_bind_group(0, Some(bind), offset);
        p.set_vertex_buffer(0, self.lamps.buf.slice(..));
        p.draw(0..6, call.lamps.clone());
    }

    /// Verdeckung: alle Stücke, die Strahlen aufhalten.
    fn shade(
        &self,
        enc: &mut wgpu::CommandEncoder,
        t: &Targets,
        (bind, offset): (&wgpu::BindGroup, &[u32]),
        job: &Job,
    ) {
        let mut p = colors(enc, [&t.mask.view], BLACK);
        p.set_pipeline(&self.pipes.mask);
        p.set_bind_group(0, Some(bind), offset);
        p.set_bind_group(2, Some(&t.bind.light), &[]);
        p.set_vertex_buffer(0, self.pieces.buf.slice(..));
        let all = job.frame.paint_calls();
        for r in job.runs.iter().filter(|r| matches!(r.kind, Kind::Paint(_))) {
            let Some(pair) = self.pair_of(job, r) else {
                continue;
            };
            p.set_bind_group(1, Some(pair), &[]);
            for i in (r.first..r.first + r.count).filter(|i| all[*i as usize].covers) {
                p.draw(0..6, i..i + 1);
            }
        }
    }

    fn rays(&self, enc: &mut wgpu::CommandEncoder, t: &Targets, (bind, offset): (&wgpu::BindGroup, &[u32]), area: Px) {
        let mut p = colors(enc, [&t.rays.view], BLACK);
        let (x, y, w, h) = small(area, 4, 0, t.size);
        p.set_scissor_rect(x, y, w, h);
        p.set_pipeline(&self.pipes.rays);
        p.set_bind_group(0, Some(bind), offset);
        p.set_bind_group(1, Some(&t.bind.mask), &[]);
        p.draw(0..6, 0..1);
    }

    fn pair_of<'a>(&'a self, job: &Job<'a>, r: &Run) -> Option<&'a wgpu::BindGroup> {
        match r.tex {
            None => Some(&self.white),
            Some(id) => job.plain.texs.get(id.0 as usize)?.as_ref()?.pair.as_ref(),
        }
    }

    /// Das Bild der Welt in die große Fläche; Wasser unterbricht den Durchgang und liest eine Kopie.
    fn world(
        &self,
        device: &wgpu::Device,
        enc: &mut wgpu::CommandEncoder,
        t: &Targets,
        (bind, offset): (&wgpu::BindGroup, &[u32]),
        job: &Job,
    ) {
        let mut p = colors(enc, [&t.hdr.view], BLACK);
        let mut current: Option<Kind> = None;
        for r in job.runs {
            let Some((x, y, w, h)) = scissor(r.clip, t.size.0, t.size.1) else {
                continue;
            };
            if r.kind == Kind::Water {
                drop(p);
                copy(enc, t, (x, y, w, h));
                p = colors(enc, [&t.hdr.view], wgpu::LoadOp::Load);
                p.set_scissor_rect(x, y, w, h);
                self.water(device, &mut p, t, (bind, offset), job, r);
                current = None;
                continue;
            }
            p.set_scissor_rect(x, y, w, h);
            let range = r.first..r.first + r.count;
            match r.kind {
                Kind::Paint(art) => {
                    let Some(pair) = self.pair_of(job, r) else {
                        continue;
                    };
                    if !matches!(current, Some(Kind::Paint(_))) {
                        p.set_bind_group(0, Some(bind), offset);
                        p.set_bind_group(2, Some(&t.bind.light), &[]);
                        p.set_vertex_buffer(0, self.pieces.buf.slice(..));
                    }
                    p.set_pipeline(&self.pipes.paint[art as usize]);
                    p.set_bind_group(1, Some(pair), &[]);
                    p.draw(0..6, range);
                }
                Kind::Quads | Kind::Tris => self.plain(&mut p, job, r, range),
                Kind::River | Kind::Mirror | Kind::Scene | Kind::Water => continue,
            }
            current = Some(r.kind);
        }
    }

    /// Rechtecke und Dreiecke ohne Licht (Anzeigen in der Welt, Wetter, Abblenden).
    fn plain(&self, p: &mut wgpu::RenderPass<'_>, job: &Job, r: &Run, range: std::ops::Range<u32>) {
        let bg = match r.tex {
            None => job.plain.white,
            Some(id) => match job.plain.texs.get(id.0 as usize) {
                Some(Some(slot)) => &slot.bg,
                _ => return,
            },
        };
        let tris = r.kind == Kind::Tris;
        p.set_pipeline(&self.pipes.plain[usize::from(tris)][r.blend as usize]);
        p.set_bind_group(0, Some(bg), &[]);
        if tris {
            p.set_vertex_buffer(0, job.plain.verts.slice(..));
            p.set_index_buffer(job.plain.idx.slice(..), wgpu::IndexFormat::Uint32);
            p.draw_indexed(range, 0, 0..1);
        } else {
            p.set_vertex_buffer(0, job.plain.inst.slice(..));
            p.draw(0..6, range);
        }
    }

    fn water(
        &self,
        device: &wgpu::Device,
        p: &mut wgpu::RenderPass<'_>,
        t: &Targets,
        (bind, offset): (&wgpu::BindGroup, &[u32]),
        job: &Job,
        r: &Run,
    ) {
        let Some(Some(strokes)) = r.tex.and_then(|id| job.plain.texs.get(id.0 as usize)) else {
            return;
        };
        let view = strokes.tex.create_view(&Default::default());
        p.set_pipeline(&self.pipes.water);
        p.set_bind_group(0, Some(bind), offset);
        p.set_bind_group(
            1,
            Some(&textures(device, &self.layouts.pair, &[&t.copy.view, &view])),
            &[],
        );
        p.set_bind_group(2, Some(&t.bind.light), &[]);
        p.draw(0..6, 0..1);
    }

    /// Leuchten: helle Stellen herausziehen, nah (Viertel) und weit (Sechzehntel) weichzeichnen.
    fn bloom(&self, enc: &mut wgpu::CommandEncoder, t: &Targets, (bind, offset): (&wgpu::BindGroup, &[u32]), area: Px) {
        let (b, pipes) = (&t.bind, &self.pipes);
        let steps = [
            (&pipes.bright, &b.from_hdr, &t.bright, 4),
            (&pipes.across, &b.from_bright, &t.near[0], 4),
            (&pipes.down, &b.from_near[0], &t.near[1], 4),
            (&pipes.across, &b.from_near[1], &t.far[0], 16),
            (&pipes.down, &b.from_far[0], &t.far[1], 16),
        ];
        for (pipe, from, to, n) in steps {
            let mut p = colors(enc, [&to.view], BLACK);
            let (x, y, w, h) = small(area, n, 0, t.size);
            p.set_scissor_rect(x, y, w, h);
            p.set_pipeline(pipe);
            p.set_bind_group(0, Some(bind), offset);
            p.set_bind_group(1, Some(from), &[]);
            p.draw(0..3, 0..1);
        }
    }
}

/// Kopiert die Zelle der großen Fläche für das Wasser.
fn copy(enc: &mut wgpu::CommandEncoder, t: &Targets, (x, y, w, h): Px) {
    let info = |texture| wgpu::TexelCopyTextureInfo {
        texture,
        mip_level: 0,
        origin: wgpu::Origin3d { x, y, z: 0 },
        aspect: wgpu::TextureAspect::All,
    };
    enc.copy_texture_to_texture(
        info(&t.hdr.tex),
        info(&t.copy.tex),
        wgpu::Extent3d {
            width: w,
            height: h,
            depth_or_array_layers: 1,
        },
    );
}

const _: () = assert!(PAINT_BYTES.is_multiple_of(16));
