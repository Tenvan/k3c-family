//! Dicht gepackte Wesen sehen aus wie vorher: dieselben Bilder aus dem ganzen und dem dichten Blatt, gemalt auf der Grafikkarte.

use k3c_platform::{Affine, Art, Lamp, Offscreen, Paint, Rect, Scene, Source, Strip, TexId, Tones};

use super::super::{Files, Images};
use super::*;

const W: u32 = 960;
const H: u32 = 540;

/// Dunkle Szene mit Gegenlicht: Lichtkante und Glut greifen auf Nachbarpunkte zu und fielen zuerst auf.
fn scene() -> Scene {
    Scene {
        rect: Rect::new(0.0, 0.0, 1920.0, 1080.0),
        ground: 900.0,
        center: 960.0,
        scale: 1.0,
        source: Source {
            x: 1500.0,
            y: 200.0,
            strength: 1.0,
            side: 1.0,
            ..Source::default()
        },
        tones: Tones {
            above: [0.4; 3],
            below: [0.3; 3],
            key: [1.0, 0.9, 0.7],
            key_k: 0.8,
            rim_k: 0.9,
            figure_saturation: 1.0,
            saturation: 1.0,
            contrast: 1.0,
            ..Tones::default()
        },
        ..Scene::default()
    }
}

fn load(off: &mut Offscreen, pixels: &Arc<Pixels>, normal: Option<TexId>) -> TexId {
    let c = off.canvas();
    let t = c.texture_space(pixels, normal);
    for level in 0..u32::try_from(pixels.levels().len()).unwrap() {
        let (pixels, rows) = (Arc::clone(pixels), 0..pixels.level_size(level).1);
        c.texture_rows(t, Strip { pixels, level, rows });
    }
    t
}

/// Bild `i` einer Bewegung, einmal klein und gerade, einmal groß und gedreht.
#[allow(clippy::cast_precision_loss)]
fn shoot(off: &mut Offscreen, job: &Job, images: &Images, i: i64) -> Vec<u8> {
    let normal = images.normal.as_ref().map(|p| load(off, p, None));
    let glow = images.glow.as_ref().map(|p| load(off, p, None));
    let tex = load(off, &images.color, normal);
    let (clip, c) = (job.clip(tex, glow), off.canvas());
    assert!(c.scene(&scene()));
    let fit = 800.0 / clip.w.max(clip.h);
    for (k, lean, x) in [(fit * 0.4, 0.0, 60.0), (fit, 0.12, 700.0)] {
        let tf = Affine {
            a: k,
            b: -lean * k,
            c: lean * k,
            d: k,
            tx: x + 0.3,
            ty: 90.7,
        };
        c.paint(Some(tex), clip.src(i), tf, &Paint::new(Art::Body));
        let shine = Paint {
            haze: 1.0,
            light: 1.0,
            ..Paint::new(Art::Color)
        };
        c.paint(glow, clip.src(i), tf, &shine);
    }
    c.lamp(&Lamp {
        x: 900.0,
        y: 600.0,
        r: 700.0,
        k: 0.8,
        color: [1.0, 0.5, 0.2],
    });
    let out = off.shoot().unwrap();
    for t in [Some(tex), normal, glow].into_iter().flatten() {
        off.canvas().free_texture(t);
    }
    out
}

#[test]
fn dichte_blaetter_zeichnen_dasselbe_bild() {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik");
    let Some(files) = Files::scan(&dir).unwrap().filter(|f| f.ids().next().is_some()) else {
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return;
    };
    let Ok(mut off) = Offscreen::open(W, H) else {
        eprintln!("keine Grafikkarte, übersprungen");
        return;
    };
    off.canvas().scene(&scene());
    let (mut seen, empty) = (0, off.shoot().unwrap());
    // Nur Blätter, deren Maße durch vier gehen: Sonst staucht das ganze Blatt seine kleineren Stufen, das dichte nie
    let even = |j: &&Arc<Job>| {
        let rows = (j.row.frames + j.columns() - 1) / j.columns();
        j.row.frame_w * j.columns() % 4 == 0 && j.row.frame_h * rows % 4 == 0
    };
    let ids: Vec<&str> = files
        .ids()
        .filter(|id| LOOSE.iter().any(|g| id.starts_with(g)))
        .collect();
    for id in ids {
        let jobs = files.jobs(id).unwrap();
        for (job, whole) in jobs.iter().filter(even).filter_map(|j| Some((j, j.loose()?))).take(1) {
            let (tight, full) = (job.read().unwrap(), whole.read().unwrap());
            assert!(tight.bytes() < full.bytes() * 11 / 10, "{id} {}: wächst", job.anim);
            for i in [0, job.row.frames / 2, job.row.frames - 1] {
                let (a, b) = (shoot(&mut off, job, &tight, i), shoot(&mut off, &whole, &full, i));
                let far = |x: &[u8], y: &[u8]| x.iter().zip(y).map(|(a, b)| a.abs_diff(*b)).max().unwrap_or(0);
                let off = |n: u8| {
                    a.as_chunks::<4>()
                        .0
                        .iter()
                        .zip(b.as_chunks::<4>().0)
                        .filter(|(x, y)| far(&x[..], &y[..]) > n)
                        .count()
                };
                let hue = empty
                    .as_chunks::<4>()
                    .0
                    .iter()
                    .zip(a.as_chunks::<4>().0)
                    .filter(|(x, y)| far(&x[..], &y[..]) > 8)
                    .count();
                println!(
                    "{id} {} {i}: höchstens {}, über zwei {} von {hue}",
                    job.anim,
                    far(&a, &b),
                    off(2)
                );
                // Der Filter der Karte rundet am anderen Ort anders, mehr als ein paar Punkte dürfen es nicht sein
                assert!(
                    off(8) == 0 && off(2) * 200 <= hue,
                    "{id} {} Bild {i}: {}",
                    job.anim,
                    off(2)
                );
                seen += 1;
            }
        }
    }
    assert!(seen > 0);
}
