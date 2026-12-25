//! NW8.4: Das Vordere des Boss-Gebiets zeichnet nach den Figuren und vor den Anzeigen.

use super::*;
use crate::view::layer::Layer;

#[test]
fn vorderes_der_boss_gebiete_zeichnet_nach_den_figuren() {
    let parts = packages(&Libs::default(), None);
    let layers = |name: &str| -> Vec<Layer> {
        let part = parts.iter().find(|p| p.name == name).expect("Paket");
        part.drawers.iter().map(|d| d.layer()).collect()
    };
    let front = layers("props").into_iter().max().expect("Drawer");
    assert!(layers("actors").iter().all(|a| *a < front), "über den Figuren");
    // Gleiche Ebene: Die Anmeldung zählt, die Anzeigen kommen danach
    let at = |name: &str| parts.iter().position(|p| p.name == name);
    assert!(
        layers("hud").iter().all(|h| *h >= front) && at("props") < at("hud"),
        "unter den Anzeigen"
    );
}
