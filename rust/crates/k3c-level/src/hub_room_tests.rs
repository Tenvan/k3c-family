use super::*;
use crate::level_gen::generate;
use crate::testutil::{biome, rules, rules_arc};

const fn ground(tower: f64, wall: f64) -> Ground {
    Ground { tower, wall }
}
/// Oben mit allen Häusern (rechts das Bauwerk des Einsiedlers), unten mit wenigen.
const TOP: [Ground; 2] = [ground(54.6, 59.05), ground(63.8, 68.25)];
const DEEP: [Ground; 2] = [ground(39.1, 44.0); 2];
const BIOMES: [(&str, [Ground; 2]); 5] = [
    ("forest", TOP),
    ("cave", DEEP),
    ("mine", DEEP),
    ("ironhold", DEEP),
    ("crystal", DEEP),
];

fn layouts() -> impl Iterator<Item = (Layout, Layout, [Ground; 2])> {
    BIOMES.into_iter().flat_map(|(id, ground)| {
        (0..40).map(move |n| {
            let old = generate(&biome(id), &format!("platz-{n}"), rules_arc()).expect("Level");
            let mut new = old.clone();
            make_room(&mut new, ground, rules());
            (old, new, ground)
        })
    })
}

/// Kein Platz steht innen vor der Mauer der ersten Zone außer ihrem Turm; alle halten den Zahlabstand.
#[test]
fn plaetze_stehen_hinter_der_ersten_mauer() {
    let r = rules();
    for (_, l, ground) in layouts() {
        for (side, g) in [-1_i64, 1].into_iter().zip(ground) {
            let own = l.sites.iter().filter(|s| s.side == side);
            let mut at: Vec<f64> = own.map(|s| (s.x - l.hub_center_units) * side as f64).collect();
            at.sort_by(f64::total_cmp);
            let near = |a: f64, b: f64| (a - b).abs() < 1e-9;
            assert!(
                near(at[0], g.tower) && near(at[1], g.wall),
                "{} {}: {at:?}",
                l.biome_id,
                l.seed
            );
            assert!(at.windows(2).all(|p| p[1] - p[0] >= r.pay_gap_units), "{at:?}");
        }
    }
}

/// Nur nahe Plätze rücken; das übrige Level und die Zahl der Plätze bleiben.
#[test]
fn alles_andere_bleibt_gleich() {
    for (old, new, _) in layouts() {
        assert_eq!(old.sites.len(), new.sites.len());
        for (a, b) in old.sites.iter().zip(&new.sites) {
            assert_eq!((&a.kind, a.zone, a.side), (&b.kind, b.zone, b.side));
            let moved = new
                .moved
                .iter()
                .any(|m| (m.from, m.to) == (a.x, b.x) && m.kind == a.kind);
            assert_eq!(moved, a.x != b.x);
        }
        let plain = Layout {
            sites: old.sites.clone(),
            moved: Vec::new(),
            ..new.clone()
        };
        assert_eq!(plain, old);
    }
}

/// Ein neuer Ort ist nie der alte eines anderen Platzes: Gespeicherte Plätze bleiben eindeutig.
#[test]
fn alte_und_neue_orte_verwechselt_niemand() {
    for (old, new, _) in layouts() {
        for m in &new.moved {
            assert!(old.sites.iter().all(|s| (s.x - m.to).abs() > 0.02), "{m:?}");
        }
    }
}

/// Reicht der Hub, bleibt alles stehen.
#[test]
fn alter_baugrund_aendert_den_festen_platz_nicht() {
    let r = rules();
    let p = r.site_placement;
    let g = Ground {
        tower: p.zone1_tower_units,
        wall: p.zone1_wall_units,
    };
    let mut l = generate(&biome("cave"), "gleich", rules_arc()).expect("Level");
    let old = l.clone();
    make_room(&mut l, [g; 2], r);
    let fixed = |l: &Layout| -> Vec<f64> { l.sites.iter().filter(|s| fixed(l, s, r)).map(|s| s.x).collect() };
    assert_eq!((fixed(&l).len(), fixed(&l)), (4, fixed(&old)));
}
