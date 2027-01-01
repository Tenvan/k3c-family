//! Tests der Drehbücher der Welten (B-1572): Sätze, Bühne und Kamera.

use super::*;
use crate::audio::testutil::public_dir;
use crate::audio::voice::slot_of;
use crate::game::film::duels::STRIKE;
use crate::game::film::show::TALE_LEAD;
use crate::game::film::tales::TALES;
use crate::game::film::voice_tests::end_tick;
use crate::game::layout;
use crate::local::route::load_world_def;
use crate::view::cell::rect;
use crate::view::frame::{Frame, Scenery};

/// Die Welt `id` aus `data/worlds`.
pub fn world_def(id: &str) -> WorldDef {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/worlds");
    load_world_def(Some(&dir), id).expect(id)
}

fn tale(id: &str) -> Film {
    Film::tale(&world_def(id)).expect("Intro").expect(id)
}

/// Kamera und halbe Bildbreite im Fenster 1920 × 1080, dazu der König.
fn view(film: &Film) -> (f64, f64, f64) {
    let mut f = Frame::default();
    film.fill(&mut f);
    assert_eq!(f.scenery, Scenery::Film);
    let mut cells = Vec::new();
    layout::cells(&mut cells, rect(0, 0, 1920, 1080), &f);
    f.cells.clone_from(&cells);
    let cam = film.camera(&f, &cells[0], 1.0);
    (cam.x, cam.half / cam.scale, f.monarch(0).expect("König").x)
}

/// Jede Welt hat ihr eigenes Intro auf ihrer eigenen Insel; eine fremde Welt bekommt keins.
#[test]
fn jede_welt_erzaehlt_ihre_eigene_geschichte() {
    let mut lines: Vec<&str> = Vec::new();
    for t in &TALES {
        let film = tale(t.world);
        assert_eq!(film.world().world_id, t.world);
        assert_eq!(film.world().players[0].mount, t.mount);
        assert!((4..=6).contains(&t.script.len()), "{}", t.world);
        lines.extend(t.script.iter().flat_map(|s| s.line));
    }
    let all = lines.len();
    lines.sort_unstable();
    lines.dedup();
    assert_eq!(lines.len(), all, "kein Satz doppelt");
    let mut other = world_def("nil");
    other.id = "atlantis".into();
    assert!(Film::tale(&other).is_none());
}

/// AC-03: Jeder Satz liegt in beiden Sprachen vor und ist zu Ende, bevor seine Einstellung endet.
#[test]
fn jeder_satz_passt_in_seine_einstellung() {
    for t in &TALES {
        for shot in t.script {
            for (lang, line) in shot.line.iter().enumerate() {
                assert!(!line.is_empty(), "{}: Einstellung ohne Satz", t.world);
                let slot = slot_of(line).unwrap_or_else(|| panic!("ohne Aufnahme: {line}"));
                assert_eq!(slot.ends_with("en"), lang == 1, "{line}: {slot}");
                let file = crate::audio::voice::all().find(|v| v.1 == slot).expect("Datei").2;
                assert!(public_dir().join(file).is_file(), "{file}");
                let end = end_tick(TALE_LEAD + 1.0, file);
                assert!(end <= shot.ticks as f64, "{file} endet bei {end:.0} von {}", shot.ticks);
            }
        }
    }
}

