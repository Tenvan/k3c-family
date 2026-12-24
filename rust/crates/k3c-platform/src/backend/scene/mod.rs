//! Gemalte Szene auf der GPU (Entscheidung 015): Layouts, Puffer und Flächen. Ablauf je Zelle in `passes.rs`:
//! Punktlichter → Verdeckung → Strahlen → Bild mit Überstrahlung (Wasser spiegelt es) → Leuchten → Farbstimmung aufs Fenster.

mod noise;
pub mod passes;
mod pipes;
mod targets;

use super::setup::Grow;
use crate::scene::{LAMP_BYTES, PAINT_BYTES, SCENE_BYTES, put_rows};
use crate::{Frame, log};

use pipes::Pipes;
use targets::{Targets, scene_size, textures};

pub struct Layouts {
    pub scene: wgpu::BindGroupLayout,
    /// Farbe und Normalen eines Bildes.
    pub pair: wgpu::BindGroupLayout,
    /// Licht, Richtung, Strahlen.
    pub light: wgpu::BindGroupLayout,
    pub single: wgpu::BindGroupLayout,
    pub post: wgpu::BindGroupLayout,
}

/// Layout aus `n` filterbaren Texturen für den Fragment-Teil.
fn texture_layout(device: &wgpu::Device, n: u32) -> wgpu::BindGroupLayout {
    let entries: Vec<_> = (0..n)
        .map(|binding| wgpu::BindGroupLayoutEntry {
            binding,
            visibility: wgpu::ShaderStages::FRAGMENT,
            ty: wgpu::BindingType::Texture {
                sample_type: wgpu::TextureSampleType::Float { filterable: true },
                view_dimension: wgpu::TextureViewDimension::D2,
                multisampled: false,
            },
            count: None,
        })
        .collect();
    device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("gemalt"),
        entries: &entries,
    })
}

fn scene_layout(device: &wgpu::Device) -> wgpu::BindGroupLayout {
    let entry = |binding, visibility, ty| wgpu::BindGroupLayoutEntry {
        binding,
        visibility,
        ty,
        count: None,
    };
    let sampler = wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering);
    let texture = wgpu::BindingType::Texture {
        sample_type: wgpu::TextureSampleType::Float { filterable: true },
        view_dimension: wgpu::TextureViewDimension::D2,
        multisampled: false,
    };
    let uniform = wgpu::BindingType::Buffer {
        ty: wgpu::BufferBindingType::Uniform,
        has_dynamic_offset: true,
        min_binding_size: wgpu::BufferSize::new(SCENE_BYTES as u64),
    };
    device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("szene"),
        entries: &[
            entry(0, wgpu::ShaderStages::VERTEX_FRAGMENT, uniform),
            entry(1, wgpu::ShaderStages::FRAGMENT, sampler),
            entry(2, wgpu::ShaderStages::FRAGMENT, sampler),
            entry(3, wgpu::ShaderStages::FRAGMENT, texture),
        ],
    })
}

impl Layouts {
    fn new(device: &wgpu::Device) -> Self {
        Self {
            scene: scene_layout(device),
            pair: texture_layout(device, 2),
            light: texture_layout(device, 3),
            single: texture_layout(device, 1),
            post: texture_layout(device, 3),
        }
    }
}

fn smooth_sampler(device: &wgpu::Device, mode: wgpu::AddressMode) -> wgpu::Sampler {
    device.create_sampler(&wgpu::SamplerDescriptor {
        address_mode_u: mode,
        address_mode_v: mode,
        mag_filter: wgpu::FilterMode::Linear,
        min_filter: wgpu::FilterMode::Linear,
        mipmap_filter: wgpu::MipmapFilterMode::Linear,
        ..Default::default()
    })
}

/// Alles, was die gemalte Szene auf der GPU hält.
pub struct SceneGpu {
    pub layouts: Layouts,
    pipes: Pipes,
    repeat: wgpu::Sampler,
    clamp: wgpu::Sampler,
    noise: wgpu::TextureView,
    /// Flache Normale für Bilder ohne Normalen.
    flat: wgpu::TextureView,
    white: wgpu::BindGroup,
    uniform: Grow,
    stride: u64,
    pieces: Grow,
    lamps: Grow,
    targets: Option<Targets>,
    /// Bind-Group über `uniform`; neu, sobald der Puffer gewachsen ist.
    bind: Option<wgpu::BindGroup>,
    bytes: Vec<u8>,
}

