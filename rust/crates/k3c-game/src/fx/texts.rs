//! Port von `native/k3c-game/fx/texts.go`.
//!
//! Spieltexte der Effekte (Spiegel von src/core/texts.*.ts › cast.noTarget); einzige Stelle mit Text im Paket.

use crate::view::settings::{DEFAULT_LANGUAGE, LANGUAGE_ENGLISH};

/// `no_target_text` ist „kein Ziel“ in der Sprache lang (Deutsch für jede andere).
pub fn no_target_text(lang: &str) -> &'static str {
    if lang == LANGUAGE_ENGLISH {
        return "no target";
    }
    "kein Ziel"
}

/// Ob ein Effekt-Text „kein Ziel“ meint (gemalte Stufen zeigen dafür ein Zeichen).
pub fn is_no_target(text: &str) -> bool {
    [LANGUAGE_ENGLISH, DEFAULT_LANGUAGE]
        .iter()
        .any(|l| no_target_text(l) == text)
}

/// Text über dem Ladeplatz, wenn das Schiff voll ist (`cargoFull`, RU62.2).
pub fn cargo_full_text(lang: &str) -> &'static str {
    if lang == LANGUAGE_ENGLISH {
        return "full";
    }
    "voll"
}

/// Log-Meldung, wenn der gemalten Grafik ein Effektblatt fehlt.
pub const SHEET_MISSING: &str = "🩹 Effekte im Papierschnitt, gemaltes Blatt fehlt";
