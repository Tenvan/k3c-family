//! B-1431: Das Dojo zeigt sein Haus, seine Baustelle, seinen Schaden und jedes Katana im Regal.

use super::super::buildings::{scaffold_look, site_look};
use super::*;

#[test]
fn regal_zeigt_jedes_katana() {
    let anims = [0, 1, 2, 3, 9].map(|n| rack_look(n).map(|l| l.anim));
    assert_eq!(anims, [None, Some("n1"), Some("n2"), Some("n3"), Some("n3")]);
}

#[test]
fn haus_und_baustelle_gehoeren_dem_dojo() {
    assert_eq!(
        site_look(DOJO, "built", 1),
        Look::new("gebaeude-paper/ninja-dojo", "stand")
    );
    assert!(!site_look(DOJO, "unpaid", 1).ok());
    assert_eq!(scaffold_look(DOJO).asset, "gebaeude-paper/geruest-dojo");
}
