//! B-1563: Was nicht mehr ins Lager passt, verschwindet nicht: Es liegt als Haufen an der Burg (`World::spill`, je
//! Rohstoff) und wandert in den Vorrat, sobald wieder Platz ist.

use crate::island::storage::add_stock_capped;
use crate::state::island_ref::IslandRef;
use crate::state::{World, WorldValues};

/// Die Rohstoffe in der Reihenfolge von `World::spill`.
pub const SPILL_ORDER: [&str; 5] = ["wood", "stone", "copper", "iron", "crystal"];

/// Ob nirgends etwas liegt (der Spielstand lässt das Feld dann weg).
pub fn no_spill(spill: &[i64; 5]) -> bool {
    spill.iter().all(|n| *n <= 0)
}

/// Der Burgfall halbiert den Haufen wie den Vorrat; sonst füllte er die Strafe gleich wieder auf.
pub fn halve_spill(spill: &mut [i64; 5]) {
    spill.iter_mut().for_each(|n| *n /= 2);
}

/// Legt `amount` in den Vorrat, den Rest auf den Haufen; liefert das Eingelagerte und ob `resource` ein Baumaterial ist.
pub fn add_or_spill(
    w: &mut World,
    v: &WorldValues,
    isl: Option<&IslandRef>,
    resource: &str,
    amount: i64,
) -> (i64, bool) {
    let (taken, ok) = add_stock_capped(w, v, isl, resource, amount);
    if let Some(i) = SPILL_ORDER.iter().position(|r| ok && *r == resource) {
        w.spill[i] += (amount - taken).max(0);
    }
    (taken, ok)
}

/// Ein Takt: Liegendes rückt nach, soweit Platz ist.
pub fn refill_from_spill(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>) {
    for (i, resource) in SPILL_ORDER.iter().enumerate() {
        if w.spill[i] > 0 {
            w.spill[i] -= add_stock_capped(w, v, isl, resource, w.spill[i]).0;
        }
    }
}
