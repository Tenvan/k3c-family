//! Tests zu `mod.rs` (world.go): Rollen und Ebenen, und ohne Welt bleibt jeder Drawer stumm.

use k3c_platform::NullCanvas;

use super::*;
use crate::world::testutil::layer_cell;

/// New meldet genau eine Kamera-Regel (game nimmt höchstens eine an), keine Papierblätter und sechs Ebenen: Fackeln über den
/// Gebäuden, der Vordergrund mit dem Wasser nach allen Figuren.
#[test]
fn new_roles() {
    let p = new(None);
    assert!(
        p.camera_rule.is_some() && p.asset_source.is_none(),
        "Regel fehlt oder Papier verlangt"
    );
    for d in &p.drawers {
        assert!(d.layer().per_cell(), "Ebene {} nicht je Zelle", d.layer());
    }
    let layers: Vec<Layer> = p.drawers.iter().map(|d| d.layer()).collect();
    assert_eq!(
        layers,
        [
            Layer::FAR,
            Layer::MID,
            Layer::NEAR,
            Layer::GROUND,
            Layer::ACTORS,
            Layer::HUD
        ]
    );
}

/// Ohne Stufe mit Welt zeichnet kein Drawer etwas.
#[test]
fn draw_without_world() {
    let p = new(None);
    let c = layer_cell(50.0);
    for d in &p.drawers {
        let mut cv = NullCanvas::default();
        d.draw(&mut cv, &Frame::default(), &c);
        assert_eq!((cv.rects, cv.sprites, cv.textures), (0, 0, 0), "Ebene {}", d.layer());
    }
}