impl SceneGpu {
    /// Baut Pipelines und feste Bilder; `None` (mit Meldung), wenn ein Shader nicht übersetzt: Dann bleibt der Papierschnitt.
    pub fn new(
        device: &wgpu::Device,
        queue: &wgpu::Queue,
        plain: &wgpu::BindGroupLayout,
        window: wgpu::TextureFormat,
    ) -> Option<Self> {
        let layouts = Layouts::new(device);
        // Auch was erst der Treiber ablehnt (Format, Grenze), führt zum Papierschnitt statt zum Abbruch
        let scope = device.push_error_scope(wgpu::ErrorFilter::Validation);
        let built = pipes::build(device, &layouts, plain, window);
        let refused = pollster::block_on(scope.pop());
        let pipes = built
            .and_then(|p| refused.map_or(Ok(p), |e| Err(e.to_string())))
            .map_err(|e| {
                log::error(
                    "❌ Gemalte Szene übersetzt nicht, Papierschnitt statt dessen",
                    &[("err", &e)],
                )
            })
            .ok()?;
        let image = |size: (u32, u32), px: &[u8]| {
            super::mips::upload(device, queue, size, px, false).create_view(&Default::default())
        };
        let (flat, white) = (image((1, 1), &[128, 128, 128, 255]), image((1, 1), &[255; 4]));
        let align = u64::from(device.limits().min_uniform_buffer_offset_alignment).max(1);
        use wgpu::BufferUsages as U;
        Some(Self {
            pipes,
            repeat: smooth_sampler(device, wgpu::AddressMode::Repeat),
            clamp: smooth_sampler(device, wgpu::AddressMode::ClampToEdge),
            noise: image((noise::SIZE, noise::SIZE), &noise::pixels()),
            white: textures(device, &layouts.pair, &[&white, &flat]),
            flat,
            uniform: Grow::new(device, "szene", U::UNIFORM, 1 << 14),
            stride: (SCENE_BYTES as u64).div_ceil(align) * align,
            pieces: Grow::new(device, "gemalte stücke", U::VERTEX, 1 << 16),
            lamps: Grow::new(device, "punktlichter", U::VERTEX, 1 << 12),
            targets: None,
            bind: None,
            bytes: Vec::new(),
            layouts,
        })
    }

    /// Bind-Group aus Farbe und Normalen eines Bildes; ohne Normalen gilt es als flach.
    pub fn pair(
        &self,
        device: &wgpu::Device,
        color: &wgpu::Texture,
        normal: Option<&wgpu::Texture>,
    ) -> wgpu::BindGroup {
        let c = color.create_view(&Default::default());
        let n = normal.map(|n| n.create_view(&Default::default()));
        textures(device, &self.layouts.pair, &[&c, n.as_ref().unwrap_or(&self.flat)])
    }

    /// Die Flächen passen nicht mehr zum Fenster: beim nächsten Bild neu anlegen.
    pub fn resized(&mut self) {
        self.targets = None;
    }

    /// Schreibt Szenen, Stücke und Punktlichter des Bildes in die Puffer.
    pub fn fill(&mut self, device: &wgpu::Device, queue: &wgpu::Queue, frame: &Frame, window: (u32, u32)) {
        let calls = frame.scene_calls();
        if calls.is_empty() {
            return;
        }
        let size = scene_size(window);
        let layouts = &self.layouts;
        let targets = self.targets.get_or_insert_with(|| Targets::new(device, layouts, size));
        let size = (targets.size.0 as f32, targets.size.1 as f32);
        self.bytes.clear();
        for c in calls {
            let start = self.bytes.len();
            put_rows(&mut self.bytes, &c.scene.rows(size, c.width));
            self.bytes.resize(start + self.stride as usize, 0);
        }
        let before = self.uniform.buf.size();
        self.uniform.reserve(device, self.bytes.len() as u64);
        queue.write_buffer(&self.uniform.buf, 0, &self.bytes);
        self.bytes.clear();
        frame
            .paint_calls()
            .iter()
            .for_each(|p| put_rows(&mut self.bytes, &p.rows));
        debug_assert_eq!(self.bytes.len(), frame.paint_calls().len() * PAINT_BYTES);
        self.pieces.reserve(device, self.bytes.len() as u64);
        queue.write_buffer(&self.pieces.buf, 0, &self.bytes);
        self.bytes.clear();
        frame.lamps().iter().for_each(|l| put_rows(&mut self.bytes, &l.rows()));
        debug_assert_eq!(self.bytes.len(), frame.lamps().len() * LAMP_BYTES);
        self.lamps.reserve(device, self.bytes.len() as u64);
        queue.write_buffer(&self.lamps.buf, 0, &self.bytes);
        if self.bind.is_none() || self.uniform.buf.size() != before {
            self.bind = Some(self.bind_scene(device));
        }
    }

    fn bind_scene(&self, device: &wgpu::Device) -> wgpu::BindGroup {
        let entry = |binding, resource| wgpu::BindGroupEntry { binding, resource };
        device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("szene"),
            layout: &self.layouts.scene,
            entries: &[
                entry(
                    0,
                    wgpu::BindingResource::Buffer(wgpu::BufferBinding {
                        buffer: &self.uniform.buf,
                        offset: 0,
                        size: wgpu::BufferSize::new(SCENE_BYTES as u64),
                    }),
                ),
                entry(1, wgpu::BindingResource::Sampler(&self.repeat)),
                entry(2, wgpu::BindingResource::Sampler(&self.clamp)),
                entry(3, wgpu::BindingResource::TextureView(&self.noise)),
            ],
        })
    }
}

#[cfg(test)]
mod tests {
    use super::pipes::SOURCES;
    use crate::backend::setup::validate_wgsl;
    use crate::scene::SCENE_BYTES;

    /// Alle Quellen bestehen die Prüfung ohne GPU, und `struct Scene` ist so groß wie die gepackten Zeilen.
    #[test]
    fn shader_bestehen_die_pruefung() {
        for (name, src) in SOURCES {
            let m = validate_wgsl(src).unwrap_or_else(|e| panic!("{name}: {e}"));
            let size = m.types.iter().find(|(_, t)| t.name.as_deref() == Some("Scene"));
            let wgpu::naga::TypeInner::Struct { span, .. } = size.expect("struct Scene").1.inner else {
                panic!("{name}: Scene ist kein struct");
            };
            assert_eq!(span as usize, SCENE_BYTES, "{name}");
        }
    }
}

#[cfg(test)]
mod gpu_tests;
