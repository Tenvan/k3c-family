//! B-1388 (🧑 2026-12-24): Der Beutel fasst 100 statt 30 Münzen. „x/100“ macht die Spielerkarte breiter als in der
//! eingefrorenen Referenz, darum zeichnet der Vergleich den Stand mit dem alten Beutel.

use std::sync::Arc;

use k3c_sim::state::World;
use k3c_sim::world::values_room::default_values;

/// Setzt den Beutel der Welt auf die 30 Münzen der Referenz; alle anderen Werte bleiben die heutigen.
pub fn set(w: &mut World) {
    let mut vals = (*default_values()).clone();
    vals.economy.purse.max_gold = 30;
    w.vals = Some(Arc::new(vals));
}
