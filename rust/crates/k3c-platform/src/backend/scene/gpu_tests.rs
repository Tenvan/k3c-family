//! Gemalte Szene auf einer echten Grafikkarte (ohne Karte übersprungen): Bild kommt an, Licht und Strahlen wirken.

use crate::{Affine, Art, Flow, Lamp, Offscreen, Paint, Rect, Scene, Source, Surge, Tones};

pub(super) const W: u32 = 480;
pub(super) const H: u32 = 270;

fn tones() -> Tones {
    let mut t = Tones {
        sky: [([0.2, 0.3, 0.5], 0.0); 8],
        haze: [0.4; 3],
        haze_light: [0.6; 3],
        fog: 0.3,
        above: [0.4; 3],
        below: [0.3; 3],
        key: [1.0, 0.9, 0.7],
        // Figuren nur im Umgebungslicht: Sonst überstrahlt die Sonne das Feuer im Test
        key_k: 0.0,
        rim_k: 0.0,
        figure_saturation: 1.0,
        ray: [1.0, 0.9, 0.6],
        ray_k: 1.0,
        glint: [1.0; 3],
        water: [0.2, 0.3, 0.4],
        water_k: 0.3,
        saturation: 1.0,
        contrast: 1.0,
        ..Tones::default()
    };
    for (i, l) in t.sky.iter_mut().enumerate() {
        l.1 = i as f32 / 7.0;
    }
    for r in &mut t.ramps {
        *r = [0.05, 0.2, 0.35, 0.5, 0.7, 0.9].map(|v| [v; 3]);
    }
    t
}

pub(super) fn scene(ray_k: f32) -> Scene {
    let mut tones = tones();
    tones.ray_k = ray_k;
    Scene {
        rect: Rect::new(0.0, 0.0, 1920.0, 1080.0),
        ground: 626.0,
        center: 960.0,
        scale: 1.0,
        source: Source {
            x: 1250.0,
            y: 238.0,
            r: 46.0,
            core: 1.0,
            color: [1.0, 0.95, 0.8],
            halo: [1.0, 0.8, 0.5],
            halo_r: 300.0,
            disc: 1.0,
            height: 0.3,
            strength: 1.0,
            side: 1.0,
        },
        tones,
        // Strahlen stehen zwischen Stämmen, darum überall Wald
        forest: [1.0; 32],
        veil: [1.0; 32],
        ..Scene::default()
    }
}

/// Helligkeit (Summe der drei Farben) an einer Stelle in logischen Pixeln.
fn at(px: &[u8], x: u32, y: u32) -> u32 {
    let i = ((y * H / 1080) * W + x * W / 1920) as usize * 4;
    px[i..i + 3].iter().map(|v| u32::from(*v)).sum()
}

/// Was außer Himmel und Figur im Bild steht.
#[derive(Clone, Copy)]
struct Shot {
    lamp: bool,
    water: bool,
    ray_k: f32,
    flow: Flow,
}

const PLAIN: Shot = Shot {
    lamp: false,
    water: true,
    ray_k: 1.0,
    flow: STREAM,
};

/// Strömung wie im Wald.
const STREAM: Flow = Flow {
    calm: 0.0,
    sparkle: 1.0,
    path: 1.0,
    rings: 0.0,
    clear: 0.0,
};

/// Ein Bild mit Himmel, Figur in der Mitte und optional Feuer, Wasser und Strahlen.
fn shoot(off: &mut Offscreen, shot: Shot) -> Vec<u8> {
    let c = off.canvas();
    // Alle Flächen zeigen nach rechts: Licht von rechts trifft voll, von links kaum
    let normal = [255, 128, 128, 255].repeat(4);
    let img = c.texture_pair(&[200; 16], Some(&normal), 2, 2);
    let whole = Rect::new(0.0, 0.0, 2.0, 2.0);
    let place = |x: f32, y: f32, w: f32, h: f32| Affine {
        a: w / 2.0,
        d: h / 2.0,
        tx: x,
        ty: y,
        ..Affine::IDENTITY
    };
    let flow = shot.flow;
    assert!(c.scene(&Scene {
        flow,
        ..scene(shot.ray_k)
    }));
    c.paint(Some(img), whole, place(0.0, 0.0, 1920.0, 1080.0), &Paint::new(Art::Sky));
    c.paint(
        Some(img),
        whole,
        place(800.0, 400.0, 200.0, 226.0),
        &Paint::new(Art::Body),
    );
    if shot.lamp {
        c.lamp(&Lamp {
            x: 900.0,
            y: 500.0,
            r: 400.0,
            k: 1.0,
            color: [1.0, 0.5, 0.2],
        });
    }
    c.paint(None, whole, place(0.0, 0.0, 1920.0, 1080.0), &Paint::new(Art::Rays));
    if shot.water {
        c.water(img);
    }
    off.shoot().expect("Bild lesen")
}

