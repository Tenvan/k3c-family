//! Aufnahme ohne Fenster: zeichnet Bilder mit derselben Kette wie im Fenster in eine Textur und liest sie zurück.

use super::{Gfx, Target};
use crate::{Canvas, Frame};

/// Zeichenfläche ohne Fenster: [`Offscreen::canvas`] nimmt die Aufrufe eines Bildes, [`Offscreen::shoot`] rechnet und liest es.
pub struct Offscreen {
    gfx: Gfx,
    frame: Frame,
}

fn config(w: u32, h: u32) -> wgpu::SurfaceConfiguration {
    wgpu::SurfaceConfiguration {
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
        format: wgpu::TextureFormat::Rgba8Unorm,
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
        let (w, h) = (w.max(1), h.max(1));
        let inst = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
        let adapter = pollster::block_on(inst.request_adapter(&Default::default())).map_err(|e| e.to_string())?;
        let (device, queue) =
            pollster::block_on(adapter.request_device(&Default::default())).map_err(|e| e.to_string())?;
        let config = config(w, h);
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
        let gfx = Gfx::build(device, queue, config, Target::Image(image), true);
        let mut frame = Frame::new();
        frame.set_window(w, h); // schon das erste Bild im Verhältnis der Aufnahme
        frame.set_mirror_support(gfx.mirror_ok());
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
        self.gfx.read_image()
    }
}

impl Gfx {
    /// Liest das Ziel-Bild zurück.
    fn read_image(&self) -> Result<Vec<u8>, String> {
        let Target::Image(tex) = &self.target else {
            return Err("nur ohne Fenster".into());
        };
        let (w, h) = (self.config.width, self.config.height);
        let row = (w * 4).next_multiple_of(wgpu::COPY_BYTES_PER_ROW_ALIGNMENT);
        let out = self.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("aufnahme"),
            size: u64::from(row) * u64::from(h),
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        let mut enc = self.device.create_command_encoder(&Default::default());
        let layout = wgpu::TexelCopyBufferLayout {
            offset: 0,
            bytes_per_row: Some(row),
            rows_per_image: Some(h),
        };
        let size = wgpu::Extent3d {
            width: w,
            height: h,
            depth_or_array_layers: 1,
        };
        enc.copy_texture_to_buffer(
            tex.as_image_copy(),
            wgpu::TexelCopyBufferInfo { buffer: &out, layout },
            size,
        );
        self.queue.submit([enc.finish()]);
        out.slice(..).map_async(wgpu::MapMode::Read, |_| {});
        self.device
            .poll(wgpu::PollType::wait_indefinitely())
            .map_err(|e| e.to_string())?;
        let bytes = out.slice(..).get_mapped_range().map_err(|e| e.to_string())?;
        let line = (w * 4) as usize;
        Ok(bytes.chunks(row as usize).flat_map(|r| &r[..line]).copied().collect())
    }
}
