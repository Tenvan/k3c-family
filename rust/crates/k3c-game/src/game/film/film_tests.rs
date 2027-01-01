//! Tests des Startfilms.

use std::rc::Rc;

use k3c_platform::{InputState, Key};

use super::duels::STRIKE;
use super::set::Set;
use super::shots::{Anchor, SHOTS};
use super::wish::FilmWish;
use super::{CUT, Film, Phase, RISE};
use crate::art::record::Record;
use crate::audio::mix::Planner;
use crate::audio::music::MusicState;
use crate::game::testutil::{FakeSim, Log, parts};
use crate::game::{Args, Game, Mode, layout};
use crate::menu::draw::{Page, Painter, Row};
use crate::view::cell::{rect, window_cell};
use crate::view::frame::{Frame, Scenery};
use crate::view::screen::{Ground, StepKind};

fn frame(film: &Film) -> Frame {
    let mut f = Frame::default();
    film.fill(&mut f);
    f
}

/// Der Film dauert knapp zwei Minuten und geht ohne Schnitt in die Kulisse über.
#[test]
fn film_laeuft_durch_und_wird_kulisse() {
    let mut film = Film::open(true).expect("Film");
    let total: i64 = SHOTS.iter().map(|s| s.ticks).sum();
    let mut ran = 0;
    while film.phase() == Phase::Rolling {
        film.step();
        ran += 1;
        assert!(film.veil() < 0.01 || ran <= CUT, "kein Schnitt: Takt {ran}");
    }
    assert!(
        (total..=175 * 30).contains(&ran),
        "{ran} Takte bei {total} in Einstellungen"
    );
    assert_eq!(film.phase(), Phase::Backdrop);
    let f = frame(&film);
    assert_eq!(f.scenery, Scenery::Menu);
    assert!(film.veil() < 0.01, "kein Schwarz am Übergang");
    for _ in 0..RISE {
        film.step();
    }
    assert!(film.hidden() < 0.01, "Menü da");
}

/// Der König steht in jeder Einstellung im Bild oder die Kamera zeigt bewusst Portal, und niemand raubt ihm die Krone.
#[test]
fn jede_einstellung_zeigt_koenig_oder_portal() {
    let mut film = Film::open(true).expect("Film");
    let win = rect(0, 0, 1920, 1080);
    let mut seen = vec![0i64; SHOTS.len()];
    while film.phase() == Phase::Rolling {
        film.step();
        let mut f = frame(&film);
        let mut cells = Vec::new();
        layout::cells(&mut cells, win, &f);
        f.cells.clone_from(&cells);
        let c = cells.first().expect("eine Zelle");
        let cam = film.camera(&f, c, 1.0);
        let m = f.monarch(0).expect("König");
        assert!(m.crown.is_none(), "Krone verloren in Einstellung {}", film.shot);
        let half = cam.half / cam.scale;
        if film.flight.is_none() && film.tick > 0 && (m.x - cam.x).abs() < half {
            seen[film.shot] += 1;
        }
        let w = f.stages[0].world.as_deref().expect("Welt");
        assert!(
            cam.x - half > -0.01 && cam.x + half < w.width_units + 0.01,
            "Kamera in der Stufe"
        );
    }
    for (i, (n, s)) in seen.iter().zip(SHOTS).enumerate() {
        let share = *n as f64 / s.ticks as f64;
        assert!(
            i == 4 || share > 0.75,
            "Einstellung {i}: König nur in {share:.2} des Bilds"
        );
    }
}

/// Eine Taste blendet ab und führt zur Kulisse, ohne den Rest des Films.
#[test]
fn abbruch_fuehrt_zur_kulisse() {
    let mut film = Film::open(true).expect("Film");
    for _ in 0..40 {
        film.step();
    }
    film.skip();
    for _ in 0..=CUT {
        film.step();
    }
    assert_eq!(film.phase(), Phase::Backdrop);
    for _ in 0..RISE + CUT {
        film.step();
    }
    assert!(film.veil() < 0.01 && film.hidden() < 0.01 && film.ready());
}

