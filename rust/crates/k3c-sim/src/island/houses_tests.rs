//! B-1437 AC-01, AC-06, AC-07 und B-1448 AC-01: Orte der Häuser über alle Welten, Tiefen, Hub-Stufen und viele Seeds.

use std::collections::BTreeMap;

use super::super::house_testutil::*;
use super::*;
use crate::dev::dev_build_all;
use crate::island::house_move::settle;

const SEEDS: usize = 50;

/// Was gerade im Bild steht: Häuser, gebaute Mauern und Türme, Treppen, Burg und Stände des Händlers.
fn pictures(w: &World) -> Vec<(String, f64, f64)> {
    let drawn = |s: &&Site| s.state == "built" || !is_defence(s);
    let of = |s: &Site| (s.kind.clone(), s.x, half_width(w, &s.kind));
    let mut v: Vec<_> = w.sites.iter().filter(drawn).map(of).collect();
    let castle = painted().castle(&w.world_id, w.hub_level) / 2.0;
    v.push(("castle".into(), w.hub_x, castle));
    let m = &hub_of(w).merchant;
    if w.biome.depth == m.only_depth {
        for x in [m.buy_offset_units, m.sell_offset_units] {
            v.push(("merchant".into(), w.hub_x + x, half_width(w, "merchant")));
        }
    }
    v
}

/// Kein Haus überdeckt etwas anderes im Bild, keines steht vor der äußersten gebauten Mauer, keines gibt es je Seite doppelt.
fn check(w: &World, label: &str) {
    let all = pictures(w);
    let mut seen = Vec::new();
    for (i, a) in all.iter().enumerate().filter(|(_, a)| is_house(&a.0)) {
        for (_, b) in all.iter().enumerate().filter(|(j, _)| *j != i) {
            let free = (a.1 - b.1).abs() - a.2 - b.2;
            assert!(free > 0.0, "{label}: {} {free:.2} an {}", a.0, b.0);
        }
        let side = sign(a.1 - w.hub_x);
        let own = all.iter().filter(|b| b.0 == "wall" && sign(b.1 - w.hub_x) == side);
        let far = own.map(|b| out(w, side, b.1)).max_by(f64::total_cmp);
        assert!(
            far.is_none_or(|d| out(w, side, a.1) < d),
            "{label}: {} vor der Mauer",
            a.0
        );
        assert!(!seen.contains(&(&a.0, side > 0.0)), "{label}: {} doppelt", a.0);
        seen.push((&a.0, side > 0.0));
    }
}

/// Baut je Seite die innersten `n` Plätze der Art.
fn build_inner(w: &mut World, kind: &str, n: usize) {
    for ids in both_sides(w, kind) {
        ids.into_iter().take(n).for_each(|id| build(w, id));
    }
}

/// Alle Lagen einer Welt; schreibt, wie oft ein Haus welcher Art keinen Platz hat.
fn sweep(id: &str) {
    let (data, world) = game_world(id);
    let mut lost: BTreeMap<String, usize> = BTreeMap::new();
    let mut stages = 0;
    for seed in 0..SEEDS {
        for start in &game_island(&data, &world, &format!("haus-{seed}")).stages {
            stages += 1;
            for level in 1..=5 {
                for (name, walls, towers) in [
                    ("ohne Mauer", 0, 0),
                    ("innerste Mauer", 1, 0),
                    ("innerste Mauer und Turm", 1, 1),
                    ("zwei Mauern", 2, 0),
                    ("alles", 99, 99),
                ] {
                    let mut w = start.clone();
                    w.hub_level = level;
                    build_inner(&mut w, "wall", walls);
                    build_inner(&mut w, "tower", towers);
                    settle(&mut w);
                    check(&w, &format!("{id} {seed} Tiefe {} Stufe {level} {name}", w.biome.depth));
                    for kind in missing_houses(&w) {
                        *lost.entry(format!("Stufe {level} {name}: {kind}")).or_default() += 1;
                    }
                }
            }
        }
    }
    eprintln!("{id}: {stages} Ebenen");
    for (what, n) in &lost {
        eprintln!("{id} {what} {n}");
    }
}

/// B-1437 AC-01.
#[test]
fn kein_haus_ueberdeckt_ein_anderes_standard() {
    sweep("standard");
}

#[test]
fn kein_haus_ueberdeckt_ein_anderes_britannien() {
    sweep("britannien");
}

