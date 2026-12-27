//! B-1513: Mauer-Ruine zum halben Preis.

use super::finish_build;
use crate::enemies::testutil::quiet_world;
use crate::hub::site_cost;
use crate::state::common::destroy_site;
use crate::world::vals;

fn wall(w: &crate::state::World) -> usize {
    w.sites.iter().position(|s| s.kind == "wall").expect("Mauerplatz")
}

#[test]
fn eingerissene_mauer_kommt_zum_halben_preis_mit_alter_stufe_wieder() {
    let mut w = quiet_world();
    let si = wall(&w);
    let id = w.sites[si].id;
    let full = site_cost(&w, None, &w.sites[si]);
    w.sites[si].state = "built".into();
    w.sites[si].level = 2;
    destroy_site(&mut w, id);
    assert_eq!(w.sites[si].fallen, 2);
    let v = vals(&w);
    let level2 = &v.buildings["wall"].levels[1];
    let half = site_cost(&w, None, &w.sites[si]);
    assert_eq!(half.gold, (level2.cost.gold + 1) / 2);
    destroy_site(&mut w, id);
    assert_eq!(w.sites[si].fallen, 2, "eine Ruine bleibt Ruine");
    assert!(finish_build(&mut w, id, 1.0));
    let s = &w.sites[si];
    assert_eq!((s.level, s.hp, s.fallen), (2, level2.hp, 0));
    assert!(full.gold > 0);
}

#[test]
fn jedes_gut_wird_halbiert() {
    let w = quiet_world();
    let v = vals(&w);
    let b = &v.buildings["wall"];
    for level in 1..=b.levels.len() as i64 {
        let full = if level == 1 {
            &b.cost
        } else {
            &b.levels[level as usize - 1].cost
        };
        let c = super::half_price(b, level);
        let pairs = [(c.gold, full.gold), (c.wood, full.wood), (c.stone, full.stone)];
        let rare = [(c.copper, full.copper), (c.iron, full.iron), (c.crystal, full.crystal)];
        for (half, all) in pairs.into_iter().chain(rare) {
            assert_eq!(half, (all + 1) / 2, "Stufe {level}");
        }
    }
}

#[test]
fn die_ruine_steht_im_spielstand() {
    let mut w = quiet_world();
    let si = wall(&w);
    w.sites[si].fallen = 3;
    let saved = crate::state::save::site_save(&w, &w.sites[si]);
    w.sites[si].fallen = 0;
    crate::state::save_apply::apply_site(&mut w, &saved);
    assert_eq!(w.sites[si].fallen, 3);
}
