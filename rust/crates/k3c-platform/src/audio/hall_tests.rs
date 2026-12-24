//! Der Hall: Nachhallzeit, Vorlauf, Klangfarbe, gleiche Lautheit und seine Rechenzeit.

use super::*;

const RATE: u32 = 48_000;
const CAVE: Room = Room {
    seconds: 3.2,
    before: 0.045,
    tone: 4500.0,
};
const MINE: Room = Room {
    seconds: 0.9,
    before: 0.01,
    tone: 2500.0,
};

/// Rauschen mit festem Startwert, Leistung um 1/3.
fn noise(n: usize) -> Vec<f32> {
    let mut s = 0x2545_f491u32;
    (0..n)
        .map(|_| {
            s ^= s << 13;
            s ^= s >> 17;
            s ^= s << 5;
            #[allow(clippy::cast_precision_loss)]
            let v = s as f32 / u32::MAX as f32;
            2.0 * v - 1.0
        })
        .collect()
}

fn power(v: &[[f32; 2]]) -> f64 {
    let sum: f64 = v
        .iter()
        .map(|f| f64::from(f[0]).powi(2) + f64::from(f[1]).powi(2))
        .sum();
    #[allow(clippy::cast_precision_loss)]
    let n = v.len().max(1) as f64;
    sum / (2.0 * n)
}

/// Der Raum nach einer Sekunde Rauschen: der eingeschwungene Klang und das Ausklingen über `seconds`.
fn ring(room: &Room, seconds: usize) -> (Vec<[f32; 2]>, Vec<[f32; 2]>) {
    let mut h = Hall::new(room, RATE);
    let on = noise(4 * RATE as usize).into_iter().map(|v| h.frame(v)).collect();
    let off = (0..seconds * RATE as usize).map(|_| h.frame(0.0)).collect();
    (on, off)
}

#[test]
fn klingt_so_lange_wie_der_raum_verlangt() {
    for room in [CAVE, MINE] {
        let (on, off) = ring(&room, 6);
        let full = power(&on[on.len() - 9600..]);
        let at = |s: f32| {
            #[allow(
                clippy::cast_possible_truncation,
                clippy::cast_precision_loss,
                clippy::cast_sign_loss
            )]
            let i = ((s + room.before) * RATE as f32) as usize;
            10.0 * (power(&off[i..i + 2400]) / full).log10()
        };
        let (half, end) = (at(room.seconds / 2.0), at(room.seconds));
        assert!((-45.0..-25.0).contains(&half), "{room:?}: nach der Hälfte {half:.1} dB");
        assert!((-80.0..-50.0).contains(&end), "{room:?}: am Ende {end:.1} dB");
        assert_eq!(off[off.len() - 1], [0.0; 2], "danach ist Ruhe");
    }
}

#[test]
fn erster_rueckwurf_nach_dem_vorlauf_und_auf_beiden_seiten_verschieden() {
    let mut h = Hall::new(&CAVE, RATE);
    let out: Vec<[f32; 2]> = (0..RATE as usize)
        .map(|i| h.frame(if i == 0 { 1.0 } else { 0.0 }))
        .collect();
    let first = out.iter().position(|f| f[0].abs() > 1e-6 || f[1].abs() > 1e-6);
    let first = first.expect("Nachklang");
    assert!((2160..5000).contains(&first), "Vorlauf 45 ms: {first}");
    let both: f64 = out.iter().map(|f| f64::from(f[0] * f[1])).sum();
    let own = power(&out) * 48_000.0;
    assert!(
        (both / own).abs() < 0.3,
        "links und rechts hängen zusammen: {}",
        both / own
    );
    let most = out.iter().flatten().fold(0.0f32, |m, v| m.max(v.abs()));
    assert!(most < 0.5, "kein einzelnes Echo sticht heraus: {most}");
}

#[test]
fn kurze_und_lange_raeume_sind_gleich_laut_und_bleiben_stabil() {
    let input = 1.0 / 3.0;
    for room in [
        CAVE,
        MINE,
        Room {
            seconds: 5.0,
            before: 0.035,
            tone: 9000.0,
        },
    ] {
        let (on, _) = ring(&room, 0);
        let level = 10.0 * (power(&on[on.len() / 2..]) / input).log10();
        println!("{room:?}: {level:.1} dB");
        assert!((-12.0..1.0).contains(&level), "{room:?}: {level:.1} dB");
    }
}

/// Höchstens 2 % eines Kerns je Raum. Der Test rechnet ohne Optimierung ein Vielfaches davon, darum nur auf Verlangen:
/// `cargo test --release -p k3c-platform --lib hall -- --ignored --nocapture`.
#[test]
#[ignore = "Messung, nur im Release-Bau aussagekräftig"]
fn rechenzeit() {
    let input = noise(10 * RATE as usize);
    let mut h = Hall::new(&CAVE, RATE);
    let start = std::time::Instant::now();
    let sum: f32 = input.iter().map(|v| h.frame(*v)[0]).sum();
    let share = start.elapsed().as_secs_f64() / 10.0;
    let mut blocks: Vec<f64> = input
        .chunks(480)
        .map(|block| {
            let start = std::time::Instant::now();
            std::hint::black_box(block.iter().map(|v| h.frame(*v)[1]).sum::<f32>());
            start.elapsed().as_secs_f64() / 0.01
        })
        .collect();
    blocks.sort_by(f64::total_cmp);
    // Der allerschlechteste Block misst nur, wann Windows den Faden unterbricht
    let late = blocks[blocks.len() * 99 / 100];
    println!(
        "Hall: {:.2} % eines Kerns, 99 % der Blöcke unter {:.2} % ({sum:.1})",
        100.0 * share,
        100.0 * late
    );
    assert!(share < 0.02 && late < 0.02, "{share} {late}");
}