/// Der Film ist kurz, fährt ohne Schnitt und Sprung, bleibt in der Stufe und endet schwarz ohne Kulisse.
#[test]
fn die_fahrt_ist_kurz_und_springt_nicht() {
    let mut bad = Vec::new();
    for t in &TALES {
        let mut film = tale(t.world);
        let mut last: Option<(f64, f64, f64)> = None;
        let mut ticks = 0;
        while film.phase() == Phase::Rolling {
            film.step();
            ticks += 1;
            let (x, half, king) = view(&film);
            if let Some((x0, half0, king0)) = last {
                if (x - x0).abs() > 4.0 {
                    bad.push(format!("{} Takt {ticks}: Kamera {:.1}", t.world, x - x0));
                }
                let seen = (king0 - x0).abs() < half0 || (king - x).abs() < half;
                if seen && (king - king0).abs() > 1.5 {
                    bad.push(format!(
                        "{} Takt {ticks} E{}: König {king0:.1} → {king:.1}, Kamera {x0:.1} ± {half0:.1}",
                        t.world, film.shot
                    ));
                }
            }
            let crown = film.world().players[0].crown.is_none();
            assert!(crown, "{} Takt {ticks}: Krone verloren", t.world);
            last = Some((x, half, king));
        }
        println!("{}: {:.1} s", t.world, f64::from(ticks) / 30.0);
        assert!(ticks <= 45 * 30, "{}: {ticks} Takte", t.world);
        assert_eq!(film.phase(), Phase::Over);
        assert!(film.told() && film.veil() >= 1.0 && film.title() <= 0.0);
    }
    assert!(bad.is_empty(), "{bad:#?}");
}

/// Was der Satz nennt, geschieht auch: die Sphinx brüllt und die Meute flieht, die Trommel ruft, der Turm weissagt.
#[test]
fn die_wunder_der_welten_wirken() {
    for (id, want) in [("nil", "sphinxRoar"), ("sengoku", "drumCall"), ("britannien", "omen")] {
        let mut film = tale(id);
        let mut seen = Vec::new();
        while film.phase() == Phase::Rolling {
            film.step();
            let mut f = Frame::default();
            film.fill(&mut f);
            let hits = f.events.iter().filter(|e| e.type_() == want);
            seen.extend(hits.map(|_| (film.shot, film.tick)));
        }
        println!("{id}: {want} {seen:?}");
        assert_eq!(seen.len(), 1, "{id}: {want} {seen:?}");
        assert!(seen[0].1 > 15, "{id}: erst wenn das Bild steht, {seen:?}");
    }
}

/// Satz 3 aus Sengoku: Jemand nimmt im Dojo ein Katana. Das Wetter, von dem ein Satz spricht, liegt über dem Bild.
#[test]
fn katana_und_wetter_sind_zu_sehen() {
    let mut film = tale("sengoku");
    let mut taken = Vec::new();
    let mut before = 0;
    while film.phase() == Phase::Rolling {
        film.step();
        let ninjas = film.world().troops.iter().filter(|t| t.kind == "ninja").count();
        if film.shot == 2 && film.flight.is_none() && ninjas > before {
            taken.push(film.tick);
        }
        before = ninjas;
    }
    println!("Katana genommen: {taken:?}");
    assert!(taken.first().is_some_and(|t| *t > 20), "{taken:?}");
    for (id, shot, want) in [
        ("sengoku", 3, "taifun"),
        ("sengoku", 4, "taifun"),
        ("nil", 2, "flut"),
        ("nil", 3, "sandstorm"),
        ("britannien", 0, "fog"),
        ("britannien", 4, "bloodMoon"),
    ] {
        let mut film = tale(id);
        let (mut seen, mut all) = (0, 0);
        while film.phase() == Phase::Rolling && film.shot <= shot {
            film.step();
            if film.shot == shot && film.flight.is_none() {
                let w = film.world();
                let sky = format!("{:?} {:?}", w.weather, w.night_events).to_lowercase();
                seen += usize::from(sky.contains(&want.to_lowercase()));
                all += 1;
            }
        }
        println!("{id} {shot}: {want} {seen}/{all}");
        assert!(seen * 3 >= all, "{id} {shot}: {want} nur {seen} von {all} Takten");
    }
}

