//! wgpu-Seite: Gerät, Ziel (Fenster oder Bild), Texturen, Zeichnen eines [`Frame`] (Instanzen und Dreiecke im Wechsel nach
//! Draw-Call-Reihenfolge). Aufbau der Pipelines und Puffer in `setup.rs`, Fensterfläche in `surface.rs`, gemalte Szenen in
//! `scene/`, Hochladen von Bildern und Puffern in `gpu_upload.rs`, Aufnahme ohne Fenster in `gpu_shot.rs`.

use std::sync::Arc;

use winit::window::Window;

use super::mirror_setup::mirror_stride;
use super::scene::SceneGpu;
use super::scene::passes::{Job, Plain, scene_end};
use super::setup::{Grow, bind_layout, pipeline, river_layout, river_pipelines, river_stride, sampler, upload};
use super::surface::tune_config;
use crate::{Blend, Frame, Kind, LOGICAL, Rect, Run};

const CLEAR: wgpu::Color = wgpu::Color {
    r: 0.118,
    g: 0.118,
    b: 0.235,
    a: 1.0,
};
const START_BYTES: u64 = 1 << 18;

#[path = "gpu_mirror.rs"]
mod mirror;
#[path = "gpu_shot.rs"]
mod shot;
#[path = "gpu_upload.rs"]
mod upload;
use mirror::init_mirror;
pub use shot::Offscreen;
pub use upload::filled;

/// Wohin gezeichnet wird.
enum Target {
    Window(wgpu::Surface<'static>),
    Image(wgpu::Texture),
}

/// Eine hochgeladene Textur: für die üblichen Aufrufe (`bg`) und als Paar aus Farbe und Normalen für gemalte Stücke.
pub struct TexSlot {
    pub tex: wgpu::Texture,
    /// Normalen, wenn das Bild in Streifen kommt
    pub normal: Option<wgpu::Texture>,
    pub bg: wgpu::BindGroup,
    pub pair: Option<wgpu::BindGroup>,
}

pub struct Gfx {
    target: Target,
    device: wgpu::Device,
    queue: wgpu::Queue,
    config: wgpu::SurfaceConfiguration,
    /// Pipelines je (Art, Mischung): `[Quads, Tris][Over, Multiply]`.
    pipes: [[wgpu::RenderPipeline; 2]; 2],
    bgl: wgpu::BindGroupLayout,
    /// Fluss-Shader (B-1072): Pipelines je Mischung; `None`, wenn der Shader nicht übersetzt (Fluss-Aufrufe entfallen).
    river_pipes: Option<[wgpu::RenderPipeline; 2]>,
    river_bgl: wgpu::BindGroupLayout,
    river_stride: u64,
    river_u: Grow,
    /// Bind-Group über `river_u`, je Bild neu (der Puffer kann gewachsen sein).
    river_bg: Option<wgpu::BindGroup>,
    /// Spiegel (RU55.3, gpu_mirror.rs): Pipeline nur mit kopierbarer Fläche; Zwischentextur lazy in Flächengröße.
    mirror_pipe: Option<wgpu::RenderPipeline>,
    mirror_bgl: wgpu::BindGroupLayout,
    mirror_stride: u64,
    mirror_u: Grow,
    mirror_tex: Option<(wgpu::Texture, wgpu::TextureView)>,
    mirror_bg: Option<wgpu::BindGroup>,
    linear: wgpu::Sampler,
    nearest: wgpu::Sampler,
    white: wgpu::BindGroup,
    /// Je `TexId` die Textur; `None` = freigegeben oder nie hochgeladen.
    texs: Vec<Option<TexSlot>>,
    /// Gemalte Szene; `None`, wenn ihre Shader nicht übersetzen.
    scene: Option<SceneGpu>,
    inst: Grow,
    verts: Grow,
    idx: Grow,
    scratch: Vec<u8>,
}

impl Gfx {
    /// Erzeugt Gerät und Pipelines für `win`; liefert zusätzlich den Namen des Backends (Vulkan, Dx12 …).
    pub fn new(win: Arc<Window>, novsync: bool) -> Result<(Self, String), String> {
        let desc = wgpu::InstanceDescriptor::new_without_display_handle_from_env();
        let inst = wgpu::Instance::new(desc);
        let surface = inst.create_surface(win.clone()).map_err(|e| e.to_string())?;
        let opts = wgpu::RequestAdapterOptions {
            compatible_surface: Some(&surface),
            ..Default::default()
        };
        let adapter = pollster::block_on(inst.request_adapter(&opts)).map_err(|e| e.to_string())?;
        let backend = format!("{:?}", adapter.get_info().backend);
        // Kleine Speicherblöcke: Mit den üblichen (bis 256 MiB) lägen bei vielen Blättern einige Hundert MiB brach
        let wants = wgpu::DeviceDescriptor {
            memory_hints: wgpu::MemoryHints::MemoryUsage,
            ..Default::default()
        };
        let (device, queue) = pollster::block_on(adapter.request_device(&wants)).map_err(|e| e.to_string())?;
        let size = win.inner_size();
        let mut config = surface
            .get_default_config(&adapter, size.width.max(1), size.height.max(1))
            .ok_or("Surface nicht nutzbar")?;
        let copy_src = tune_config(&mut config, &surface.get_capabilities(&adapter), novsync);
        surface.configure(&device, &config);
        Ok((
            Self::build(device, queue, config, Target::Window(surface), copy_src),
            backend,
        ))
    }

