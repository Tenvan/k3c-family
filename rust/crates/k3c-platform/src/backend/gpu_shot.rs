//! Das fertige Bild lesen: aus dem Fenster auf Wunsch (`Canvas::want_shot`) und bei der Aufnahme ohne Fenster ([`Offscreen`]),
//! die mit derselben Kette wie im Fenster in eine Textur zeichnet.

use super::{Gfx, Target};
use crate::{Canvas, Frame, Shot};

/// Zeichenfläche ohne Fenster: [`Offscreen::canvas`] nimmt die Aufrufe eines Bildes, [`Offscreen::shoot`] rechnet und liest es.
pub struct Offscreen {
    gfx: Gfx,
    frame: Frame,
}

fn config(w: u32, h: u32, format: wgpu::TextureFormat) -> wgpu::SurfaceConfiguration {
    wgpu::SurfaceConfiguration {
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
        format,
        width: w,
        height: h,
        present_mode: wgpu::PresentMode::Fifo,
        desired_maximum_frame_latency: 2,
        alpha_mode: wgpu::CompositeAlphaMode::Opaque,
        color_space: Default::default(),
        view_formats: Vec::new(),
    }
}

impl Offscreen {
    /// Öffnet die Grafikkarte ohne Fenster für Bilder der Größe `w` × `h`; `Err`, wenn keine da ist.
    pub fn open(w: u32, h: u32) -> Result<Self, String> {
        Self::open_as(w, h, wgpu::TextureFormat::Rgba8Unorm)
    }

    /// Wie [`Offscreen::open`] mit dem Format der Fläche.
    fn open_as(w: u32, h: u32, format: wgpu::TextureFormat) -> Result<Self, String> {
        let (w, h) = (w.max(1), h.max(1));
        let inst = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
        let adapter = pollster::block_on(inst.request_adapter(&Default::default())).map_err(|e| e.to_string())?;
        let (device, queue) =
            pollster::block_on(adapter.request_device(&Default::default())).map_err(|e| e.to_string())?;
        let config = config(w, h, format);
        let image = device.create_texture(&wgpu::TextureDescriptor {
            label: Some("aufnahme"),
            size: wgpu::Extent3d {
                width: w,
                height: h,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: config.format,
            usage: config.usage,
            view_formats: &[],
        });
        let gfx = Gfx::build(device, queue, config, Target::Image(image));
        let mut frame = Frame::new();
        frame.set_window(w, h); // schon das erste Bild im Verhältnis der Aufnahme
        frame.set_shot_support(gfx.shot_ok());
        frame.set_scene_support(gfx.scene_ok());
        frame.begin();
        Ok(Self { gfx, frame })
    }

    /// Zeichenfläche des laufenden Bildes.
    pub fn canvas(&mut self) -> &mut dyn Canvas {
        &mut self.frame
    }

    /// Rechnet das laufende Bild, liefert seine Pixel (RGBA8, zeilenweise) und beginnt das nächste.
    pub fn shoot(&mut self) -> Result<Vec<u8>, String> {
        self.frame.finish();
        self.gfx.render(&mut self.frame, || {});
        self.frame.begin();
        self.gfx.read_image().map(|s| s.rgba)
    }
}

impl Gfx {
    /// Liest das Ziel-Bild zurück.
    fn read_image(&self) -> Result<Shot, String> {
        let Target::Image(tex) = &self.target else {
            return Err("nur ohne Fenster".into());
        };
        let mut enc = self.device.create_command_encoder(&Default::default());
        let copy = Copy::of(&self.device, &mut enc, tex);
        self.queue.submit([enc.finish()]);
        self.read(&copy)
    }

    /// Wartet auf die Kopie und liefert ihre Farben; das Bild ist deckend, wie es auf dem Schirm steht.
    pub(super) fn read(&self, copy: &Copy) -> Result<Shot, String> {
        copy.buf.slice(..).map_async(wgpu::MapMode::Read, |_| {});
        let wait = wgpu::PollType::wait_indefinitely();
        self.device.poll(wait).map_err(|e| e.to_string())?;
        let bytes = copy.buf.slice(..).get_mapped_range().map_err(|e| e.to_string())?;
        let line = (copy.w * 4) as usize;
        let mut rgba: Vec<u8> = bytes
            .chunks(copy.row as usize)
            .flat_map(|r| &r[..line])
            .copied()
            .collect();
        let swap = is_bgra(copy.format);
        for px in rgba.as_chunks_mut::<4>().0 {
            if swap {
                px.swap(0, 2);
            }
            px[3] = u8::MAX;
        }
        Ok(Shot {
            width: copy.w,
            height: copy.h,
            rgba,
        })
    }
}

fn is_bgra(f: wgpu::TextureFormat) -> bool {
    use wgpu::TextureFormat as F;
    matches!(f, F::Bgra8Unorm | F::Bgra8UnormSrgb)
}

/// Ob [`Gfx::read`] das Format versteht.
pub(super) fn readable(f: wgpu::TextureFormat) -> bool {
    use wgpu::TextureFormat as F;
    is_bgra(f) || matches!(f, F::Rgba8Unorm | F::Rgba8UnormSrgb)
}

/// Kopie eines fertigen Bilds in einem Puffer, den die CPU liest. Sie gehört in denselben Auftrag wie das Bild: Nach dem Anzeigen
/// ist die Fensterfläche weg.
pub(super) struct Copy {
    buf: wgpu::Buffer,
    w: u32,
    h: u32,
    /// Bytes je Zeile im Puffer
    row: u32,
    format: wgpu::TextureFormat,
}

impl Copy {
    pub(super) fn of(device: &wgpu::Device, enc: &mut wgpu::CommandEncoder, tex: &wgpu::Texture) -> Copy {
        let (w, h) = (tex.width(), tex.height());
        let row = (w * 4).next_multiple_of(wgpu::COPY_BYTES_PER_ROW_ALIGNMENT);
        let buf = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("aufnahme"),
            size: u64::from(row) * u64::from(h),
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        let layout = wgpu::TexelCopyBufferLayout {
            offset: 0,
            bytes_per_row: Some(row),
            rows_per_image: Some(h),
        };
        let to = wgpu::TexelCopyBufferInfo { buffer: &buf, layout };
        enc.copy_texture_to_buffer(tex.as_image_copy(), to, tex.size());
        Copy {
            buf,
            w,
            h,
            row,
            format: tex.format(),
        }
    }
}

#[cfg(test)]
#[path = "gpu_shot_tests.rs"]
mod tests;
