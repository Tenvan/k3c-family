//! Tonspur des Startfilms, so wie das Spiel ihn vertont: Planer und Gerät laufen je Takt über den Frame des Films, die Stimmen
//! gehen auf das Tonband (`audio::tape`) statt auf die Soundkarte. Bild n der Aufnahme (`--shots`, ab 0) zeigt Takt n, sein
//! Ton beginnt bei n/30 s.
//!
//! `K3C_TONSPUR=.work/bild/trailer-ton.wav cargo test -p k3c-game --lib tonspur -- --ignored` schreibt die Datei (Pfad ab
//! Repo-Wurzel, nur unter `.work/`) und daneben Effekte, Musik und Umgebung einzeln.

use std::cell::RefCell;
use std::path::{Path, PathBuf};
use std::rc::Rc;
use std::sync::Arc;

use super::shots::SHOTS;
use super::{Film, Phase};
use crate::audio::mix::Planner;
use crate::audio::output::Output;
use crate::audio::register::load_register;
use crate::audio::tape::{RATE, Reel, allowed, fade_out, limit, loaded, root, write_wav};
use crate::game::layout;
use crate::view::cell::rect;
use crate::view::frame::Frame;
use crate::view::settings::default_settings;

const TPS: usize = 30;
/// Takte der Kulisse nach dem Film (6 s).
const BACKDROP: i64 = 180;
/// Namen der Spuren neben der fertigen Datei; die Nummer ist die Spur auf dem Band.
const STEMS: [&str; 3] = ["effekte", "musik", "umgebung"];

/// Das Klangregister aus `data/`.
pub(super) fn register() -> Arc<crate::audio::register::Register> {
    let read = |file: &str| std::fs::read(root().join("data").join(file)).map_err(|e| e.to_string());
    Arc::new(load_register(&read).expect("Register"))
}

/// Der Frame, den die Listener des Spiels zu diesem Takt bekommen.
pub(super) fn heard(film: &Film) -> Frame {
    let mut f = Frame {
        settings: default_settings(),
        ..Frame::default()
    };
    film.fill(&mut f);
    let mut cells = Vec::new();
    layout::cells(&mut cells, rect(0, 0, 1920, 1080), &f);
    let n = cells.len();
    for c in &mut cells {
        c.camera.scale = layout::scale_n(c, n);
        c.camera = film.camera(&f, c, 1.0);
    }
    f.cells = cells;
    f
}

#[test]
#[ignore = "schreibt die Tonspur des Startfilms, nur mit K3C_TONSPUR"]
fn tonspur() {
    let Some(name) = std::env::var_os("K3C_TONSPUR").map(PathBuf::from) else {
        return;
    };
    assert!(allowed(&name), "K3C_TONSPUR: nur .wav unter .work/: {}", name.display());
    let reg = register();
    let reel = Rc::new(RefCell::new(Reel::default()));
    let (mut plan, mut device) = (Planner::new(Arc::clone(&reg)), loaded(&reg, &reel));
    let mut film = Film::open(true).expect("Film");
    let per_tick = RATE as usize / TPS;
    reel.borrow_mut().roll(per_tick); // Takt 0: das schwarze Bild vor dem Film
    let film_ticks: i64 = SHOTS.iter().map(|s| s.ticks).sum();
    for tick in 1..=film_ticks + BACKDROP {
        film.step();
        let f = heard(&film);
        let mix = plan.plan(&f);
        for e in &mix.effects {
            println!("{tick} {} {:.2}", e.slot, e.gain);
        }
        device.apply(mix);
        reel.borrow_mut().roll(per_tick);
    }
    assert_eq!(film.phase(), Phase::Backdrop);
    assert!(device.notes.iter().all(|n| n.contains("Atlas")), "{:?}", device.notes);
    let (reel, path) = (reel.borrow(), root().join(name));
    let mut mixed = reel.mixed();
    let peak = mixed.iter().fold(0.0f32, |m, v| m.max(v.abs()));
    let least = limit(&mut mixed);
    fade_out(&mut mixed, 1.0);
    println!("Spitze vor dem Begrenzer {peak:.3}, stärkste Senkung {least:.2}");
    std::fs::create_dir_all(path.parent().expect("Ordner")).expect("Ordner");
    for (stem, track) in STEMS.iter().zip(&reel.tracks) {
        write_wav(&path.with_extension(format!("{stem}.wav")), track).expect("Spur");
    }
    write_wav(&path, &mixed).expect("Tonspur");
}

#[test]
fn tonspur_schreibt_nur_unter_work() {
    for (path, want) in [
        (".work/bild/trailer-ton.wav", true),
        (".work/../data/x.wav", false),
        ("public/audio/x.wav", false),
        ("C:/x.wav", false),
        (".work/x.json", false),
    ] {
        assert_eq!(allowed(Path::new(path)), want, "{path}");
    }
}
