//! Zauberturm (B-1418, Britannien): zeigt in der Dämmerung die Seite der stärksten Welle der kommenden Nacht. Damit die Angabe
//! stimmt, würfelt eine Stufe mit Zauberturm ihre Wellen aus einem eigenen Strom (`wave_rng`): Die Welle steht dann schon am
//! Abend fest. Ohne ihn bleibt der Strom der Stufe unberührt. Nicht der Zaubertum (`spell_tower.rs`).

use k3c_rng::Rng;
use serde_json::json;

use super::special::{WIZARD_TOWER, side_of, standing};
use crate::enemies::waves::fill_queue;
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::island_ref::IslandRef;
use crate::state::{World, WorldValues};

/// Der eigene Strom für die Welle `w.wave`; `None` ohne Zauberturm.
pub fn wave_rng(w: &World, v: &WorldValues) -> Option<Rng> {
    (v.native_rules && standing(w, v, WIZARD_TOWER).is_some())
        .then(|| Rng::new(&format!("{}|wizardTower|{}", w.seed, w.wave)))
}

pub(super) fn step(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>) {
    let tower = standing(w, v, WIZARD_TOWER).filter(|_| w.cycle.phase == "dusk" && !w.peace);
    let Some((x, _)) = tower else {
        w.special.omen = None;
        w.special.omen_for = Default::default();
        return;
    };
    let factors = isl.map_or((1.0, 1.0, 1.0), IslandRef::wave_factors);
    let now = (w.cycle.day, w.portals.len(), factors);
    if w.special.omen_for == now {
        return; // einmal je Abend, und wenn ein Portal fällt oder ein Monarch kommt oder geht
    }
    w.special.omen_for = now;
    let omen = foresee(w, v, factors);
    if omen != w.special.omen {
        w.special.omen = omen;
        let side = omen.map(|s| s as i64);
        emit(w, "omen", event(json!({"x": unit_x(x), "side": side})));
    }
}

/// Würfelt die Welle der kommenden Nacht auf einer Kopie der Stufe und wiegt die Seiten nach Lebenspunkten.
fn foresee(w: &World, v: &WorldValues, factors: (f64, f64, f64)) -> Option<f64> {
    let mut trial = w.clone();
    trial.cycle.phase = "night".into();
    trial.wave += 1;
    trial.spawn_queue.clear();
    fill_queue(&mut trial, factors);
    let mut sum = [0.0; 2];
    for s in &trial.spawn_queue {
        let hp = v.enemies.get(&s.kind).map_or(0.0, |d| d.hp);
        sum[usize::from(side_of(w, s.x) > 0.0)] += hp * s.hp_factor;
    }
    let side = if sum[0] > sum[1] { -1.0 } else { 1.0 };
    (sum[0] + sum[1] > 0.0).then_some(side)
}
