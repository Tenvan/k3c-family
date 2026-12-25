//! Der Boss, dessen Balken die Anzeige oben im Bild zeigt. `hud` zeichnet ihn dort, `actors` lässt dafür den Balken über seinem
//! Kopf weg; beide fragen hier, damit nie ein Boss ohne oder mit zwei Balken dasteht.

use k3c_sim::state::Enemy;

/// So nah am Monarchen einer Bildhälfte geht ein Boss dort allen anderen vor (Units): Er ist im Bild oder gleich daneben.
const NEAR: f64 = 40.0;

/// Zuerst die Bosse nah am Monarchen (Welt-x `at`, 🧑 2026-12-24), dann die übrigen; darunter jeweils der Endboss der Insel,
/// sonst der erste Miniboss, zuletzt der freiwillige Endboss der Stufe (B-1419): Er bleibt an seinem Bau, der Miniboss greift
/// die Burg an. Unter nahen Bossen zählt der Abstand nicht, sonst tauschten sie im Gefecht den Balken. `is_end` erkennt
/// Endbosse an ihrer Kennung.
pub fn lead_boss(enemies: &[Enemy], at: f64, is_end: impl Fn(&str) -> bool) -> Option<&Enemy> {
    let rank = |e: &Enemy| if e.side { 2 } else { u8::from(!is_end(&e.kind)) };
    enemies
        .iter()
        .filter(|e| e.boss)
        .min_by_key(|e| ((e.x - at).abs() > NEAR, rank(e)))
}
