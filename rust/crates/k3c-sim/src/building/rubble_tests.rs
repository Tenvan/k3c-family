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
