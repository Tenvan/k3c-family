//! Pipelines der gemalten Szene: je Art eines gemalten Stücks eine, dazu Verdeckung, Punktlichter, Strahlen, Wasser, Abschluss.

use super::Layouts;
use super::targets::{DIRECTION, HDR, LIGHT, MASK, RAYS};
use crate::backend::setup::{blend_state, validate_wgsl};
use crate::scene::{Art, LAMP_BYTES, PAINT_BYTES};
use crate::{Blend, INST_BYTES, VERT_BYTES};

const PAINT: &str = concat!(include_str!("scene.wgsl"), include_str!("paint.wgsl"));
const EFFECTS: &str = concat!(include_str!("scene.wgsl"), include_str!("effects.wgsl"));
const WATER: &str = concat!(include_str!("scene.wgsl"), include_str!("water.wgsl"));
const POST: &str = concat!(include_str!("scene.wgsl"), include_str!("post.wgsl"));

/// Alle Quellen mit Namen, für die Prüfung ohne GPU.
pub const SOURCES: [(&str, &str); 4] = [
    ("paint.wgsl", PAINT),
    ("effects.wgsl", EFFECTS),
    ("water.wgsl", WATER),
    ("post.wgsl", POST),
];

pub struct Pipes {
    pub paint: Vec<wgpu::RenderPipeline>,
    pub mask: wgpu::RenderPipeline,
    pub lamp: wgpu::RenderPipeline,
    pub rays: wgpu::RenderPipeline,
    pub water: wgpu::RenderPipeline,
    pub bright: wgpu::RenderPipeline,
    pub across: wgpu::RenderPipeline,
    pub down: wgpu::RenderPipeline,
    pub finish: wgpu::RenderPipeline,
    /// Rechtecke und Dreiecke der übrigen Zeichenaufrufe auf die große Fläche: `[Quads, Tris][Over, Multiply]`.
    pub plain: [[wgpu::RenderPipeline; 2]; 2],
}

/// Was eine Pipeline von der anderen unterscheidet.
struct Spec<'a> {
    module: &'a wgpu::ShaderModule,
    layouts: &'a [&'a wgpu::BindGroupLayout],
    vs: &'a str,
    fs: &'a str,
    buffers: &'a [Option<wgpu::VertexBufferLayout<'a>>],
    targets: &'a [(wgpu::TextureFormat, Option<wgpu::BlendState>)],
    art: Option<Art>,
}

fn make(device: &wgpu::Device, s: &Spec) -> wgpu::RenderPipeline {
    let groups: Vec<_> = s.layouts.iter().map(|l| Some(*l)).collect();
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: None,
        bind_group_layouts: &groups,
        immediate_size: 0,
    });
    let constants = s.art.map(|a| [("ART", f64::from(a as u8))]);
    let options = || wgpu::PipelineCompilationOptions {
        constants: constants.as_ref().map_or(&[], |c| &c[..]),
        ..Default::default()
    };
    let targets: Vec<_> = s
        .targets
        .iter()
        .map(|(format, blend)| {
            Some(wgpu::ColorTargetState {
                format: *format,
                blend: *blend,
                write_mask: wgpu::ColorWrites::ALL,
            })
        })
        .collect();
    device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some(s.fs),
        layout: Some(&layout),
        vertex: wgpu::VertexState {
            module: s.module,
            entry_point: Some(s.vs),
            compilation_options: options(),
            buffers: s.buffers,
        },
        fragment: Some(wgpu::FragmentState {
            module: s.module,
            entry_point: Some(s.fs),
            compilation_options: options(),
            targets: &targets,
        }),
        primitive: Default::default(),
        depth_stencil: None,
        multisample: Default::default(),
        multiview_mask: None,
        cache: None,
    })
}

const fn factor(src: wgpu::BlendFactor, dst: wgpu::BlendFactor) -> wgpu::BlendState {
    let c = wgpu::BlendComponent {
        src_factor: src,
        dst_factor: dst,
        operation: wgpu::BlendOperation::Add,
    };
    wgpu::BlendState { color: c, alpha: c }
}

const ADD: wgpu::BlendState = factor(wgpu::BlendFactor::One, wgpu::BlendFactor::One);
/// Strahlen: Licht dazu, Ziel mal Deckkraft (dunkler zwischen den Strahlen).
const GLOW: wgpu::BlendState = factor(wgpu::BlendFactor::One, wgpu::BlendFactor::SrcAlpha);

type Target = (wgpu::TextureFormat, Option<wgpu::BlendState>);

/// Übersetzte Quellen und Layouts, aus denen die Pipelines entstehen.
struct Kit<'a> {
    device: &'a wgpu::Device,
    l: &'a Layouts,
    paint: wgpu::ShaderModule,
    effects: wgpu::ShaderModule,
    water: wgpu::ShaderModule,
    post: wgpu::ShaderModule,
}