/// Die gezeigte Tageszeit folgt dem Drehbuch, die Kulisse bleibt am Morgen.
#[test]
fn tageszeit_folgt_dem_drehbuch() {
    let mut film = Film::open(true).expect("Film");
    film.step();
    let first = frame(&film);
    assert_eq!(first.stages[0].world.as_deref().expect("Welt").cycle.phase, "dawn");
    let mut menu = Film::open(false).expect("Kulisse");
    for _ in 0..3000 {
        menu.step();
    }
    let h = menu.hour();
    assert!((0.3..0.9).contains(&h), "Stunde {h}");
}

/// Zeichnet die Seite über ein weißes Bild und liefert den Bildpunkt rechts in der Mitte.
fn right_edge(ground: Ground) -> f32 {
    let mut dst = Record::default();
    let mut paint = Painter::new(None, None);
    let mut pg = Page::default();
    pg.add(Row::default());
    paint.ground = ground;
    paint.page(&mut dst, &window_cell(rect(0, 0, 640, 360)), &pg);
    dst.over_white(636.5, 180.5)[0]
}

/// Mit einer Welt hinter dem Menü bleibt sie rechts unverdeckt; ohne sie deckt der dunkle Grund alles.
#[test]
fn welt_bleibt_sichtbar() {
    assert!(right_edge(Ground::Dark) < 0.2, "der dunkle Grund deckt");
    assert_eq!(right_edge(Ground::World { rise: 1.0 }), 1.0, "die Welt bleibt sichtbar");
}

/// Der Schalter kennt drei Worte; ein anderes lehnt die Prüfung der Schalter ab.
#[test]
fn schalter_film() {
    for (word, want) in [
        ("an", FilmWish::On),
        ("aus", FilmWish::Off),
        ("kulisse", FilmWish::Backdrop),
    ] {
        assert_eq!(FilmWish::parse(word), want);
    }
    assert_eq!(FilmWish::parse("vielleicht"), FilmWish::Unknown);
}

/// Jede Einstellung mit Zeile hat sie in beiden Sprachen.
#[test]
fn zeilen_in_beiden_sprachen() {
    for s in SHOTS {
        assert_eq!(s.line[0].is_empty(), s.line[1].is_empty(), "{:?}", s.line);
        if let ([a, b], false) = (super::curtain::halves(s.line[0]), s.line[0].is_empty()) {
            assert!(a.len().abs_diff(b.len()) < 24, "ungleich geteilt: {a} / {b}");
        }
    }
}

/// Takte, bis das Menü (es beendet das Programm bei seinem ersten Update) an der Reihe ist; `key` drückt eine Taste.
fn ticks_until_menu(key: bool) -> i64 {
    let log: Log = Rc::default();
    let sim = FakeSim::new(0).0.with_script(vec![Frame::default()]);
    let mut g = Game::new(parts(StepKind::Quit, &log, Vec::new()), Box::new(sim), Args::default()).expect("Schleife");
    g.film = Some(Film::open(true).expect("Film"));
    for t in 0..6000 {
        if g.mode() == Mode::Quit {
            return t;
        }
        let mut raw = InputState::new();
        if key && t == 30 {
            raw.keys.press(Key::Space);
        }
        g.advance(&raw);
        assert!(
            g.mode() == Mode::Quit || g.frame().scenery.on(),
            "Takt {t}: ohne Landschaft"
        );
    }
    6000
}

/// Im Film gehört jede Taste dem Film; das Menü nimmt erst Eingaben an, wenn es zu sehen ist.
#[test]
fn menue_wartet_bis_es_zu_sehen_ist() {
    let total: i64 = SHOTS.iter().map(|s| s.ticks).sum();
    let early = ticks_until_menu(true);
    assert!(
        (30 + CUT..30 + CUT + RISE + 5).contains(&early),
        "nach der Taste {early} Takte"
    );
    let late = ticks_until_menu(false);
    assert!(
        (total + 12 * 60..total + 12 * 150 + RISE + 5).contains(&late),
        "von selbst {late} von {total} Takten"
    );
}