#[test]
fn szene_kommt_mit_sonne_figur_und_feuer_an() {
    let Ok(mut off) = Offscreen::open(W, H) else {
        eprintln!("keine Grafikkarte, übersprungen");
        return;
    };
    let dark = shoot(&mut off, PLAIN);
    let lit = shoot(&mut off, Shot { lamp: true, ..PLAIN });
    assert_eq!(dark.len(), (W * H * 4) as usize);
    assert!(
        at(&dark, 1250, 238) > at(&dark, 200, 120) + 150,
        "Sonnenscheibe heller als der Himmel links"
    );
    let gain = |x: u32| at(&lit, x, 500) - at(&dark, x, 500);
    assert!(
        gain(850) > 60,
        "Feuer hellt die Seite auf, die ihm zugewandt ist: {}",
        gain(850)
    );
    assert!(
        gain(850) > 4 * gain(950),
        "abgewandte Seite bleibt dunkel: {}",
        gain(950)
    );
    assert_eq!(
        at(&lit, 200, 120),
        at(&dark, 200, 120),
        "weit weg ändert das Feuer nichts"
    );
    let dry = shoot(&mut off, Shot { water: false, ..PLAIN });
    let differ = |a: &[u8], b: &[u8], x, y| at(a, x, y).abs_diff(at(b, x, y));
    assert!(differ(&dark, &dry, 960, 900) > 20, "Wasser unter der Uferlinie");
    assert_eq!(differ(&dark, &dry, 300, 300), 0, "darüber ändert Wasser nichts");
    let dull = shoot(&mut off, Shot { ray_k: 0.0, ..PLAIN });
    let mut gains = Vec::new();
    for (x, y) in (0..1920)
        .step_by(80)
        .flat_map(|x| (120..620).step_by(40).map(move |y| (x, y)))
    {
        gains.push((at(&dark, x, y) as i64 - at(&dull, x, y) as i64, x, y));
    }
    gains.sort_unstable();
    assert!(
        gains.iter().filter(|g| g.0 > 6).count() > 12,
        "Strahlen unter der Sonne"
    );
}

/// Fels, Wolke, Stamm, Laub, Halm und Ufer nebeneinander, Strahlen darüber; die erloschene Quelle steht bei `x`.
fn wall(off: &mut Offscreen, x: f32, side: f32) -> Vec<u8> {
    let c = off.canvas();
    // Ton mittel, Normale nach rechts oben
    let img = c.texture(&[128, 220, 60, 255].repeat(4), 2, 2);
    let whole = Rect::new(0.0, 0.0, 2.0, 2.0);
    let mut s = scene(0.0);
    s.source = Source {
        x,
        y: 505.0,
        disc: 0.0,
        height: 0.0,
        strength: 0.0,
        side,
        ..s.source
    };
    assert!(c.scene(&s));
    let arts = [Art::Far, Art::Cloud, Art::Trunk, Art::Leaf, Art::Grass, Art::Bank];
    for (art, x) in arts.into_iter().zip([0.0_f32, 320.0, 640.0, 960.0, 1280.0, 1600.0]) {
        let tf = Affine {
            a: 160.0,
            d: 540.0,
            tx: x,
            ..Affine::IDENTITY
        };
        c.paint(Some(img), whole, tf, &Paint::new(art));
    }
    let full = Affine {
        a: 960.0,
        d: 540.0,
        ..Affine::IDENTITY
    };
    let rays = Paint {
        haze: 0.4,
        ..Paint::new(Art::Rays)
    };
    c.paint(None, whole, full, &rays);
    off.shoot().expect("Bild lesen")
}

/// Zwischen zwei Quellen springt ihre Lage um eine volle Wiederholung (Eisenstollen: von 2160 nach -240). Zählt die Lage
/// dort nicht, bleibt jede Malweise gleich; zählte sie, klappte die Lichtseite im ganzen Bild um.
#[test]
fn wechsel_der_quelle_laesst_die_lichtseite_stehen() {
    let Ok(mut off) = Offscreen::open(W, H) else {
        eprintln!("keine Grafikkarte, übersprungen");
        return;
    };
    let mut worst = |side: f32| {
        let (right, left) = (wall(&mut off, 2160.0, side), wall(&mut off, -240.0, side));
        right.iter().zip(&left).map(|(a, b)| a.abs_diff(*b)).max().unwrap_or(0)
    };
    assert!(worst(0.0) <= 1, "Sprung um {} von 255", worst(0.0));
    assert!(worst(1.0) > 20, "sonst sagt die Probe nichts: {}", worst(1.0));
}

