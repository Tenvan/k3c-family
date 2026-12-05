//! Zeichenliste der Rückmeldung des Spieltests (B-1242, AC-02): „Markiert“ in der Zelle oder im Fenster.

use k3c_platform::NullCanvas;

use super::draw_flashes;
use crate::view::cell::{Cell, rect};

fn cell(player: i64) -> Cell {
    Cell {
        player,
        rect: rect(0, 0, 1920, 540),
        ..Cell::default()
    }
}

fn texts(cells: &[Cell], marked: i64, window: bool) -> u64 {
    let mut c = NullCanvas::default();
    draw_flashes(&mut c, cells, |p| p == marked, window);
    c.texts
}

#[test]
fn ohne_zelle_wird_im_fenster_gezeichnet() {
    assert_eq!(texts(&[], -1, true), 1, "Menü ohne Spielzelle");
    assert_eq!(texts(&[], -1, false), 0);
}

#[test]
fn im_spiel_nur_in_der_zelle_des_spielers() {
    assert_eq!(texts(&[cell(0), cell(1)], 1, false), 1);
    assert_eq!(texts(&[cell(0), cell(1)], 1, true), 2, "Pause: zweiter ohne Sitz");
}
