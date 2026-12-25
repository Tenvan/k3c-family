//! Pegel am fertigen Klang: Menüklänge setzen weich ein und bleiben unter dem Menüstück (B-1386/AC-01), und ein Hagel von
//! Pfeilen verdeckt die leise Kampfmusik nicht. Gemessen wird, was das Spiel ausgibt: die Dateien des Registers, mit den
//! Mischpegeln und der Stimmen-Grenze des Geräts auf dem Tonband.

use std::cell::RefCell;
use std::rc::Rc;
use std::sync::Arc;

use super::deck::ticks;
use super::events::{NIGHT_GAIN_VAL, is_ui};
use super::mix::{Mix, Request};
use super::music::TPS;
use super::output::Output;
use super::register::Register;
use super::tape::{RATE, Reel, loaded};
use super::testutil::{one_piece, real_register};

/// So viel leiser (LU) als das Menüstück ist der lauteste Moment eines Menüklangs mindestens.
const BELOW_MUSIC: f64 = 4.0;
/// In der ersten Millisekunde erreicht ein weicher Klang höchstens diesen Anteil seiner Spitze.
const SOFT: f32 = 0.1;
/// Länge des Menüstücks: Die Lautheit gilt für das ganze Stück.
const LOBBY_SECONDS: f64 = 82.0;

/// Filter zweiter Ordnung der Bewertung nach BS.1770 bei 48 kHz: Zähler, Nenner.
const WEIGHTS: [([f64; 3], [f64; 2]); 2] = [
    (
        [1.535_124_859_586_97, -2.691_696_189_406_38, 1.198_392_810_852_85],
        [-1.690_659_293_182_41, 0.732_480_774_215_85],
    ),
    ([1.0, -2.0, 1.0], [-1.990_047_454_833_98, 0.990_072_250_366_21]),
];

/// Lautheit in LUFS nach EBU R128: lautester Moment (400 ms) und Mittel mit beiden Toren.
#[allow(clippy::cast_precision_loss)]
fn loudness(samples: &[f32]) -> (f64, f64) {
    let block = RATE as usize * 2 / 5;
    let mut power = vec![0.0; samples.len() / 2 + block];
    for side in 0..2 {
        let mut mem = [[0.0; 4]; 2];
        for (p, f) in power.iter_mut().zip(samples.as_chunks::<2>().0) {
            let mut v = f64::from(f[side]);
            for ((b, a), m) in WEIGHTS.iter().zip(&mut mem) {
                let out = b[0] * v + b[1] * m[0] + b[2] * m[1] - a[0] * m[2] - a[1] * m[3];
                *m = [v, m[0], out, m[2]];
                v = out;
            }
            *p += v * v;
        }
    }
    let level = |e: f64| -0.691 + 10.0 * (e + 1e-20).log10();
    let mean = |b: &[f64]| b.iter().sum::<f64>() / b.len().max(1) as f64;
    let blocks: Vec<f64> = power.windows(block).step_by(block / 8).map(mean).collect();
    let most = blocks.iter().copied().fold(0.0, f64::max);
    let over = |floor: f64| blocks.iter().copied().filter(|e| level(*e) > floor).collect::<Vec<_>>();
    let whole = over(level(mean(&over(-70.0))) - 10.0);
    (level(most), level(mean(&whole)))
}

/// Ein Register nur mit den Dateien der genannten Slots, sonst wie im Spiel.
fn only(keep: impl Fn(&str) -> bool) -> Arc<Register> {
    let mut reg = real_register();
    for files in [&mut reg.effects, &mut reg.music, &mut reg.ambient] {
        files.retain(|slot, _| keep(slot));
    }
    Arc::new(reg)
}

