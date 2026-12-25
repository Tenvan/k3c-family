//! RU55.1/RU55.2: Look-Profile `k2c` und `go` im Layout der Zellen (Gehlinie).

use k3c_data::look::with_profile;

use super::layout::cell_rect;
use crate::view::cell::{Cell, Rectangle, rect};
use crate::world::register_look;

/// Höhe der Welt über der Gehlinie und des Flusses darunter (px) einer Zelle im Profil `name`.
fn lines(name: &str, r: Rectangle) -> (i64, i64) {
    register_look();
    with_profile(name, || {
        let c = Cell {
            rect: r,
            ..Cell::default()
        };
        (c.world_rect().dy(), c.river_rect().dy())
    })
}

/// RU55.1 AC-01: Profil `k2c`: Gehlinie bei 58 % der Zelle (± 1 px), Profil `go` bei zwei Dritteln, in einer und zwei
/// Ansichten; darunter liegt bis zum Rand der Fluss. Den Maßstab prüft `look_scale_tests.rs`.
#[test]
#[allow(clippy::cast_precision_loss)]
fn look_k2c_gehlinie_58() {
    let file = k3c_data::look::profile("k2c").expect("Profil");
    assert_eq!(crate::view::cell::DEFAULT_SHARE, file.world_share, "Wert ohne Quelle");
    for (n, h) in [(1_usize, 1080_i64), (2, 1080), (1, 720), (2, 720)] {
        let win = rect(0, 0, 1920, h);
        for i in 0..n {
            let r = cell_rect(win, n, i);
            for (name, share) in [("k2c", 0.58), ("go", 2.0 / 3.0)] {
                let (world, river) = lines(name, r);
                let want = share * r.dy() as f64;
                assert!((world as f64 - want).abs() <= 1.0, "{name}, Gehlinie {n}x{h}: {world}");
                assert_eq!(world + river, r.dy(), "{name}: Fluss bis zum Rand");
            }
        }
    }
}
