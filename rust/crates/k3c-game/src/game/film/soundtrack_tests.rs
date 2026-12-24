//! Tonspur des Startfilms, so wie das Spiel ihn vertont: Planer und Gerät laufen je Takt über den Frame des Films, die Stimmen
//! gehen auf das Tonband (`audio::tape`) statt auf die Soundkarte. Bild n der Aufnahme (`--shots`, ab 0) zeigt Takt n, sein
//! Ton beginnt bei n/30 s.
//!
//! `K3C_TONSPUR=.work/bild/trailer-ton.wav cargo test -p k3c-game --lib tonspur -- --ignored` schreibt die Datei (Pfad ab
//! Repo-Wurzel, nur unter `.work/`) und daneben Effekte, Musik und Umgebung einzeln.

use std::cell::RefCell;
use std::path::{Component, Path, PathBuf};
use std::rc::Rc;
use std::sync::Arc;
use std::time::Duration;

use k3c_platform::AudioOut;

use super::shots::SHOTS;
use super::{Film, Phase};
use crate::audio::mix::{Mix, Planner, Request};
use crate::audio::output::{Device, Output, new_device};
use crate::audio::register::{Register, load_register};
use crate::audio::tape::{RATE, Reel, Tape, fade_out, limit, write_wav};
use crate::game::layout;
use crate::view::cell::rect;
use crate::view::frame::Frame;
use crate::view::settings::default_settings;

const TPS: usize = 30;
/// Takte der Kulisse nach dem Film (6 s).
const BACKDROP: i64 = 180;
/// Namen der Spuren neben der fertigen Datei; die Nummer ist die Spur auf dem Band.
const STEMS: [&str; 3] = ["effekte", "musik", "umgebung"];

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

/// Nur Pfade unter `.work/`, ohne Weg nach oben.
fn allowed(path: &Path) -> bool {
    let plain = path.components().all(|c| matches!(c, Component::Normal(_)));
    plain && path.starts_with(".work") && path.extension().is_some_and(|e| e == "wav")
}

/// Ein Gerät am Tonband, dessen Klänge schon alle geladen sind: Die Aufnahme hängt nicht von der Rechenzeit ab.
fn loaded(reg: &Arc<Register>, reel: &Rc<RefCell<Reel>>) -> Device {
    let mut d = new_device(root().join("public"), Arc::clone(reg));
    let band = Rc::clone(reel);
    d.open = Box::new(move || Ok(Box::new(Tape(Rc::clone(&band))) as Box<dyn AudioOut>));
    let wake = Request {
        slot: "".into(),
        gain: 1.0,
    };
    d.apply(&Mix {
        effect_bus: 1.0,
        effects: vec![wake],
        ..Mix::default()
    });
    let long = reg.effects.iter().filter(|(s, _)| crate::audio::bank::in_background(s));
    let mut files: Vec<(&String, usize)> = long.map(|(_, f)| (f, 0)).collect();
    files.extend(reg.music.values().map(|f| (f, 1)));
    files.extend(reg.ambient.values().map(|f| (f, 2)));
    for (file, track) in files {
        d.store.keep(file);
        let mut wait = 0;
        while d.store.get(file).is_none() && wait < 6000 {
            std::thread::sleep(Duration::from_millis(10));
            d.store.collect(d.ctx.as_deref_mut().expect("Tonband"), &mut d.notes);
            wait += 1;
        }
        let id = d.store.get(file).unwrap_or_else(|| panic!("{file} lädt nicht"));
        reel.borrow_mut().track_of.insert(id, track);
    }
    d
}

/// Der Frame, den die Listener des Spiels zu diesem Takt bekommen.
fn heard(film: &Film) -> Frame {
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
    let read = |file: &str| std::fs::read(root().join("data").join(file)).map_err(|e| e.to_string());
    let reg = Arc::new(load_register(&read).expect("Register"));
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