/// Puffer mit einer Instanz je Rechteck, `stride` Byte groß.
fn instances(stride: usize, attributes: &[wgpu::VertexAttribute]) -> [Option<wgpu::VertexBufferLayout<'_>>; 1] {
    [Some(wgpu::VertexBufferLayout {
        array_stride: stride as u64,
        step_mode: wgpu::VertexStepMode::Instance,
        attributes,
    })]
}

impl<'a> Kit<'a> {
    fn new(device: &'a wgpu::Device, l: &'a Layouts) -> Result<Self, String> {
        for (name, src) in SOURCES {
            validate_wgsl(src).map_err(|e| format!("{name}: {e}"))?;
        }
        let module = |src: &str| {
            device.create_shader_module(wgpu::ShaderModuleDescriptor {
                label: Some("gemalt"),
                source: wgpu::ShaderSource::Wgsl(src.into()),
            })
        };
        Ok(Self {
            device,
            l,
            paint: module(PAINT),
            effects: module(EFFECTS),
            water: module(WATER),
            post: module(POST),
        })
    }

    /// Gemalte Stücke, mit `art` für eine Art.
    fn piece(&self, fs: &str, target: Target, art: Option<Art>) -> wgpu::RenderPipeline {
        let attrs = wgpu::vertex_attr_array![0 => Float32x4, 1 => Float32x4, 2 => Float32x4, 3 => Float32x4, 4 => Float32x4, 5 => Float32x4, 6 => Float32x4];
        let spec = Spec {
            module: &self.paint,
            layouts: &[&self.l.scene, &self.l.pair, &self.l.light],
            vs: "vs",
            fs,
            buffers: &instances(PAINT_BYTES, &attrs),
            targets: &[target],
            art,
        };
        make(self.device, &spec)
    }

    /// Punktlichter: Farbe und Richtung in zwei Flächen zugleich.
    fn lamp(&self) -> wgpu::RenderPipeline {
        let attrs = wgpu::vertex_attr_array![0 => Float32x4, 1 => Float32x4];
        let spec = Spec {
            module: &self.effects,
            layouts: &[&self.l.scene],
            vs: "vs_lampe",
            fs: "fs_lampe",
            buffers: &instances(LAMP_BYTES, &attrs),
            targets: &[(LIGHT, Some(ADD)), (DIRECTION, Some(ADD))],
            art: None,
        };
        make(self.device, &spec)
    }

    /// Eine Fläche ohne Puffer; der Vertex-Teil kennt ihre Ecken.
    fn area(
        &self,
        module: &wgpu::ShaderModule,
        layouts: &[&wgpu::BindGroupLayout],
        (vs, fs): (&str, &str),
        target: Target,
    ) -> wgpu::RenderPipeline {
        let spec = Spec {
            module,
            layouts,
            vs,
            fs,
            buffers: &[],
            targets: &[target],
            art: None,
        };
        make(self.device, &spec)
    }
}

/// Übersetzt alle Shader und baut die Pipelines; `Err` mit der Stelle, wenn eine Quelle nicht übersetzt.
pub fn build(
    device: &wgpu::Device,
    l: &Layouts,
    plain: &wgpu::BindGroupLayout,
    window: wgpu::TextureFormat,
) -> Result<Pipes, String> {
    let k = Kit::new(device, l)?;
    let over = Some(blend_state(Blend::Over));
    let blend = |a: Art| if a == Art::Rays { Some(GLOW) } else { over };
    let post = [&l.scene, &l.post];
    let full = |fs| k.area(&k.post, &post, ("vs_voll", fs), (HDR, None));
    Ok(Pipes {
        paint: Art::ALL
            .iter()
            .map(|a| k.piece("fs", (HDR, blend(*a)), Some(*a)))
            .collect(),
        mask: k.piece("fs_maske", (MASK, over), None),
        lamp: k.lamp(),
        rays: k.area(
            &k.effects,
            &[&l.scene, &l.single],
            ("vs_zelle", "fs_strahlen"),
            (RAYS, None),
        ),
        water: k.area(&k.water, &[&l.scene, &l.pair, &l.light], ("vs", "fs"), (HDR, over)),
        bright: full("fs_hell"),
        across: full("fs_quer"),
        down: full("fs_hoch"),
        finish: k.area(&k.post, &post, ("vs_fenster", "fs_fenster"), (window, None)),
        plain: [false, true].map(|tris| {
            [Blend::Over, Blend::Multiply].map(|mode| crate::backend::setup::pipeline(device, plain, HDR, (tris, mode)))
        }),
    })
}

/// Größe der Instanzen bleibt zu den Attributen passend (sonst liest die GPU daneben).
const _: () = assert!(PAINT_BYTES == 7 * 16 && LAMP_BYTES == 2 * 16 && INST_BYTES == 64 && VERT_BYTES == 32);