    /// Pipelines, Puffer und feste Bilder für ein Ziel mit Größe und Format aus `config`.
    fn build(
        device: wgpu::Device,
        queue: wgpu::Queue,
        config: wgpu::SurfaceConfiguration,
        target: Target,
        copy_src: bool,
    ) -> Self {
        let bgl = bind_layout(&device);
        let linear = sampler(&device, wgpu::FilterMode::Linear);
        let nearest = sampler(&device, wgpu::FilterMode::Nearest);
        let (_, white) = upload(&device, &queue, &bgl, &linear, (1, 1), &[255; 4]);
        use wgpu::BufferUsages as U;
        let river_bgl = river_layout(&device);
        let river_pipes = river_pipelines(&device, &river_bgl, config.format);
        let (mirror_bgl, mirror_pipe) = init_mirror(&device, &config, copy_src);
        Self {
            mirror_pipe,
            mirror_stride: mirror_stride(&device),
            mirror_u: Grow::new(&device, "spiegel", U::UNIFORM, START_BYTES),
            mirror_tex: None,
            mirror_bg: None,
            mirror_bgl,
            river_stride: river_stride(&device),
            river_u: Grow::new(&device, "fluss", U::UNIFORM, START_BYTES),
            river_bg: None,
            river_pipes,
            river_bgl,
            pipes: [false, true].map(|tris| {
                [Blend::Over, Blend::Multiply].map(|mode| pipeline(&device, &bgl, config.format, (tris, mode)))
            }),
            scene: SceneGpu::new(&device, &queue, &bgl, config.format),
            inst: Grow::new(&device, "instanzen", U::VERTEX, START_BYTES),
            verts: Grow::new(&device, "ecken", U::VERTEX, START_BYTES),
            idx: Grow::new(&device, "indizes", U::INDEX, START_BYTES),
            target,
            device,
            queue,
            config,
            bgl,
            linear,
            nearest,
            white,
            texs: Vec::new(),
            scratch: Vec::new(),
        }
    }

    pub fn resize(&mut self, w: u32, h: u32) {
        self.config.width = w.max(1);
        self.config.height = h.max(1);
        if let Target::Window(surface) = &self.target {
            surface.configure(&self.device, &self.config);
        }
        self.mirror_tex = None;
        if let Some(s) = &mut self.scene {
            s.resized();
        }
    }

    /// Ob der Spiegel zeichnen kann (Pipeline steht, Fläche ist kopierbar).
    pub fn mirror_ok(&self) -> bool {
        self.mirror_pipe.is_some()
    }

    /// Ob gemalte Szenen gehen (alle Shader übersetzt).
    pub fn scene_ok(&self) -> bool {
        self.scene.is_some()
    }

