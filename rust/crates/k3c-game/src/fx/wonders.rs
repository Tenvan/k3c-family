//! Kurze Wirkungen der besonderen Bauten (B-1418): Brüllen, Sonnenstrahl, Trommelruf, Flut-Zeichen, Meister, Helden, Königsschwert und
//! Weissagung. Hier steht, was ein Ereignis zeigt; gezeichnet wird in `painted_wonders`, der Dauerzustand in `props::wonders`.

use k3c_sim::building::special::{DRUM_TOWER, NILE_GAUGE, SPHINX, SUN_TEMPLE, SWORD_STONE, TEA_HOUSE, WIZARD_TOWER};
use k3c_sim::state::{Event, World};

use super::effects::num_of;

/// Eine Wirkung.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Wonder {
    /// Schall der Sphinx zur Seite `side`
    Roar {
        side: f64,
    },
    /// Strahl von der Spitze des Sonnentempels zum Gegner bei `to`
    Beam {
        to: f64,
    },
    /// Schall der Kriegstrommel zur gerufenen Seite
    Drum {
        side: f64,
    },
    DrumEnd,
    /// Das Wasser im Pegel glitzert, bei reicher Ernte golden
    Water {
        rich: bool,
    },
    /// Blüten für den Meister im Teehaus
    Petals,
    /// Ein Krieger wird Held
    Hero,
    HeroFell,
    Sword {
        won: bool,
    },
    /// Das Fernrohr hat die Seite `side` gefunden
    Omen {
        side: f64,
    },
    Paid,
    Rejected,
}

/// Eine laufende Wirkung am Welt-x `x`, seit `at` auf der Uhr der Effekte.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Running {
    pub what: Wonder,
    pub x: f64,
    pub at: f64,
}

/// So viele Wirkungen zeigt eine Stufe höchstens zugleich; die älteste weicht.
const MAX: usize = 12;

impl Wonder {
    /// Dauer in Sekunden.
    pub fn seconds(self) -> f64 {
        match self {
            Wonder::Beam { .. } => 1.1,
            Wonder::Roar { .. } | Wonder::Water { .. } | Wonder::Sword { won: false } => 1.8,
            Wonder::Drum { .. } | Wonder::Hero | Wonder::HeroFell => 2.2,
            Wonder::Sword { won: true } | Wonder::Omen { .. } => 2.4,
            Wonder::Petals => 4.0,
            Wonder::DrumEnd | Wonder::Paid | Wonder::Rejected => 0.9,
        }
    }

    /// Der Bau, von dem die Wirkung ausgeht; `None`: Sie sitzt am Ort des Ereignisses.
    pub fn source(self) -> Option<&'static str> {
        match self {
            Wonder::Roar { .. } => Some(SPHINX),
            Wonder::Beam { .. } => Some(SUN_TEMPLE),
            Wonder::Drum { .. } | Wonder::DrumEnd => Some(DRUM_TOWER),
            Wonder::Water { .. } => Some(NILE_GAUGE),
            Wonder::Petals => Some(TEA_HOUSE),
            Wonder::Sword { .. } => Some(SWORD_STONE),
            Wonder::Omen { .. } => Some(WIZARD_TOWER),
            _ => None,
        }
    }
}

fn flag(d: &Event, key: &str) -> bool {
    d.get(key).and_then(serde_json::Value::as_bool).unwrap_or(false)
}

/// Die Wirkung des Ereignisses `typ`; `None` bei jedem anderen und bei einer Weissagung ohne Seite.
fn wonder_of(typ: &str, d: &Event) -> Option<Wonder> {
    let (side, sided) = num_of(d, "side");
    Some(match typ {
        "sphinxRoar" => Wonder::Roar { side },
        "sunBeam" => Wonder::Beam { to: num_of(d, "to").0 },
        "drumCall" => Wonder::Drum { side },
        "drumEnded" => Wonder::DrumEnd,
        "nileGauge" => Wonder::Water { rich: flag(d, "rich") },
        "masterArrived" => Wonder::Petals,
        "heroJoined" => Wonder::Hero,
        "heroFell" => Wonder::HeroFell,
        "swordPull" => Wonder::Sword { won: flag(d, "won") },
        "omen" if sided => Wonder::Omen { side },
        "specialUsed" => Wonder::Paid,
        "specialRejected" => Wonder::Rejected,
        _ => return None,
    })
}

/// Legt die Wirkung eines Ereignisses an; ohne Ort bleibt sie aus.
pub fn hear(list: &mut Vec<Running>, typ: &str, d: &Event, now: f64) {
    let (Some(what), (x, true)) = (wonder_of(typ, d), num_of(d, "x")) else {
        return;
    };
    if list.len() >= MAX {
        list.remove(0);
    }
    list.push(Running { what, x, at: now });
}

/// Lässt Abgelaufenes fallen, auch was nach einem Sprung der Uhr in der Zukunft läge.
pub fn expire(list: &mut Vec<Running>, now: f64) {
    list.retain(|r| (0.0..r.what.seconds()).contains(&(now - r.at)));
}

/// Welt-x des gebauten `kind`, der `near` am nächsten steht.
pub fn site_x(w: &World, kind: &str, near: f64) -> Option<f64> {
    let built = w.sites.iter().filter(|s| s.kind == kind && s.state == "built");
    let away = |x: f64| (x - near).abs();
    built.map(|s| s.x).min_by(|a, b| away(*a).total_cmp(&away(*b)))
}

#[cfg(test)]
#[path = "wonders_tests.rs"]
mod wonders_tests;