#[test]
fn kein_haus_ueberdeckt_ein_anderes_sengoku() {
    sweep("sengoku");
}

#[test]
fn kein_haus_ueberdeckt_ein_anderes_nil() {
    sweep("nil");
}

/// B-1437 AC-07: Nach „volle Ausbaustufe“ steht auf den Stufen 1 bis 5 jedes freigeschaltete Haus, in jeder Welt.
fn full(id: &str) {
    let (data, world) = game_world(id);
    for seed in 0..SEEDS {
        let fresh = game_island(&data, &world, &format!("voll-{seed}"));
        for level in 1..=5 {
            let mut isl = fresh.clone();
            assert!(dev_build_all(&mut isl, level));
            for w in &isl.stages {
                let label = format!("{id} {seed} Tiefe {} Stufe {level}", w.biome.depth);
                assert_eq!(missing_houses(w), Vec::<String>::new(), "{label}");
                check(w, &label);
                for side in SIDES {
                    let stands = |s: &Site| s.kind == "wall" && s.state == "built" && sign(s.x - w.hub_x) == side;
                    assert!(w.sites.iter().any(stands), "{label}: eine Mauer je Seite");
                }
            }
        }
    }
}

#[test]
fn volle_ausbaustufe_laesst_jedem_haus_platz_standard() {
    full("standard");
}

#[test]
fn volle_ausbaustufe_laesst_jedem_haus_platz_britannien() {
    full("britannien");
}

#[test]
fn volle_ausbaustufe_laesst_jedem_haus_platz_sengoku() {
    full("sengoku");
}

#[test]
fn volle_ausbaustufe_laesst_jedem_haus_platz_nil() {
    full("nil");
}

const DENSE: [f64; 6] = [12.0, 18.0, 24.0, 30.0, 36.0, 42.0];

/// B-1437 AC-07: Standen vorher zu viele Mauern, baut der Cheat trotzdem, und die fehlenden Häuser sind bekannt.
#[test]
fn volle_ausbaustufe_mit_zu_vielen_mauern_nennt_die_fehlenden() {
    let mut isl = island();
    for w in &mut isl.stages {
        // jede Lücke der rechten Seite ist kleiner als ein Haus
        let end = out(w, 1.0, w.width_units);
        let mut d = 12.0;
        while d < end {
            wall_at(w, 1.0, d);
            d += 6.0;
        }
    }
    assert!(dev_build_all(&mut isl, 2));
    for w in &isl.stages {
        assert_eq!(missing_houses(w), ["barracks", "storage"]);
    }
}

/// B-1437 AC-06: Zu dichte Mauern verhindern ein Haus; eine weitere Mauer außen gibt ihm wieder Platz, mit seinem Regal.
#[test]
fn enge_mauern_verhindern_ein_haus_eine_neue_aussen_hilft() {
    let mut isl = island();
    for stage in [0, 1] {
        let w = &mut isl.stages[stage];
        w.hub_level = 2;
        settle(w);
        let id = house(w, "barracks", 1.0).expect("Kaserne").id;
        w.site_mut(id).expect("Kaserne").hammers = 2;
        let outer = *plots(w, "wall", 1.0).last().expect("Mauern");
        for d in DENSE {
            wall_at(w, 1.0, d);
        }
        settle(w);
        assert!(house(w, "barracks", 1.0).is_none(), "kein Platz: kein Haus");
        assert!(missing_houses(w).contains(&"barracks".to_string()));
        build(w, outer);
        settle(w);
        let s = house(w, "barracks", 1.0).expect("wieder da");
        assert_eq!((s.id, s.hammers), (id, 2), "mit seinem Regal");
    }
}

/// B-1437: Ein Laden hält Abstand zu freien Mauer- und Turm-Plätzen, wenn die Lücke es hergibt; die Zahlziele zweier Häuser
/// berühren sich nie.
#[test]
fn zahlziele_der_haeuser_beruehren_sich_nicht() {
    for id in WORLDS {
        let (data, world) = game_world(id);
        for seed in 0..5 {
            for w in &mut game_island(&data, &world, &format!("ziel-{seed}")).stages {
                w.hub_level = 5;
                build_inner(w, "wall", 2);
                settle(w);
                let need = 2.0 * vals(w).economy.pay_range_units - EPS;
                let xs = standing(w);
                for pair in xs.windows(2) {
                    assert!(pair[1].1 - pair[0].1 >= need, "{id} {seed}: {pair:?}");
                }
            }
        }
    }
}
