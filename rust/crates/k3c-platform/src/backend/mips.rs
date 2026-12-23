//! Bilder mit Verkleinerungsstufen: Gemalte Blätter erscheinen in der geteilten Ansicht kleiner und flimmern sonst.

/// Halbiert ein vormultipliziertes RGBA8-Bild (Mittel aus vier Punkten).
fn halve(px: &[u8], w: usize, h: usize) -> (Vec<u8>, usize, usize) {
    let (nw, nh) = ((w / 2).max(1), (h / 2).max(1));
    let mut out = Vec::with_capacity(nw * nh * 4);
    let at = |x: usize, y: usize| (y.min(h - 1) * w + x.min(w - 1)) * 4;
    for y in 0..nh {
        for x in 0..nw {
            let four = [
                at(2 * x, 2 * y),
                at(2 * x + 1, 2 * y),
                at(2 * x, 2 * y + 1),
                at(2 * x + 1, 2 * y + 1),
            ];
            for c in 0..4 {
                let sum: u32 = four.iter().map(|i| u32::from(px[i + c])).sum();
                out.push(((sum + 2) / 4) as u8);
            }
        }
    }
    (out, nw, nh)
}

/// Höchstens so viele Stufen; der Rand zwischen den Bildern eines Rasters reicht für zwei Halbierungen.
const LEVELS: u32 = 3;

/// Lädt RGBA8 hoch, mit `mips` samt Verkleinerungsstufen.
pub fn upload(device: &wgpu::Device, queue: &wgpu::Queue, (w, h): (u32, u32), px: &[u8], mips: bool) -> wgpu::Texture {
    let (w, h) = (w.max(1), h.max(1));
    let levels = if mips { LEVELS.min(w.min(h).ilog2() + 1) } else { 1 };
    let tex = device.create_texture(&wgpu::TextureDescriptor {
        label: None,
        size: wgpu::Extent3d {
            width: w,
            height: h,
            depth_or_array_layers: 1,
        },
        mip_level_count: levels,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format: wgpu::TextureFormat::Rgba8Unorm,
        usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
        view_formats: &[],
    });
    if px.len() < (w * h * 4) as usize {
        return tex;
    }
    write_level(queue, &tex, 0, (w, h), px);
    let mut last = (Vec::new(), w as usize, h as usize);
    for level in 1..levels {
        let src = if level == 1 { px } else { &last.0 };
        last = halve(src, last.1, last.2);
        write_level(queue, &tex, level, (last.1 as u32, last.2 as u32), &last.0);
    }
    tex
}

fn write_level(queue: &wgpu::Queue, tex: &wgpu::Texture, level: u32, (w, h): (u32, u32), px: &[u8]) {
    queue.write_texture(
        wgpu::TexelCopyTextureInfo {
            texture: tex,
            mip_level: level,
            origin: wgpu::Origin3d::ZERO,
            aspect: wgpu::TextureAspect::All,
        },
        px,
        wgpu::TexelCopyBufferLayout {
            offset: 0,
            bytes_per_row: Some(w * 4),
            rows_per_image: Some(h),
        },
        wgpu::Extent3d {
            width: w,
            height: h,
            depth_or_array_layers: 1,
        },
    );
}

#[cfg(test)]
mod tests {
    use super::halve;

    #[test]
    fn halbieren_mittelt_vier_punkte() {
        let px = [[0u8; 4], [4; 4], [8; 4], [12; 4]].concat();
        assert_eq!(halve(&px, 2, 2), (vec![6; 4], 1, 1));
        assert_eq!(halve(&px, 4, 1), (vec![2, 2, 2, 2, 10, 10, 10, 10], 2, 1));
    }
}
