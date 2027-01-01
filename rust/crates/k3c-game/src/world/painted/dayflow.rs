//! B-1581: Das Licht wandert mit dem Edelstein der Tageszeit-Uhr, statt am Beginn einer Tageszeit umzuschlagen: Es wird schon
//! am späten Tag dunkler und schon vor dem Morgengrauen heller. Die Tageszeiten selbst (Meldung, Wellen) bleiben, wo sie sind.

/// Stützen: Stunde des Tages (Morgengrauen 0 … 1, Tag 1 … 2, Dämmerung 2 … 3, Nacht 3 … 4, danach der nächste Morgen) und
/// die Stunde der Farbtafeln, deren Licht dann gilt. Die letzte ist die erste einen Tag später.
const FLOW: [(f64, f64); 10] = [
    (1.6, 1.82),
    (1.9, 2.2),
    (2.1, 2.38),
    (2.5, 2.6),
    (3.0, 2.81),
    (3.3, 3.0),
    (3.7, 3.98),
    (4.5, 4.28),
    (5.0, 4.46),
    (5.6, 5.82),
];
/// Ein ganzer Tag in Stunden.
const DAY: f64 = 4.0;

/// Liest `x` in der Spalte `from` ab und gibt die andere, beide im Kreis des Tages.
fn along(x: f64, from: fn((f64, f64)) -> f64, to: fn((f64, f64)) -> f64) -> f64 {
    let first = from(FLOW[0]);
    let x = first + (x - first).rem_euclid(DAY);
    let at = FLOW.windows(2).find(|w| x <= from(w[1])).unwrap_or(&FLOW[..2]);
    let (a, b) = (at[0], at[1]);
    let t = (x - from(a)) / (from(b) - from(a));
    (to(a) + (to(b) - to(a)) * t).rem_euclid(DAY)
}

/// Stunde der Farbtafeln zur Stunde `day` des Tages.
pub fn light_hour(day: f64) -> f64 {
    along(day, |p| p.0, |p| p.1)
}

/// Stunde des Tages, zu der das Licht der Tafelstunde `light` herrscht (der Startfilm nennt Lichtstimmungen).
pub fn day_hour(light: f64) -> f64 {
    along(light, |p| p.1, |p| p.0)
}

#[cfg(test)]
#[path = "dayflow_tests.rs"]
mod dayflow_tests;
