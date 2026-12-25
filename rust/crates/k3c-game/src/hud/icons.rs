//! Icons der Anzeige (Port von `native/k3c-game/hud/icons.go`): Rohstoffe und Münze der Pause-Seite, dazu die Teile der
//! Vorrats-Anzeige.

use super::values::{RESOURCE_ORDER, StockKey};

/// ICON_ANIM ist die Animation der Icons.
pub const ICON_ANIM: &str = "idle";

/// GOLD_ICON ist das Münz-Icon.
pub const GOLD_ICON: &str = "icons/icon-muenze";

/// RESOURCE_ICONS ordnet jedem Rohstoff (`RESOURCE_ORDER`) sein Icon zu.
pub const RESOURCE_ICONS: [(&str, &str); 5] = [
    ("wood", "icons/icon-holz"),
    ("stone", "icons/icon-stein"),
    ("copper", "icons/icon-kupfer"),
    ("iron", "icons/icon-eisen"),
    ("crystal", "icons/icon-kristall"),
];

/// resource_icon ist das Icon eines Rohstoffs ("" = keins).
pub fn resource_icon(res: &str) -> &'static str {
    RESOURCE_ICONS.iter().find(|(r, _)| *r == res).map_or("", |(_, a)| a)
}

/// StockPart ist ein Teil der Vorrats-Anzeige: Rohstoff und Zahl; `full`: das Lager ist voll.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct StockPart {
    pub res: &'static str,
    pub text: String,
    pub full: bool,
}

/// stock_parts schreibt die Teile der Vorrats-Anzeige in dst (geleert): die Rohstoffe mit Vorrat und den Primärrohstoff.
pub fn stock_parts(dst: &mut Vec<StockPart>, k: &StockKey) {
    dst.clear();
    for (r, n) in RESOURCE_ORDER.into_iter().zip(k.stock) {
        if n > 0 || r == k.primary {
            dst.push(StockPart {
                res: r,
                text: n.to_string(),
                full: k.max > 0 && n >= k.max,
            });
        }
    }
}