/// Zwischen zwei Takten gleitet die Kamera: Mehrere Bilder je Takt zoomen nicht jedes Mal von Neuem (das Bild pumpte).
#[test]
fn kamera_gleitet_zwischen_den_takten() {
    let log: Log = Rc::default();
    let sim = FakeSim::new(0).0.with_script(vec![Frame::default()]);
    let mut g = Game::new(parts(StepKind::Quit, &log, Vec::new()), Box::new(sim), Args::default()).expect("Schleife");
    g.film = Some(Film::open(true).expect("Film"));
    let mut last: Option<(f64, f64)> = None;
    for t in 0..200 {
        g.advance(&InputState::new());
        for alpha in [0.0, 0.4, 0.8] {
            let mut cells = std::mem::take(&mut g.frame.cells);
            g.blend.apply(&mut g.frame, &mut cells, alpha);
            g.frame.cells = cells;
            g.film_camera(alpha);
            let k = g.frame.cells[0].camera;
            let mut cells = std::mem::take(&mut g.frame.cells);
            g.blend.restore(&mut g.frame, &mut cells);
            g.frame.cells = cells;
            if let Some((scale, x)) = last.filter(|_| t > 2) {
                let (zoom, step) = ((k.scale / scale - 1.0).abs(), (k.x - x).abs());
                assert!(zoom < 0.002, "Takt {t}, Anteil {alpha}: Maßstab springt um {zoom}");
                assert!(step < 0.2, "Takt {t}, Anteil {alpha}: Kamera springt um {step} Units");
            }
            last = Some((k.scale, k.x));
        }
    }
}

/// Jede Klasse zeigt ihre Zauber, und der Häuptling fällt erst durch den Meteor.
#[test]
fn klassen_zaubern_und_der_haeuptling_faellt() {
    let mut film = Film::open(true).expect("Film");
    let mut casts: Vec<(usize, String)> = Vec::new();
    let mut fallen = Vec::new();
    // bis in den Morgen: die Flüge zwischen den Stationen kommen zur Spielzeit dazu
    while film.shot + 1 < SHOTS.len() {
        film.step();
        for e in frame(&film).events {
            match e.type_() {
                "skillCast" => casts.push((film.shot, e.data["skill"].as_str().unwrap_or("").to_string())),
                "bossDefeated" => fallen.push((film.shot, film.tick)),
                _ => {}
            }
        }
    }
    let shown = |shot: usize| -> Vec<&str> {
        let own = casts.iter().filter(|c| c.0 == shot);
        own.map(|c| c.1.as_str()).collect()
    };
    assert_eq!(shown(6), ["ironWall", "taunt", "shieldBash"], "Tank");
    assert_eq!(shown(7), ["fireball", "iceWall", "lightningStorm"], "Zauberer");
    assert_eq!(shown(8), ["divineShield", "heal", "groupHeal"], "Heiler");
    assert_eq!(shown(9), ["smokeBomb", "backstab"], "Dieb");
    assert_eq!(
        shown(11),
        ["divineShield", "fireball", "lightningStorm", "meteor"],
        "Häuptling"
    );
    assert_eq!(fallen.len(), 1, "{fallen:?}");
    assert!(fallen[0].0 == 11 && (340..345).contains(&fallen[0].1), "{fallen:?}");
}

/// Hinter dem Menü bleibt es Morgen, auch wenn es sehr lange offen steht.
#[test]
fn kulisse_wird_nie_nacht() {
    let mut film = Film::open(false).expect("Film");
    // knapp vor dem Abend der Insel beginnen, sonst rechnete der Test eine Viertelstunde Spielzeit
    Set::new(&mut film.isl, &film.data, film.king).hour(1.97);
    for _ in 0..30 * 60 {
        film.step();
        let phase = film.isl.stages[0].cycle.phase.as_str();
        assert!(
            film.phase() != Phase::Backdrop || matches!(phase, "dawn" | "day" | "dusk"),
            "{phase}"
        );
    }
    assert_ne!(film.isl.stages[0].cycle.phase, "night");
}

