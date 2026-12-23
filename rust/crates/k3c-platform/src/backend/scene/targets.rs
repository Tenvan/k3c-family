//! Zwischenflächen der gemalten Szene: große Fläche mit Überstrahlung, Kopie fürs Wasser, Licht, Strahlen und Leuchten in
//! kleinen Größen. Angelegt beim ersten Bedarf und nach jeder Größenänderung.

use super::Layouts;
use wgpu::TextureFormat as F;

/// Format der Fläche mit Überstrahlung.
pub const HDR: F = F::Rgba16Float;
pub const RAYS: F = F::Rg8Unorm;
pub const MASK: F = F::R8Unorm;
pub const LIGHT: F = F::Rgba16Float;
pub const DIRECTION: F = F::Rg16Float;

/// Höchste Größe der großen Fläche: Auf größeren Fenstern (4K-Fernseher) wird das gemalte Bild hochgerechnet, Schrift und
/// Anzeige bleiben scharf.
const MAX: (u32, u32) = (1920, 1080);

pub struct Plane {
    pub tex: wgpu::Texture,
    pub view: wgpu::TextureView,
}

fn plane(device: &wgpu::Device, label: &str, (w, h): (u32, u32), format: F, extra: wgpu::TextureUsages) -> Plane {
    let tex = device.create_texture(&wgpu::TextureDescriptor {
        label: Some(label),
        size: wgpu::Extent3d {
            width: w.max(1),
            height: h.max(1),
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format,
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING | extra,
        view_formats: &[],
    });
    let view = tex.create_view(&Default::default());
    Plane { tex, view }
}

pub struct Targets {
    pub size: (u32, u32),
    pub hdr: Plane,
    pub copy: Plane,
    pub light: Plane,
    pub direction: Plane,
    pub mask: Plane,
    pub rays: Plane,
    /// Helle Stellen, dann weich quer und hoch, in Viertel- und Sechzehntelgröße.
    pub bright: Plane,
    pub near: [Plane; 2],
    pub far: [Plane; 2],
    pub bind: Binds,
}

/// Feste Bind-Groups über die Flächen.
pub struct Binds {
    pub light: wgpu::BindGroup,
    pub mask: wgpu::BindGroup,
    pub from_hdr: wgpu::BindGroup,
    pub from_bright: wgpu::BindGroup,
    pub from_near: [wgpu::BindGroup; 2],
    pub from_far: [wgpu::BindGroup; 2],
    pub finish: wgpu::BindGroup,
}

/// Größe der großen Fläche für ein Fenster.
pub fn scene_size((w, h): (u32, u32)) -> (u32, u32) {
    (w.clamp(1, MAX.0), h.clamp(1, MAX.1))
}

/// Bind-Group aus lauter Texturen in der Reihenfolge ihrer Plätze.
pub fn textures(
    device: &wgpu::Device,
    layout: &wgpu::BindGroupLayout,
    views: &[&wgpu::TextureView],
) -> wgpu::BindGroup {
    let entries: Vec<_> = views
        .iter()
        .enumerate()
        .map(|(i, v)| wgpu::BindGroupEntry {
            binding: i as u32,
            resource: wgpu::BindingResource::TextureView(v),
        })
        .collect();
    device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("gemalt"),
        layout,
        entries: &entries,
    })
}

impl Targets {
    pub fn new(device: &wgpu::Device, l: &Layouts, size: (u32, u32)) -> Self {
        let part = |n: u32| (size.0.div_ceil(n), size.1.div_ceil(n));
        let none = wgpu::TextureUsages::empty();
        let hdr = plane(device, "szene", size, HDR, wgpu::TextureUsages::COPY_SRC);
        let copy = plane(device, "szene-kopie", size, HDR, wgpu::TextureUsages::COPY_DST);
        let light = plane(device, "licht", part(4), LIGHT, none);
        let direction = plane(device, "lichtrichtung", part(4), DIRECTION, none);
        let mask = plane(device, "verdeckung", part(4), MASK, none);
        let rays = plane(device, "strahlen", part(4), RAYS, none);
        let bright = plane(device, "hell", part(4), HDR, none);
        let near = [0, 1].map(|_| plane(device, "leuchten-nah", part(4), HDR, none));
        let far = [0, 1].map(|_| plane(device, "leuchten-weit", part(16), HDR, none));
        let one = |v: &wgpu::TextureView| textures(device, &l.post, &[v, v, v]);
        let bind = Binds {
            light: textures(device, &l.light, &[&light.view, &direction.view, &rays.view]),
            mask: textures(device, &l.single, &[&mask.view]),
            from_hdr: one(&hdr.view),
            from_bright: one(&bright.view),
            from_near: [one(&near[0].view), one(&near[1].view)],
            from_far: [one(&far[0].view), one(&far[1].view)],
            finish: textures(device, &l.post, &[&hdr.view, &near[1].view, &far[1].view]),
        };
        Self {
            size,
            hdr,
            copy,
            light,
            direction,
            mask,
            rays,
            bright,
            near,
            far,
            bind,
        }
    }
}