/// B-1521: Jeder Schlag des Königs hat ein Ziel in Reichweite.
#[test]
fn schlaege_treffen() {
    for t in &TALES {
        let mut film = tale(t.world);
        while film.phase() == Phase::Rolling {
            if film.flight.is_none() {
                let mut trial = film.isl.clone();
                let mut set = Set::new(&mut trial, &film.data, film.king);
                if (film.shot().act)(&mut set, film.tick).attack {
                    let w = film.world();
                    let king = &w.players[0];
                    let ahead = |x: f64| (x - king.x) * king.facing as f64;
                    let hit = w
                        .enemies
                        .iter()
                        .any(|e| e.hp > 0.0 && (0.0..=STRIKE).contains(&ahead(e.x)));
                    assert!(hit, "{} Einstellung {} Takt {}", t.world, film.shot, film.tick);
                }
            }
            film.step();
        }
    }
}

/// Der Bau, von dem der Satz spricht, steht genau einmal da und ist im Bild; der erste Satz spricht vom Reiter allein.
#[test]
fn genannte_bauten_sind_im_bild() {
    let named = [
        ("standard", 3, "stairsDown"),
        ("nil", 1, "sunTemple"),
        ("nil", 2, "nileGauge"),
        ("nil", 4, "sphinx"),
        ("sengoku", 1, "teaHouse"),
        ("sengoku", 2, "ninjaDojo"),
        ("sengoku", 4, "drumTower"),
        ("britannien", 1, "swordStone"),
        ("britannien", 2, "roundTable"),
        ("britannien", 3, "wizardTower"),
        ("britannien", 4, "swordStone"),
    ];
    for (id, shot, kind) in named {
        let mut film = tale(id);
        let mut seen = 0;
        while film.phase() == Phase::Rolling && film.shot <= shot {
            film.step();
            if film.shot != shot || film.flight.is_some() {
                continue;
            }
            let (x, half, _) = view(&film);
            let sites = film
                .world()
                .sites
                .iter()
                .filter(|s| s.kind == kind && s.state == "built");
            let at: Vec<f64> = sites.map(|s| s.x).collect();
            assert!(at.len() <= 1, "{id} {shot}: {kind} steht mehrfach {at:?}");
            seen += usize::from(at.iter().any(|a| (a - x).abs() < half - 3.0));
        }
        assert!(seen >= 75, "{id} {shot}: {kind} nur {seen} Takte im Bild");
    }
}

/// Satz 1 aus Sengoku spricht von den Reisfeldern: Der König reitet vor ihnen (`regions_tests`: sie reichen bis etwa 65 Units vor
/// die Burg), und noch kein Haus der Siedlung ist im Bild.
#[test]
fn sengoku_beginnt_vor_den_reisfeldern() {
    let mut film = tale("sengoku");
    while film.flight.is_none() {
        film.step();
        let (x, half, _) = view(&film);
        let w = film.world();
        assert!(x + half > w.hub_x - 60.0, "Takt {}: nur Wald im Bild", film.tick);
        let house = |s: &k3c_sim::state::Site| s.state == "built" && (s.x - x).abs() < half;
        assert!(!w.sites.iter().any(house), "Takt {}: Haus im Bild", film.tick);
    }
}

/// Der Ton bekommt nur die Sätze dieser Welt in der gewählten Sprache, und nach dem Überspringen keinen mehr.
#[test]
fn ton_kennt_nur_die_saetze_dieses_films() {
    for (lang, name) in ["de", "en"].into_iter().enumerate() {
        let mut film = tale("sengoku");
        let heard = |film: &Film| {
            let mut f = Frame::default();
            f.settings.language = name.into();
            film.fill(&mut f);
            (f.script, f.voice)
        };
        let own: Vec<&str> = film.script.iter().map(|s| s.line[lang]).collect();
        assert_eq!(heard(&film), (own.clone(), None));
        for _ in 0..60 {
            film.step();
        }
        assert_eq!(heard(&film), (own.clone(), Some(own[0])));
        film.skip();
        film.step();
        assert_eq!(heard(&film), (Vec::new(), None));
    }
}