    /// Lädt neue Texturen hoch, schreibt Instanzen und Dreiecke, zeichnet ein Bild und gibt danach
    /// freigegebene Texturen frei. `pre_present` läuft unmittelbar vor `present` (Messpunkt der CPU-Zeit).
    pub fn render(&mut self, frame: &mut Frame, pre_present: impl FnOnce()) {
        self.upload_pending(frame);
        self.fill_buffers(frame);
        let st = match &self.target {
            Target::Image(tex) => {
                self.submit(tex, frame);
                None
            }
            Target::Window(surface) => match surface.get_current_texture() {
                wgpu::CurrentSurfaceTexture::Success(t) | wgpu::CurrentSurfaceTexture::Suboptimal(t) => Some(t),
                wgpu::CurrentSurfaceTexture::Outdated | wgpu::CurrentSurfaceTexture::Lost => {
                    surface.configure(&self.device, &self.config);
                    None
                }
                _ => None,
            },
        };
        if let Some(st) = st {
            self.submit(&st.texture, frame);
            pre_present();
            self.queue.present(st);
        }
        for t in frame.take_freed() {
            if let Some(slot) = self.texs.get_mut(t.0 as usize) {
                *slot = None;
            }
        }
        // Das nächste Bild zeichnet im Seitenverhältnis dieses Ziels
        frame.set_window(self.config.width, self.config.height);
    }

    /// Zeichnet das Bild in `tex` und schickt es an die GPU.
    fn submit(&self, tex: &wgpu::Texture, frame: &Frame) {
        let view = tex.create_view(&Default::default());
        let mut enc = self.device.create_command_encoder(&Default::default());
        self.draw(&mut enc, (&view, tex), frame);
        self.queue.submit([enc.finish()]);
    }

    fn draw(&self, enc: &mut wgpu::CommandEncoder, (view, tex): (&wgpu::TextureView, &wgpu::Texture), frame: &Frame) {
        let mut p = begin_pass(enc, view, wgpu::LoadOp::Clear(CLEAR));
        let (sw, sh) = (self.config.width, self.config.height);
        let mut current = None;
        let (runs, mut skip) = (frame.runs(), 0);
        for (i, r) in runs.iter().enumerate() {
            if i < skip {
                continue;
            }
            if r.kind == Kind::Scene {
                // Die gemalte Szene zeichnet ihre Aufrufe selbst, in eigene Flächen.
                skip = scene_end(runs, i);
                drop(p);
                self.draw_scene(enc, view, &runs[i..skip], frame);
                p = begin_pass(enc, view, wgpu::LoadOp::Load);
                current = None;
                continue;
            }
            let Some(sc) = scissor(r.clip, sw, sh) else {
                continue;
            };
            match r.kind {
                // Pipeline und Gruppe 0 gehören danach dem Fluss: der nächste Run setzt alles neu.
                Kind::River if self.draw_river(&mut p, r, sc) => current = None,
                Kind::Mirror => {
                    if let Some(call) = self.mirror_call(frame, r) {
                        // Das bisher Gezeichnete über der Gehlinie wandert in die Zwischentextur: neuer Durchgang ohne Löschen.
                        drop(p);
                        self.copy_strip(enc, tex, call);
                        p = begin_pass(enc, view, wgpu::LoadOp::Load);
                        self.draw_mirror(&mut p, r.first, sc);
                        current = None;
                    }
                }
                Kind::Quads | Kind::Tris => self.draw_batch(&mut p, r, sc, &mut current),
                // Gemaltes gibt es nur innerhalb einer Szene.
                Kind::River | Kind::Scene | Kind::Paint(_) | Kind::Water => {}
            }
        }
    }

