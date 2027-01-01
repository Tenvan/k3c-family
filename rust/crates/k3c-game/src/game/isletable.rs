//! Quelle der Pause-Seite „Lage der Insel“: `game` kennt `hud`, `menu` bekommt nur fertige Zeilen und Marken (wie
//! `keytable.rs`).

use crate::hud::isle::{island_marks, island_rows};
use crate::hud::radar::{RadarKind, RadarMarker};
use crate::view::frame::Frame;
use crate::view::screen::{IsleMark, IslePage, IsleRow, IsleSign};

/// Schlüssel der Zeilen, die zum Vorrat gehören.
const GOODS: [&str; 3] = ["gold", "stock", "points"];

/// Seite für den Spieler `player` in der Sprache `lang`: Zeilen und Karte.
pub fn isle_rows(f: &Frame, player: usize, lang: &str) -> IslePage {
    IslePage {
        rows: rows(f, player, lang),
        marks: island_marks(f, player).iter().filter_map(mark).collect(),
    }
}

/// Hafen, Adern und Begleiter zeigt die Inselkarte nicht.
fn mark(m: &RadarMarker) -> Option<IsleMark> {
    let sign = match m.kind {
        RadarKind::Castle => IsleSign::Castle,
        RadarKind::Portal => IsleSign::Portal,
        RadarKind::Exit | RadarKind::StairsUp | RadarKind::StairsDown => IsleSign::Stairs,
        RadarKind::Enemy | RadarKind::Boss => IsleSign::Enemy,
        RadarKind::Player => IsleSign::King {
            index: m.index,
            own: m.own,
            down: m.down,
        },
        RadarKind::Harbor | RadarKind::Camp | RadarKind::Companion | RadarKind::Vein(_) => return None,
    };
    Some(IsleMark { sign, pos: m.pos })
}

fn rows(f: &Frame, player: usize, lang: &str) -> Vec<IsleRow> {
    island_rows(f, player, lang)
        .into_iter()
        .map(|r| {
            let goods = GOODS.contains(&r.key);
            // „Vorrat: Holz 12/40“ steht schon unter der Überschrift Vorrat: Rohstoff links, Zahl rechts
            match r.value.rsplit_once(' ').filter(|_| r.key == "stock") {
                Some((name, n)) => IsleRow {
                    label: name.to_string(),
                    value: n.to_string(),
                    goods,
                },
                None => IsleRow {
                    label: r.label,
                    value: r.value,
                    goods,
                },
            }
        })
        .collect()
}
