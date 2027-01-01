//! Tabellen ohne neue Gegenden (B-1393): Maßstab dafür, dass die bisherige Landschaft bleibt, wie sie war.

use std::rc::Rc;

use k3c_data::painted::{Painted as Table, Row};
use k3c_data::painted_tables::table;

/// Bit einer Gegend, die es in keiner Tabelle gibt.
const NOWHERE: u32 = 1 << 31;

fn each_list(t: &mut Table, mut f: impl FnMut(&mut Vec<Row>)) {
    let r = &mut t.rows;
    for list in [
        &mut r.far,
        &mut r.mid,
        &mut r.near,
        &mut r.path,
        &mut r.over,
        &mut r.under,
        &mut r.ground,
        &mut r.front,
        &mut r.lamps,
    ] {
        f(list);
    }
}

/// Zeile aus den Blättern der Gegenden.
fn added(r: &Row) -> bool {
    [&r.piece, &r.family].iter().any(|n| n.starts_with("gegend-"))
}

/// Die Tabelle ohne Gegenden, ihre Stücke und Wahrzeichen: der Stand davor.
pub(super) fn plain(level: &str) -> Rc<Table> {
    let mut t = (*table(level).expect(level)).clone();
    each_list(&mut t, |rows| {
        // Kopien bisheriger Zeilen für neue Gegenden sind auch neu
        rows.retain(|r| !added(r) && (r.mask == 0 || r.mask & 1 == 1));
        rows.iter_mut().for_each(|r| r.mask = 0);
    });
    t.places.values_mut().flatten().for_each(|r| r.mask = 0);
    t.regions.clear();
    t.landmarks.clear();
    Rc::new(t)
}

/// Die echte Tabelle, in der überall die erste Gegend liegt; ohne Wahrzeichen und ohne die Äste, die dort dazukamen.
pub(super) fn first_only(level: &str) -> Rc<Table> {
    let mut t = (*table(level).expect(level)).clone();
    each_list(&mut t, |rows| {
        rows.retain(|r| !(added(r) && r.mask & 1 == 1));
        let away = |r: &&mut Row| r.mask != 0 && r.mask & 1 == 0;
        rows.iter_mut().filter(away).for_each(|r| r.mask = NOWHERE);
    });
    t.regions.truncate(1);
    t.landmarks.clear();
    Rc::new(t)
}
