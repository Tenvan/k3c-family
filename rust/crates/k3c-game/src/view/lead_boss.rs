//! Der Boss, dessen Balken die Anzeige oben im Bild zeigt. `hud` zeichnet ihn dort, `actors` lässt dafür den Balken über seinem
//! Kopf weg; beide fragen hier, damit nie ein Boss ohne oder mit zwei Balken dasteht.

use k3c_sim::state::Enemy;

/// Der erste Endboss, sonst der erste Boss; `is_end` erkennt Endbosse an ihrer Kennung.
pub fn lead_boss(enemies: &[Enemy], is_end: impl Fn(&str) -> bool) -> Option<&Enemy> {
    let mut bosses = enemies.iter().filter(|e| e.boss);
    let first = bosses.clone().next();
    bosses.find(|e| is_end(&e.kind)).or(first)
}