/// Nimmt `seconds` Sekunden auf: das Stück `music` und in jedem Takt die Effekte aus `fire`. Spuren: Effekte, Musik.
fn record(reg: &Arc<Register>, music: &'static str, seconds: f64, fire: impl Fn(i64) -> Vec<Request>) -> [Vec<f32>; 2] {
    let reel = Rc::new(RefCell::new(Reel::default()));
    let mut device = loaded(reg, &reel);
    for tick in 0..ticks(seconds) {
        device.apply(&Mix {
            effects: fire(tick),
            effect_bus: reg.mixing().effects,
            music_bus: reg.mixing().music,
            music: one_piece(music, 1.0),
            ..Mix::default()
        });
        reel.borrow_mut()
            .roll(RATE as usize / usize::try_from(TPS).expect("Takte"));
    }
    let [effects, music, _] = std::mem::take(&mut reel.borrow_mut().tracks);
    [effects, music]
}

fn request(slot: &str) -> Request {
    Request {
        slot: slot.to_string().into(),
        gain: 1.0,
        ..Request::default()
    }
}

/// Der Anteil der Spitze, den der Klang in der ersten Millisekunde nach der Stille erreicht (1 = harte Kante).
fn edge(samples: &[f32]) -> f32 {
    let top = |s: &[f32]| s.iter().fold(0.0f32, |m, v| m.max(v.abs()));
    let peak = top(samples);
    let start = samples.iter().position(|v| v.abs() > peak * 0.001).unwrap_or(0);
    top(&samples[start..(start + RATE as usize / 500).min(samples.len())]) / peak
}

/// Ein Klang des Registers, einmal gespielt.
fn once(reg: &Arc<Register>, slot: &str) -> Vec<f32> {
    let [sound, _] = record(reg, "", 1.0, |t| (t == 1).then(|| request(slot)).into_iter().collect());
    sound
}

// Jeder Menüklang und jede Fassung: weicher Einsatz, unter dem Menüstück. Zur Gegenprobe fällt der alte 8-Bit-Klick durch.
#[test]
fn menu_sounds_start_softly_and_stay_below_the_music() {
    let [_, music] = record(&only(|s| s == "music:lobby"), "music:lobby", LOBBY_SECONDS, |_| {
        Vec::new()
    });
    let (_, music) = loudness(&music);
    let mut reg = (*only(is_ui)).clone();
    let slots: Vec<String> = reg.effects.keys().cloned().collect();
    let old = "audio/kandidaten/selbst-erzeugt-ui-select.ogg";
    reg.effects.insert("sfx:alt".into(), old.into());
    let reg = Arc::new(reg);
    assert_eq!(slots.len(), 10);
    for slot in &slots {
        let sound = once(&reg, slot);
        let (loud, edge) = (loudness(&sound).0, edge(&sound));
        assert!(
            loud > -40.0 && loud <= music - BELOW_MUSIC,
            "{slot}: {loud:.1} LUFS, Musik {music:.1}"
        );
        assert!(edge <= SOFT, "{slot}: Kante {edge:.2}");
    }
    let edge = edge(&once(&reg, "sfx:alt"));
    assert!(edge > SOFT, "der alte Klick: Kante {edge:.2}");
}

// In jedem Takt ein Schuss, mehr kommt nie am Gerät an (gleiche Klänge eines Takts zählen einmal, dann gilt die
// Stimmen-Grenze). Nachts, wenn die Wellen kommen, bleibt der Hagel mindestens 2 LU unter der Kampfmusik, am Tag liegt er
// höchstens 2 LU darüber: Ein so kurzer, heller Klang überdeckt die tiefen Fiedeln damit nicht.
#[test]
fn a_hail_of_arrows_leaves_the_battle_music_audible() {
    let reg = only(|s| s == "sfx:arrow" || s == "music:kampf");
    for (night, most) in [(true, -2.0), (false, 2.0)] {
        let gain = if night { NIGHT_GAIN_VAL } else { 1.0 };
        let shot = || Request {
            gain,
            ..request("sfx:arrow")
        };
        let [arrows, music] = record(&reg, "music:kampf", 12.0, |_| vec![shot()]);
        let (arrows, music) = (loudness(&arrows).1, loudness(&music).1);
        assert!(
            arrows <= music + most,
            "nachts {night}: {arrows:.1} LUFS, Musik {music:.1}"
        );
    }
}
