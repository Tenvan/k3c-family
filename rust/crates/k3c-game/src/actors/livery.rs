//! Farbe der Spieler: Jedes Reiterblatt ist im Blau des ersten Spielers gemalt, die Farbe der anderen kommt beim Zeichnen auf
//! Umhang, Rock und Schild (B-1373). Ein weiterer Spieler braucht nur eine Zeile in [`COLORS`].

use k3c_platform::{Cloth, Rgb};

/// Farbe des Umhangs im Licht nach Platz des Spielers; `None` = wie gemalt.
const COLORS: [Option<Rgb>; 2] = [
    None,
    Some([0.651, 0.157, 0.235]), // Weinrot #a6283c
];

/// Der Stoff des Spielers auf Platz `index`; mehr Spieler als Farben fangen von vorn an.
pub(super) fn livery(index: i64) -> Cloth {
    let n = usize::try_from(index).unwrap_or(0) % COLORS.len();
    COLORS[n].map_or(Cloth::Plain, Cloth::Dyed)
}