/// Eine Fahrt ohne Schnitt: Die Kamera springt nie, und der König wird nie vor ihren Augen versetzt.
#[test]
fn die_fahrt_springt_nicht() {
    let mut film = Film::open(true).expect("Film");
    let win = rect(0, 0, 1920, 1080);
    let mut last: Option<(f64, f64, f64)> = None;
    let mut bad = Vec::new();
    for t in 0..6000 {
        film.step();
        if film.phase() != Phase::Rolling {
            break;
        }
        let mut f = frame(&film);
        let mut cells = Vec::new();
        layout::cells(&mut cells, win, &f);
        f.cells.clone_from(&cells);
        let cam = film.camera(&f, &cells[0], 1.0);
        let king = f.monarch(0).expect("König").x;
        let half = cam.half / cam.scale;
        if let Some((x, k, h)) = last {
            if (cam.x - x).abs() > 6.0 {
                bad.push(format!("Takt {t} Einstellung {}: Kamera {:.1}", film.shot, cam.x - x));
            }
            let seen = (k - x).abs() < h || (king - cam.x).abs() < half;
            if seen && (king - k).abs() > 1.5 {
                bad.push(format!("Takt {t} Einstellung {}: König {:.1}", film.shot, king - k));
            }
        }
        last = Some((cam.x, king, half));
    }
    assert!(bad.is_empty(), "{bad:#?}");
}

/// B-1518: Der Angriff wechselt die Musik: vor dem Portal ruhig, mit dem Portal Gefahr, an der Mauer der Kampf.
#[test]
fn angriff_wechselt_die_musik() {
    let mut plan = Planner::new(super::soundtrack_tests::register());
    let mut film = Film::open(true).expect("Film");
    let portal = SHOTS
        .iter()
        .position(|s| matches!(s.cam[0], Anchor::Portal(_)))
        .expect("Portal");
    let mut heard = vec![Vec::new(); SHOTS.len()];
    while film.phase() == Phase::Rolling {
        film.step();
        plan.plan(&super::soundtrack_tests::heard(&film));
        if film.flight.is_none() {
            heard[film.shot].push(plan.score.state);
        }
    }
    assert!(heard[..portal].iter().flatten().all(|m| !m.tense()), "vorher ruhig");
    assert_eq!(heard[portal].first(), Some(&MusicState::Warning), "Portal: Warnung");
    assert!(heard[portal].iter().all(|m| m.tense()), "bleibt Gefahr");
    let wall = &heard[portal + 1];
    assert!(wall.iter().all(|m| *m == MusicState::Battle), "Mauer: Kampf");
}

/// B-1521: Jeder Schlag im Film hat ein Ziel in Blickrichtung und in Reichweite.
#[test]
fn jeder_schlag_hat_ein_ziel() {
    let mut film = Film::open(true).expect("Film");
    let mut strikes = 0;
    while film.phase() == Phase::Rolling {
        if film.flight.is_none() && film.walk.is_none() {
            let mut trial = film.isl.clone();
            let mut set = Set::new(&mut trial, &film.data, film.king);
            if (SHOTS[film.shot].act)(&mut set, film.tick).attack {
                let w = &film.isl.stages[0];
                let king = w.players.iter().find(|p| p.index == film.king).expect("König");
                let ahead = |x: f64| (x - king.x) * king.facing as f64;
                let hit = w
                    .enemies
                    .iter()
                    .any(|e| e.hp > 0.0 && (0.0..=STRIKE).contains(&ahead(e.x)));
                assert!(hit, "Einstellung {} Takt {}: Schlag ins Leere", film.shot, film.tick);
                strikes += 1;
            }
        }
        film.step();
    }
    assert!(strikes > 0, "der König schlägt im Film");
}

/// B-1523: Wer den Häuptling angreift, sieht ihn an; beim Meteor bis zu dessen Fall.
#[test]
fn koenig_sieht_beim_meteor_zum_haeuptling() {
    let mut film = Film::open(true).expect("Film");
    let (mut meteor, mut fallen) = (false, false);
    while film.phase() == Phase::Rolling && !fallen {
        film.step();
        let events = frame(&film).events;
        let cast = events
            .iter()
            .any(|e| e.type_() == "skillCast" && e.data["skill"] == "meteor");
        meteor |= cast;
        fallen |= events.iter().any(|e| e.type_() == "bossDefeated");
        let w = &film.isl.stages[0];
        let boss = w.enemies.iter().find(|e| e.boss && e.hp > 0.0);
        if let (true, Some(b)) = (meteor, boss) {
            let king = w.players.iter().find(|p| p.index == film.king).expect("König");
            assert!((b.x - king.x) * king.facing as f64 > 0.0, "Takt {}: Rücken", film.tick);
        }
    }
    assert!(meteor && fallen, "Meteor und Fall");
}
