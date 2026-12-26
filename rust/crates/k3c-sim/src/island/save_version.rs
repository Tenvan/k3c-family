//! Version der Spielstände mit nativen Regeln (B-1449): `version` ist die Major-Stelle, dazu `minor` und `patch` (fehlen sie,
//! gelten sie als 0). Wann welche Stelle steigt, steht in `docs/standards/rust-port.md` § 13.

use serde_json::{Map, Value};

use super::save::IslandSave;
use crate::state::Fehler;

/// Go: `IslandSaveVersion`, die Version des Insel-Spielstands ohne native Regeln.
pub const ISLAND_SAVE_VERSION: i64 = 14;
/// Major-Version der Stände mit nativen Regeln: Seit B-1448 entstehen Häuser von selbst. Ältere lädt das Spiel nicht mehr.
pub const NATIVE_SAVE_VERSION: i64 = 16;
/// Minor-Version: Jede Anpassung hebt den Stand um genau eine.
pub const NATIVE_SAVE_MINOR: i64 = MINOR_STEPS.len() as i64;
/// Patch-Version, ohne Wirkung auf das Laden.
pub const NATIVE_SAVE_PATCH: i64 = 0;

/// Passt die Felder eines Stands der Minor-Version `i` an die Version `i + 1` an (`i`: Stelle in der Liste).
type MinorStep = fn(&mut Map<String, Value>);
/// Die Anpassungen dieser Major-Version, älteste zuerst; eine neue Major-Version beginnt wieder mit einer leeren Liste.
const MINOR_STEPS: &[MinorStep] = &[];

/// Wie ein gespeicherter Stand zum heutigen Spiel steht.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SaveAge {
    /// kein gültiges JSON oder keine Version
    Damaged,
    /// ältere Major-Version, lädt nicht mehr
    Older,
    /// lädt, eine ältere Minor-Version nach Anpassung
    Current,
    /// neuere Major- oder Minor-Version oder eine Angabe, die dieses Spiel nicht kennt
    Newer,
}

/// Ordnet die Bytes eines Spielstands ein; im Zweifel `Newer`, denn was `Damaged` oder `Older` ist, löscht das Spiel.
pub fn save_age(data: &[u8]) -> SaveAge {
    let Ok(head) = serde_json::from_slice::<Value>(data) else {
        return SaveAge::Damaged;
    };
    let version = match head.get("version") {
        None | Some(Value::Null) => return SaveAge::Damaged,
        Some(v) => v.as_i64(),
    };
    match (version, minor_of(&head)) {
        (Some(v), _) if v < NATIVE_SAVE_VERSION => SaveAge::Older,
        (Some(NATIVE_SAVE_VERSION), Some(m)) if m <= NATIVE_SAVE_MINOR => SaveAge::Current,
        _ => SaveAge::Newer,
    }
}

/// Die Minor-Stelle; `None`, wenn dort etwas anderes als eine Zahl ab 0 steht.
fn minor_of(head: &Value) -> Option<i64> {
    match head.get("minor") {
        None | Some(Value::Null) => Some(0),
        Some(v) => v.as_i64().filter(|m| *m >= 0),
    }
}

/// Lehnt einen Stand ab, der älter ist als die nativen Regeln, mit denen er laufen soll.
pub fn check_native_version(s: &IslandSave) -> Result<(), Fehler> {
    if s.version < NATIVE_SAVE_VERSION {
        return Err(Fehler::Spielstand(format!(
            "spielstand: aus einer älteren Spielversion (Format vor {NATIVE_SAVE_VERSION}), bitte ein neues Spiel beginnen"
        )));
    }
    Ok(())
}

/// Hebt einen Stand der heutigen Major-Version Schritt für Schritt auf die heutige Minor-Version.
pub(super) fn upgrade_minor(head: Value) -> Result<Value, Fehler> {
    upgrade_with(head, MINOR_STEPS)
}

/// Wie `upgrade_minor` mit den Anpassungen `steps`; eine neuere Minor-Version ist ein Fehler.
pub(super) fn upgrade_with(mut head: Value, steps: &[MinorStep]) -> Result<Value, Fehler> {
    let from = minor_of(&head).and_then(|m| usize::try_from(m).ok());
    let Some(todo) = from.and_then(|m| steps.get(m..)) else {
        return Err(Fehler::Spielstand(format!(
            "spielstand: aus einer neueren Spielversion ({NATIVE_SAVE_VERSION}.{}), bitte das Spiel aktualisieren",
            head["minor"]
        )));
    };
    if let Some(fields) = head.as_object_mut().filter(|_| !todo.is_empty()) {
        todo.iter().for_each(|step| step(fields));
        fields.insert("minor".into(), steps.len().into());
    }
    Ok(head)
}
