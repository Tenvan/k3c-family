//! Flaschenpost-Markierung aus dem Frame (GS4.7): Ziel und sein Ort je Stufe, für Radar, Pfeil (hud) und Leuchten (props).

use k3c_sim::bottle::BottleTarget;

use super::frame::Frame;

/// Das markierte Ziel (`None` = keine Markierung). Die Sim spiegelt es in jede Stufe (B-971), darum genügt irgendeine
/// Stufe im Frame, auch wenn alle Spieler tiefer stehen.
pub fn target_of(f: &Frame) -> Option<BottleTarget> {
    f.stages
        .iter()
        .filter_map(|s| s.world.as_deref())
        .find_map(|w| w.bottle.target)
}

/// Der Ort des Ziels, wenn es in der Stufe `stage` liegt.
pub fn goal_in(f: &Frame, stage: i64) -> Option<f64> {
    target_of(f).filter(|t| t.stage as i64 == stage).map(|t| t.x)
}
