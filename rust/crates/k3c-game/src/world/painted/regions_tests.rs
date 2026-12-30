//! B-1393: Jede Insel zeigt je Ebene mehrere Gegenden, sie liegen je Welt fest und gehen weich ineinander über.

use std::collections::BTreeSet;

use k3c_data::painted_tables::{table, with_table};
use k3c_sim::campaign::new_world;
use k3c_sim::world::Options;

use super::*;
use crate::world::painted::level_tests::{draw, world};
use crate::world::painted::regions_testutil::{first_only, plain};

const LEVELS: [&str; 5] = ["forest", "cave", "mine", "ironhold", "crystal"];
/// Alle Tabellen mit Gegenden; die eigenen Welten haben eigene Oberflächen.
const TABLES: [&str; 8] = [
    "forest",
    "cave",
    "mine",
    "ironhold",
    "crystal",
    "nil",
    "sengoku",
    "britannien",
];

fn regions(wd: &SimWorld, all: &[Region]) -> Regions {
    let mut r = Regions::default();
    r.update(wd, all);
    r
}

/// `n` Gegenden ohne eigene Stimmung.
fn blank(n: usize) -> Vec<Region> {
    let one = |i: usize| Region {
        name: i.to_string(),
        mood: Mood::default(),
        home: false,
    };
    (0..n).map(one).collect()
}

fn plain_world(seed: &str) -> SimWorld {
    SimWorld {
        seed: seed.into(),
        width_units: 520.0,
        ..SimWorld::default()
    }
}

/// AC-01: Auf jeder Ebene einer Standardinsel liegen mindestens drei verschiedene Gegenden.
#[test]
fn jede_ebene_zeigt_mindestens_drei_gegenden() {
    for (depth, level) in (0_i64..).zip(LEVELS) {
        let sheets = if depth == 0 {
            vec![level, "nil", "sengoku", "britannien"]
        } else {
            vec![level]
        };
        for n in 0..6 {
            let wd = new_world(depth, &format!("gegend-{n}"), Options::default()).expect("Welt");
            assert_eq!(wd.biome.id, level, "Tiefe und Ebene passen");
            for sheet in &sheets {
                let r = regions(&wd, &table(sheet).expect(sheet).regions);
                let seen: BTreeSet<usize> = r.stretches.iter().map(|s| s.1).collect();
                assert!(seen.len() >= 3, "{sheet}, Welt {n}: {seen:?}");
            }
        }
    }
}

/// Verschieden heißt: eigene Silhouette im Hintergrund und eigenes Licht, nicht nur andere Hügel.
#[test]
fn jede_gegend_hat_eigene_ferne_und_eigenes_licht() {
    for name in TABLES {
        let t = table(name).expect(name);
        let far = |bit: usize| -> BTreeSet<&str> {
            let rows = t.rows.far.iter().chain(&t.rows.mid);
            let own = rows.filter(|r| r.kind == Kind::Strip && r.mask & (1 << bit) != 0);
            own.map(|r| r.piece.as_str()).collect()
        };
        assert!(t.regions.len() >= 3, "{name}");
        for (i, a) in t.regions.iter().enumerate() {
            assert!(!far(i).is_empty(), "{name}, {}: kein eigenes Panorama", a.name);
            for (j, b) in t.regions.iter().enumerate().skip(i + 1) {
                assert!(far(i).is_disjoint(&far(j)), "{name}: {} und {}", a.name, b.name);
                assert_ne!(a.mood, b.mood, "{name}: {} und {}", a.name, b.name);
            }
        }
    }
}

#[test]
fn lage_haengt_nur_am_seed_und_nachbarn_sind_verschieden() {
    let mut layouts = BTreeSet::new();
    for n in 0..12 {
        let mut wd = plain_world(&format!("lage-{n}"));
        let first = regions(&wd, &blank(4)).stretches;
        wd.nodes.push(k3c_sim::state::ResourceNode::default());
        wd.portals.push(40.0);
        assert_eq!(first, regions(&wd, &blank(4)).stretches, "Spielstand verschiebt nichts");
        assert!(first.windows(2).all(|p| p[0].1 != p[1].1), "{first:?}");
        assert!((first.last().expect("Gegend").0 - wd.width_units).abs() < 1e-6);
        layouts.insert(format!("{first:?}"));
    }
    assert!(layouts.len() > 6, "andere Welt, andere Lage");
}

/// Die weißen Klippen und die Reisterrassen, von denen der Vorspann erzählt, liegen immer an Siedlung und Anritt.
#[test]
fn heimat_liegt_um_die_siedlung() {
    for name in ["britannien", "sengoku"] {
        let all = &table(name).expect(name).regions;
        let home = all.iter().position(|r| r.home).expect("Heimat");
        for n in 0..12 {
            let wd = new_world(0, &format!("heimat-{n}"), Options::default()).expect("Welt");
            let r = regions(&wd, all);
            assert_eq!(r.at(wd.hub_x), Some((home, home, 0.0)), "{name} {n}: Siedlung");
            assert!(
                r.share(1 << home, wd.hub_x - 88.0) > 0.99,
                "{name} {n}: Anritt {:?}",
                r.stretches
            );
            assert!(
                r.stretches
                    .windows(2)
                    .all(|p| p[0].1 != p[1].1 && p[1].0 - p[0].0 > BLEND),
                "{:?}",
                r.stretches
            );
        }
    }
}

