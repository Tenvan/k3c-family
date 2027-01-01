//! Umhangfarben der Begleiter (B-1333): Figur, Anzeige und Radar zeigen dieselbe. Blau und Weinrot gehören den Monarchen
//! (`actors/livery.rs`), Grün trägt der Bogenschütze.

use k3c_platform::Rgb;

/// Farbe von Umhang, Barett und Schärpe: Spieler 3 Gold, Spieler 4 Violett.
const CLOAKS: [Rgb; 2] = [
    [0.835, 0.576, 0.106], // #d5931b
    [0.471, 0.231, 0.620], // #783b9e
];

/// Die Farbe des Begleiters mit der Nummer `n` (0 oder 1).
pub fn cloak(n: usize) -> Rgb {
    CLOAKS[n % CLOAKS.len()]
}