    /// Zeichnet ein Bündel Rechtecke oder Dreiecke; `current` = zuletzt gesetzte Pipeline (Dreiecke, Mischung).
    fn draw_batch(
        &self,
        p: &mut wgpu::RenderPass<'_>,
        r: &Run,
        (x, y, w, h): (u32, u32, u32, u32),
        current: &mut Option<(bool, Blend)>,
    ) {
        let bg = match r.tex {
            None => &self.white,
            Some(t) => match self.texs.get(t.0 as usize) {
                Some(Some(slot)) => &slot.bg,
                _ => return,
            },
        };
        let tris = r.kind == Kind::Tris;
        if *current != Some((tris, r.blend)) {
            if current.map(|c| c.0) != Some(tris) {
                if tris {
                    p.set_vertex_buffer(0, self.verts.buf.slice(..));
                    p.set_index_buffer(self.idx.buf.slice(..), wgpu::IndexFormat::Uint32);
                } else {
                    p.set_vertex_buffer(0, self.inst.buf.slice(..));
                }
            }
            *current = Some((tris, r.blend));
            p.set_pipeline(&self.pipes[usize::from(tris)][r.blend as usize]);
        }
        p.set_scissor_rect(x, y, w, h);
        p.set_bind_group(0, Some(bg), &[]);
        let range = r.first..r.first + r.count;
        if tris {
            p.draw_indexed(range, 0, 0..1);
        } else {
            p.draw(0..6, range);
        }
    }

    /// Zeichnet eine gemalte Szene; `runs[0]` ist ihr Beginn.
    fn draw_scene(&self, enc: &mut wgpu::CommandEncoder, view: &wgpu::TextureView, runs: &[Run], frame: &Frame) {
        let Some(scene) = &self.scene else {
            return;
        };
        let plain = Plain {
            inst: &self.inst.buf,
            verts: &self.verts.buf,
            idx: &self.idx.buf,
            white: &self.white,
            texs: &self.texs,
        };
        let job = Job {
            index: runs[0].first,
            runs: &runs[1..],
            frame,
            plain,
        };
        scene.draw(&self.device, enc, view, &job);
    }

    /// Zeichnet einen Fluss-Aufruf; `false`, wenn der Shader fehlt.
    fn draw_river(&self, p: &mut wgpu::RenderPass<'_>, r: &Run, (x, y, w, h): (u32, u32, u32, u32)) -> bool {
        let (Some(pipes), Some(bg)) = (&self.river_pipes, &self.river_bg) else {
            return false;
        };
        p.set_pipeline(&pipes[r.blend as usize]);
        p.set_scissor_rect(x, y, w, h);
        p.set_bind_group(0, Some(bg), &[(u64::from(r.first) * self.river_stride) as u32]);
        p.draw(0..6, 0..1);
        true
    }
}

/// Beginnt einen Durchgang auf `view` mit der Anfangs-Operation `load` (Löschen im ersten, Laden nach einem Spiegel).
pub fn begin_pass<'e>(
    enc: &'e mut wgpu::CommandEncoder,
    view: &wgpu::TextureView,
    load: wgpu::LoadOp<wgpu::Color>,
) -> wgpu::RenderPass<'e> {
    let att = wgpu::RenderPassColorAttachment {
        view,
        depth_slice: None,
        resolve_target: None,
        ops: wgpu::Operations {
            load,
            store: wgpu::StoreOp::Store,
        },
    };
    enc.begin_render_pass(&wgpu::RenderPassDescriptor {
        color_attachments: &[Some(att)],
        ..Default::default()
    })
}

/// Ausschnitt in logischen Einheiten → Scissor in Pixeln der Surface (gleiche Streckung wie der Shader);
/// `None` bei leerer Fläche.
pub fn scissor(clip: Option<Rect>, sw: u32, sh: u32) -> Option<(u32, u32, u32, u32)> {
    let Some(c) = clip else {
        return Some((0, 0, sw, sh));
    };
    let (kx, ky) = (sw as f32 / LOGICAL.0, sh as f32 / LOGICAL.1);
    let x0 = (c.x * kx).round().clamp(0.0, sw as f32) as u32;
    let y0 = (c.y * ky).round().clamp(0.0, sh as f32) as u32;
    let x1 = ((c.x + c.w) * kx).round().clamp(0.0, sw as f32) as u32;
    let y1 = ((c.y + c.h) * ky).round().clamp(0.0, sh as f32) as u32;
    (x1 > x0 && y1 > y0).then_some((x0, y0, x1 - x0, y1 - y0))
}

#[cfg(test)]
#[path = "gpu_tests.rs"]
mod tests;
