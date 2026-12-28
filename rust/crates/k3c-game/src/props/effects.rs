//! B-1551: Was ein Militärgebäude bewirkt und was die nächste Stufe bringt, als kleine Zeilen unter dem Gebäude, vor dem
//! der Monarch steht. Unter dem Boden, weil über ihm Preis und Wartegrund hängen.

use super::data::values;
use super::plan::{GOLD, Planner};

/// Höhe der ersten Zeile und Abstand der zweiten (Units, unter der Gehlinie) und Schriftgröße.
const FIRST: f64 = -1.3;
const NEXT: f64 = 0.75;
const SIZE: f64 = 0.5;

/// Die Zeilen zum Platz der Art `kind` in Stufe `level`; leer für alles ohne Kampfwirkung.
pub fn effect_lines(kind: &str, level: i64) -> Vec<String> {
    let plain = match kind {
        "bowyer" => "Bögen machen Bürger zu Schützen",
        "smithy" => "Schwerter machen Bürger zu Kriegern",
        "armory" => "Rüstungen machen Elitekämpfer",
        "wall" | "tower" | "barracks" => "",
        _ => return Vec::new(),
    };
    if !plain.is_empty() {
        return vec![plain.to_string()];
    }
    let Some(b) = values().buildings.get(kind) else {
        return Vec::new();
    };
    let level = usize::try_from(level.max(1)).unwrap_or(1);
    let extra = match kind {
        "tower" => format!("{} Schützen, ", b.archer_slots),
        "barracks" => format!("+{} Kämpfer, ", b.troop_limit.per_building),
        _ => String::new(),
    };
    let line = |n: usize| b.levels.get(n - 1).map(|l| format!("{extra}{} Leben", l.hp));
    let now = line(level).map(|t| format!("Stufe {level}: {t}"));
    let next = line(level + 1).map(|t| format!("Stufe {}: {t}", level + 1));
    now.into_iter().chain(next).collect()
}

impl Planner {
    /// Schreibt die Wirkung unter den Platz bei `x`.
    pub(super) fn effect_note(&mut self, x: f64, kind: &str, level: i64) {
        for (i, line) in (0u8..).zip(effect_lines(kind, level)) {
            self.label_sized(x, FIRST - f64::from(i) * NEXT, &line, GOLD, SIZE);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn militaer_nennt_jetzt_und_naechste_stufe() {
        let wall = effect_lines("wall", 1);
        assert_eq!(wall.len(), 2);
        assert!(
            wall[0].starts_with("Stufe 1:") && wall[1].starts_with("Stufe 2:"),
            "{wall:?}"
        );
        assert_eq!(effect_lines("tower", 5).len(), 1, "letzte Stufe ohne nächste");
        assert!(effect_lines("barracks", 1)[0].contains("Kämpfer"));
        assert_eq!(effect_lines("smithy", 1).len(), 1);
        assert!(effect_lines("tavern", 1).is_empty());
    }
}
