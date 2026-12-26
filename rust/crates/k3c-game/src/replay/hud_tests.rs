//! Der HUD auf Welten der Aufzeichnung `testdata/rust/trace/nacht-300.jsonl.gz` (Absturzfreiheit mit echten Welten).

use k3c_platform::NullCanvas;

use super::trace::load;
use crate::hud::new;
use crate::hud::testutil::{StubView, draw_both, library, set_world, two_players};
use crate::view::settings::default_settings;

/// `listen` und Draw laufen auf Welten der Aufzeichnung ohne Panik
/// durch, auch mit Schrift.
#[test]
fn listen_und_draw_auf_welten_der_aufzeichnung() {
    let t = load(k3c_det::golden::testdata().join("rust/trace/nacht-300.jsonl.gz")).expect("Aufzeichnung");
    let (_, mut f) = two_players(0);
    f.settings = default_settings();
    let mut d = new(library(), Box::new(StubView));
    let mut c = NullCanvas::default();
    for i in [0, 1, 60, 120, 180, 240, t.rows.len() - 1] {
        set_world(&mut f, &t.rows[i].zustand);
        f.clock = i as f64 / 30.0;
        draw_both(&mut d, &f, &mut c);
    }
    assert!(c.sprites > 0);
}