/// Auf jeder Inselgröße und mit jedem Seed reicht die Heimat über die ganze Siedlung; die Nachbarn geben nach und bleiben alle da.
#[test]
fn heimat_deckt_die_siedlung_auf_jeder_insel() {
    for name in ["britannien", "sengoku"] {
        let all = &table(name).expect(name).regions;
        let home = all.iter().position(|r| r.home).expect("Heimat");
        for chunks in [16.0, 24.0, 40.0, 64.0, 100.0, 160.0] {
            let mut bad = Vec::new();
            for n in 0..2000 {
                let mut wd = plain_world(&format!("burg-{n}"));
                wd.width_units = chunks * 50.0;
                wd.hub_x = wd.width_units / 2.0;
                let s = regions(&wd, all).stretches;
                let i = s.partition_point(|s| s.0 <= wd.hub_x);
                let from = if i > 0 { s[i - 1].0 } else { 0.0 };
                let whole = s[i].1 == home && from <= wd.hub_x - YARD && s[i].0 >= wd.hub_x + YARD;
                let apart = s.windows(2).all(|p| p[0].1 != p[1].1 && p[1].0 - p[0].0 > BLEND);
                let ends = s[0].0 > BLEND && (s[s.len() - 1].0 - wd.width_units).abs() < 1e-6;
                let kinds: BTreeSet<usize> = s.iter().map(|s| s.1).collect();
                if !(whole && apart && ends && kinds.len() >= 3) {
                    bad.push(n);
                }
            }
            assert!(
                bad.is_empty(),
                "{name}, {chunks} Chunks: {} von 2000 falsch, {:?}",
                bad.len(),
                bad.first()
            );
        }
    }
}

/// Kein Sprung: Über die ganze Welt ändern sich Anteile und Stimmung zwischen zwei nahen Stellen kaum.
#[test]
fn uebergang_springt_nicht() {
    let t = table("cave").expect("Höhle");
    let r = regions(&plain_world("weich"), &t.regions);
    let at = |u: f64| {
        let m = r.mood(&t.regions, u).expect("Stimmung");
        let shares: Vec<f32> = (0..t.regions.len()).map(|k| r.share(1 << k, u)).collect();
        (shares, [m.far, m.sky, m.near, m.light, [m.fog, m.source, 0.0]])
    };
    let mut last = at(0.0);
    for i in 1..5200 {
        let now = at(f64::from(i) * 0.1);
        assert!(
            (now.0.iter().sum::<f32>() - 1.0).abs() < 1e-4,
            "Anteile ergeben ein Ganzes"
        );
        let jump = now.0.iter().zip(&last.0).map(|(a, b)| (a - b).abs());
        let hue = now
            .1
            .iter()
            .flatten()
            .zip(last.1.iter().flatten())
            .map(|(a, b)| (a - b).abs());
        assert!(jump.chain(hue).all(|d| d < 0.03), "Sprung bei {}", f64::from(i) * 0.1);
        last = now;
    }
}

/// Ein fester Baum gehört im Übergang zu genau einer Gegend.
#[test]
fn im_uebergang_steht_genau_eine_art() {
    let r = regions(&plain_world("arten"), &blank(3));
    for i in 0..520 {
        for roll in [0.0, 0.3, 0.7, 0.99] {
            let n = (0..3).filter(|k| r.stands(1 << k, f64::from(i), roll)).count();
            assert_eq!(n, 1, "bei {i} mit Wurf {roll}");
        }
    }
}

/// Zu zweit: Zwei Kameras in derselben Welt sehen je ihre eigene Gegend.
#[test]
fn jede_haelfte_zeigt_ihre_gegend() {
    let mut wd = world("day", None);
    wd.width_units = 520.0;
    let r = regions(&wd, &table("cave").expect("Höhle").regions);
    let mids: Vec<f64> = (0..r.stretches.len())
        .map(|i| (r.stretches[i].0 + if i > 0 { r.stretches[i - 1].0 } else { 0.0 }) / 2.0)
        .collect();
    let (a, b) = (draw("cave", &wd, mids[0]).0, draw("cave", &wd, mids[1]).0);
    assert_ne!(a.tones, b.tones);
}

/// Wo die bisherige Landschaft liegt, ist jeder Zeichenbefehl derselbe wie ohne Gegenden.
#[test]
fn erste_gegend_zeichnet_genau_wie_bisher() {
    for name in LEVELS {
        for x in [30.0, 65.0, 100.0] {
            let wd = world("day", None);
            let (was, old) = with_table(name, Ok(plain(name)), || draw(name, &wd, x));
            let (is, new) = with_table(name, Ok(first_only(name)), || draw(name, &wd, x));
            assert_eq!(was.tones, is.tones, "{name}: Farben");
            assert_eq!(was.source, is.source, "{name}: Licht");
            let lay = |b: &k3c_platform::Frame| -> Vec<_> { b.paint_calls().iter().map(|p| p.rows).collect() };
            let (a, b) = (lay(&old), lay(&new));
            let first = a.iter().zip(&b).position(|(a, b)| a != b);
            assert!(
                first.is_none() && a.len() == b.len(),
                "{name} bei {x}: {first:?}, {} und {} | {:?} | {:?}",
                a.len(),
                b.len(),
                first.map(|i| a[i]),
                first.map(|i| b[i])
            );
        }
    }
}