/// Ringe und Durchsicht (B-1413) wirken nur auf ruhigem Wasser und nur unter dem Ufer; der strömende Fluss bleibt punktgleich.
#[test]
fn ringe_und_durchsicht_nur_auf_ruhigem_wasser() {
    let Ok(mut off) = Offscreen::open(W, H) else {
        return;
    };
    let mut water = |calm: f32, rings: f32, clear: f32| {
        let flow = Flow {
            calm,
            rings,
            clear,
            ..STREAM
        };
        shoot(&mut off, Shot { flow, ..PLAIN })
    };
    assert!(water(0.0, 0.0, 0.0) == water(0.0, 1.0, 1.0), "Strömung");
    let calm = water(0.9, 0.0, 0.0);
    let shore = (H * 600 / 1080 * W * 4) as usize;
    let most = |a: &[u8], b: &[u8]| a.iter().zip(b).map(|(x, y)| x.abs_diff(*y)).max().unwrap_or(0);
    for (what, other) in [("Ringe", water(0.9, 1.0, 0.0)), ("Durchsicht", water(0.9, 0.0, 1.0))] {
        // Über dem Wasser ändert sich höchstens der Schein, der weich über das Bild läuft
        let (above, below) = (
            most(&calm[..shore], &other[..shore]),
            most(&calm[shore..], &other[shore..]),
        );
        assert!(above <= 3 && below > 6, "{what}: {above} über, {below} im Wasser");
    }
}

/// Hochwasser: Der Fluss steht dort höher, wo die Linie angehoben ist, daneben bleibt sein Ufer. Ohne Hub ist alles punktgleich.
#[test]
fn hochwasser_hebt_nur_seine_stellen() {
    let Ok(mut off) = Offscreen::open(W, H) else {
        return;
    };
    let mut water = |surge: Surge| {
        let c = off.canvas();
        let img = c.texture_pair(&[200; 16], Some(&[255, 128, 128, 255].repeat(4)), 2, 2);
        assert!(c.scene(&Scene { surge, ..scene(0.0) }));
        let whole = Affine {
            a: 960.0,
            d: 540.0,
            ..Affine::IDENTITY
        };
        c.paint(Some(img), Rect::new(0.0, 0.0, 2.0, 2.0), whole, &Paint::new(Art::Color));
        c.water(img);
        off.shoot().expect("Bild lesen")
    };
    let calm = water(Surge::default());
    let mut surge = Surge::default();
    surge.lift[..15].fill(90.0);
    let high = water(surge);
    assert!(
        calm == water(Surge {
            x: 300.0,
            ..Surge::default()
        }),
        "ohne Hub zählt nichts"
    );
    let gap = |x: u32, y: u32| at(&calm, x, y).abs_diff(at(&high, x, y));
    assert!(gap(300, 640) > 25, "Wasser über dem Bett: {}", gap(300, 640));
    assert!(gap(300, 560) < 12, "darüber bleibt das Land: {}", gap(300, 560));
    // Weiter vorn verschieben sich nur Glanzstriche, sie liegen über das ganze Bild waagerecht
    let dry = (0..176).map(|i| gap(1500, i * 4)).max().unwrap_or(0);
    assert!(dry <= 9, "neben dem Hochwasser (höchstens Schein): {dry}");
}

/// B-1390: Am Waldrand verlieren Waldgrund und Strahlen über den Schleier ihre Kraft, nicht an der Kante der Dichte.
#[test]
fn waldgrund_und_strahlen_laufen_am_rand_aus() {
    let Ok(mut off) = Offscreen::open(W, H) else {
        return;
    };
    // Links Wald, ab x = 960 frei; der Schleier fällt zwischen 640 und 1280
    let mut edge = |art: Art| {
        let c = off.canvas();
        let mut s = scene(1.0);
        s.source.disc = 0.0;
        s.tones.haze_light = s.tones.haze;
        s.forest = std::array::from_fn(|i| if i < 15 { 1.0 } else { 0.0 });
        s.veil = std::array::from_fn(|i| (2.0 - i as f32 / 10.0).clamp(0.0, 1.0));
        assert!(c.scene(&s));
        let full = Affine {
            a: 1920.0,
            d: 1080.0,
            ..Affine::IDENTITY
        };
        c.paint(None, Rect::new(0.0, 0.0, 1.0, 1.0), full, &Paint::new(art));
        off.shoot().expect("Bild lesen")
    };
    for art in [Art::Depths, Art::Rays] {
        let px = edge(art);
        // Mittel über die Höhe: Streifen und Pinsel zählen nicht
        let rows = 300..560;
        let mean = |x: u32| rows.clone().step_by(4).map(|y| at(&px, x, y)).sum::<u32>() / 65;
        let line: Vec<u32> = (400..1500).step_by(20).map(mean).collect();
        let top = line.iter().copied().max().unwrap_or(0);
        let worst = line.windows(2).map(|p| p[0].abs_diff(p[1])).max().unwrap_or(0);
        assert!(top > 40, "{art:?} kommt an: {top}");
        assert!(worst * 4 <= top, "{art:?} reißt ab: {worst} von {top}, {line:?}");
        assert!(mean(1060) * 12 > top, "{art:?} reicht über die Kante hinaus: {line:?}");
        assert!(mean(1480) <= 3, "{art:?} ist im Freien weg: {line:?}");
    }
}
