//! Das Radar im Bild (B-1387): in jeder Hälfte unten im Fluss über die volle Breite, jede Marke mit gemaltem Zeichen.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_sim::state::{Enemy, ResourceNode, Site, World};

use super::*;
use crate::art::record::{Record, Stamp};
use crate::art::{Config, Library, dry};
use crate::hud::fonts::scale_of;
use crate::hud::radar_plan::{EDGE, Sign};
use crate::hud::testutil::{StubView, set_world, two_players};
use crate::view::cell::{new_camera, rect};
use crate::view::frame::Frame;

const SHEETS: [&str; 2] = ["anzeige/radar", "anzeige/radar-band"];
/// Uferkante als Anteil der Zellenhöhe (`river_rect` beginnt an der Gehlinie, das Wasser erst hier).
const SHORE: f64 = 0.65;

fn painted() -> Option<(Hud, Rc<Painted>)> {
    let sheets = dry::sheets(&SHEETS)?;
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Dateien");
    lib.painted = Some(Rc::clone(&sheets));
    let hud = Hud::new(Some(Rc::new(RefCell::new(lib))), Box::new(StubView));
    Some((hud, sheets))
}

fn halves(w: i64, h: i64, n: i64) -> Vec<Cell> {
    (0..n)
        .map(|i| {
            let r = rect(0, h * i / n, w, h * (i + 1) / n);
            Cell {
                index: i,
                player: i,
                rect: r,
                camera: new_camera(r, 300.0, 40.0),
            }
        })
        .collect()
}

/// Eine Ebene, auf der alles steht; an beiden Enden ein Portal.
fn full(w: &mut World) {
    w.width_units = 1000.0;
    w.castle.x = 272.0;
    for p in &mut w.players {
        p.x = 640.0 + 10.0 * p.index as f64;
    }
    w.portals = vec![0.0, 1000.0];
    let site = |kind: &str, x| Site {
        kind: kind.into(),
        x,
        ..Site::default()
    };
    w.sites = vec![site("stairsUp", 150.0), site("stairsDown", 850.0)];
    w.nodes = [
        ("stoneVein", 400.0),
        ("copperVein", 450.0),
        ("ironVein", 500.0),
        ("crystalVein", 550.0),
    ]
    .map(|(kind, x)| ResourceNode {
        kind: kind.into(),
        x,
        ..ResourceNode::default()
    })
    .to_vec();
    let foe = |x, boss| Enemy {
        kind: "goblin".into(),
        hp: 5.0,
        max_hp: 5.0,
        x,
        boss,
        ..Enemy::default()
    };
    w.enemies = vec![
        foe(600.0, false),
        foe(700.0, false),
        foe(704.0, false),
        foe(800.0, true),
    ];
    w.level.entities = vec![k3c_level::types::Entity {
        kind: "harbor".into(),
        x: 275.0,
        ..Default::default()
    }];
}

fn shown(cells: &[Cell]) -> Option<(Vec<Record>, Rc<Painted>, Frame)> {
    let (mut h, sheets) = painted()?;
    let (mut w, mut f) = two_players(0);
    f.seats.truncate(cells.len());
    full(&mut w);
    set_world(&mut f, &w);
    for i in 0..30 {
        f.clock = f64::from(i) / 30.0;
        h.listen(&f);
    }
    let draw = |c: &Cell| {
        let mut r = Record::default();
        h.draw_cell(&mut r, c);
        r
    };
    Some((cells.iter().map(draw).collect(), sheets, f))
}

fn of<'a>(r: &'a Record, p: &Painted, id: &str, anim: &str) -> Vec<&'a Stamp> {
    let clip = p.clip(id, anim).unwrap_or_else(|| panic!("{id}/{anim} fehlt"));
    r.of(clip.tex).collect()
}

/// Alle Bilder des Radars.
fn radar<'a>(r: &'a Record, p: &Painted) -> Vec<&'a Stamp> {
    let texs: Vec<_> = SHEETS
        .iter()
        .flat_map(|id| p.clips(id).expect("Blatt").values().map(|c| c.tex))
        .collect();
    r.stamps.iter().filter(|s| texs.contains(&s.tex)).collect()
}

/// Bahn und Zeichen aller Größen und Ansichten.
fn each(check: impl Fn(&Record, &Painted, &Cell, f64, &str)) {
    with_profile("k2c", || {
        for (w, h) in [(1920, 1080), (1920, 1200), (2560, 1440)] {
            for n in [1, 2] {
                let cells = halves(w, h, n);
                let Some((recs, sheets, _)) = shown(&cells) else { return };
                for (c, r) in cells.iter().zip(&recs) {
                    let name = format!("{w}x{h}, {n} Spieler, Hälfte {}", c.index);
                    check(r, &sheets, c, scale_of(c, n), &name);
                }
            }
        }
    });
}

/// AC-01: volle Breite je Hälfte, ganz im Fluss unter der Uferkante.
#[test]
fn radar_ueber_die_volle_breite_im_fluss() {
    each(|r, p, c, _, name| {
        let of = |anim| of(r, p, "anzeige/radar-band", anim);
        let band: Vec<_> = ["bahn-links", "bahn-mitte", "bahn-rechts"]
            .into_iter()
            .flat_map(of)
            .collect();
        let (left, right) = (c.rect.min.x as f32, c.rect.max.x as f32);
        let from = band.iter().map(|s| s.at.x).fold(f32::MAX, f32::min);
        let to = band.iter().map(|s| s.at.x + s.at.w).fold(f32::MIN, f32::max);
        assert!(
            (from - left).abs() < 1.0 && (to - right).abs() < 1.0,
            "{name}: Bahn {from}..{to}"
        );
        let shore = c.rect.min.y as f64 + SHORE * c.rect.dy() as f64;
        for s in radar(r, p) {
            assert!(f64::from(s.at.y) > shore, "{name}: {:?} über dem Ufer {shore}", s.at);
            assert!(
                f64::from(s.at.y + s.at.h) <= c.rect.max.y as f64 + 0.5,
                "{name}: {:?} zu tief",
                s.at
            );
        }
        // Die Portale an beiden Enden der Ebene stehen ganz im Bild, je am Ende der Bahn
        let ends = p.clip("anzeige/radar", "portal").expect("Portal").tex;
        let ends: Vec<_> = r.of(ends).map(|s| (s.at.x, s.at.x + s.at.w)).collect();
        assert_eq!(ends.len(), 2, "{name}");
        let (a, b) = (ends[0].0.min(ends[1].0), ends[0].1.max(ends[1].1));
        assert!(a >= left && b <= right, "{name}: {a}..{b}");
        assert!(
            f64::from(a - left) < EDGE && f64::from(right - b) < 1.4 * EDGE,
            "{name}: {a}..{b}"
        );
    });
}

/// AC-02: Jede Art von Marke hat ein gemaltes Zeichen, und auf einer Ebene mit allem steht auch jedes im Bild.
#[test]
fn jede_marke_hat_ein_gemaltes_zeichen() {
    let Some(p) = dry::sheets(&SHEETS) else { return };
    // das Zelt der Lager zeichnet das Radar selbst (B-1476)
    for sign in Sign::ALL.into_iter().filter(|s| *s != Sign::Camp) {
        let (anim, body) = sign.sheet();
        let clip = p
            .clip("anzeige/radar", anim)
            .unwrap_or_else(|| panic!("{anim} ist nicht gemalt"));
        let wide = f64::from(clip.w / clip.density);
        assert!(
            body < wide && body > 0.6 * wide,
            "{anim}: Körper {body} im Blatt {wide}"
        );
    }
    each(|r, p, c, _, name| {
        let (own, other) = if c.player == 0 {
            ("koenig-blau", "koenig-rot")
        } else {
            ("koenig-rot", "koenig-blau")
        };
        for anim in [
            "burg",
            "portal",
            "hafen",
            "treppe-auf",
            "treppe-ab",
            "ader-stein",
            "ader-kupfer",
            "ader-eisen",
            "ader-kristall",
            "gegner",
            "schar",
            "boss",
            "eigen",
            own,
            other,
        ] {
            assert!(!of(r, p, "anzeige/radar", anim).is_empty(), "{name}: {anim} fehlt");
        }
        let at = |anim| r.first(p.clip("anzeige/radar", anim).expect("Blatt").tex);
        assert!(
            at("eigen") < at(own) && at(other) < at("eigen"),
            "{name}: {own} steht vorn"
        );
    });
}

/// Der Lichtschein liegt über dem Ausschnitt der Kamera, die Zeichen sind rund 45 Punkte hoch.
#[test]
fn licht_folgt_der_kamera() {
    each(|r, p, c, k, name| {
        let light = of(r, p, "anzeige/radar-band", "licht")[0].at;
        let (from, to) = radar_view(&c.camera, 1000.0);
        let span = c.rect.dx() as f64 / (SIZE * k);
        let mid = track_x((from + to) / 2.0, span) * SIZE * k;
        assert!(
            (f64::from(light.x + light.w / 2.0) - mid).abs() < 2.0,
            "{name}: {light:?}, Mitte {mid}"
        );
        let castle = of(r, p, "anzeige/radar", "burg")[0].at;
        assert!(
            f64::from(castle.h) / k > 45.0 && f64::from(castle.h) / k < 75.0,
            "{name}: {castle:?}"
        );
    });
}

/// Wenige Zeichenbefehle: auch mit allem auf einmal höchstens 40 Bilder.
#[test]
fn radar_braucht_wenige_bilder() {
    each(|r, p, _, _, name| {
        let n = radar(r, p).len();
        assert!(n <= 40, "{name}: {n}");
    });
}

/// Unter Skill-Menü und Seekarte sowie in der Pause steht kein Radar.
#[test]
fn unter_karte_menue_und_pause_kein_radar() {
    with_profile("k2c", || {
        let Some((mut h, sheets)) = painted() else { return };
        let (mut w, mut f) = two_players(0);
        full(&mut w);
        set_world(&mut f, &w);
        h.listen(&f);
        let c = halves(1920, 1080, 2)[0];
        let band = sheets.clip("anzeige/radar-band", "bahn-mitte").expect("Bahn").tex;
        let mut count = |set: fn(&mut SeatState)| {
            let keep = h.seats[0].lean.quiet;
            set(&mut h.seats[0]);
            let mut r = Record::default();
            h.draw_cell(&mut r, &c);
            let st = &mut h.seats[0];
            (st.sea.open, st.menu.open, st.lean.quiet) = (false, false, keep);
            r.of(band).count()
        };
        assert!(count(|_| {}) > 0, "Gegenprobe");
        assert_eq!(count(|s| s.sea.open = true), 0, "Seekarte");
        assert_eq!(count(|s| s.menu.open = true), 0, "Skill-Menü");
        assert_eq!(count(|s| s.lean.quiet = true), 0, "Pause");
    });
}
