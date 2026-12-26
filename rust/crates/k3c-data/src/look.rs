//! data/look.json: Look des Rust-Spiels (RU55, Standard `docs/standards/bildaufbau.md`). Nur Rust liest die Datei.
//!
//! Zwei Profile: `k2c` (Aufbau, Maßstab und Licht nach K2C-Vorbild, Standard) und `go` (Stand des Go-Spiels, damit die
//! Bildvergleiche gegen Go gültig bleiben). Das Profil wählt `K3C_LOOK`; die Tabelle wird einmal gelesen, [`current`]
//! liefert das gewählte Profil ohne Allokation. Fehlende Felder gelten als Wert des Profils `go`.
//! [`with_profile`] schaltet in Tests je Thread um.

use std::cell::Cell;
use std::collections::BTreeMap;
use std::sync::OnceLock;

use serde::{Deserialize, Serialize};

use crate::source::Source;
use crate::{Fehler, decode};

/// `FILE` ist der Name unter data/.
pub const FILE: &str = "look.json";
/// Umgebungsvariable, die das Profil wählt.
pub const ENV: &str = "K3C_LOOK";
/// Profil nach K2C-Vorbild, der Standard.
pub const K2C: &str = "k2c";
/// Profil des Go-Spiels.
pub const GO: &str = "go";

/// Datei-Aufbau `.`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Looks {
    pub notes: String,
    pub profiles: BTreeMap<String, Look>,
}

/// Ein Profil (`.profiles.*`); `Default` ist der Stand des Go-Spiels.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Look {
    /// Anteil der Welt bis zur Gehlinie an der Zellenhöhe.
    pub world_share: f64,
    /// Sichtbare Welthöhe über der Gehlinie in Units bei einer Ansicht (k2c: 5 M zu 121,5 px bei 32 px je Unit).
    pub view_units: f64,
    /// Maßstab einer Hälfte im Split-Screen gegen die ganze Ansicht (k2c 0,7, go 0,5 = nur die halbe Höhe).
    pub split_scale: f64,
    /// Mindestgröße des Monarchen in px (0 = aus); der Maßstab fällt nie darunter.
    pub min_figure_px: f64,
    /// Größenstufen aus `data/sizes.json` gelten (LA1.1); im Profil `go` aus, damit die Bildvergleiche gegen Go gelten.
    pub sizes: bool,
    /// Tönung je Nacht-Event (RU55.4); im Profil `go` ohne Wirkung.
    pub tint: Tint,
    /// Plätze der Fackeln in der Darstellung (LA1.8).
    pub glow: Glow,
}

/// Eine Multiply-Farbe und ihre Stärke (0 = keine Wirkung, 1 = die Farbe voll).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct TintColor {
    pub color: [f64; 3],
    pub strength: f64,
}

impl Default for TintColor {
    fn default() -> Self {
        NO_TINT
    }
}

/// Weiß, Stärke 0: keine Tönung.
const NO_TINT: TintColor = TintColor {
    color: [1.0; 3],
    strength: 0.0,
};

impl TintColor {
    /// Multiplikator je Kanal: Weiß gemischt mit der Farbe um die Stärke.
    pub fn rgb(&self) -> [f64; 3] {
        let s = self.strength.clamp(0.0, 1.0);
        self.color.map(|c| 1.0 + (c - 1.0) * s)
    }
}

/// Tönung (`.profiles.*.tint`) je Nacht-Event; die Bilder bleiben neutral (Standard § 6).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Tint {
    pub full_moon: TintColor,
    pub blood_moon: TintColor,
    pub merchant_raid: TintColor,
}

impl Tint {
    /// Tönung des Ereignisses `id` (Nacht-Event); unbekannt: keine.
    pub fn event(&self, id: &str) -> Option<&TintColor> {
        match id {
            "fullMoon" => Some(&self.full_moon),
            "bloodMoon" => Some(&self.blood_moon),
            "merchantRaid" => Some(&self.merchant_raid),
            _ => None,
        }
    }
}

/// Plätze der Fackeln (`.profiles.*.glow`): nur Darstellung, die Simulation bleibt bei `light.json`.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Glow {
    /// Abstand der Fackeln zur Mitte des Platzes als Faktor auf `light.json › torches`, damit sie neben der Tür statt
    /// auf ihr hängen.
    pub torch_spread: f64,
    /// Abstand der zwei Fackeln der Burg zur Burgmitte in Units (0 = keine).
    pub castle_torches: f64,
}

impl Default for Glow {
    fn default() -> Self {
        GO_LOOK.glow
    }
}

/// Der Stand des Go-Spiels.
const GO_LOOK: Look = Look {
    world_share: 2.0 / 3.0,
    view_units: 420.0 / 32.0,
    split_scale: 0.5,
    min_figure_px: 0.0,
    sizes: false,
    tint: Tint {
        full_moon: NO_TINT,
        blood_moon: NO_TINT,
        merchant_raid: NO_TINT,
    },
    // Profil go: Fackeln wie im Go-Spiel
    glow: Glow {
        torch_spread: 1.0,
        castle_torches: 0.0,
    },
};

impl Default for Look {
    fn default() -> Self {
        GO_LOOK
    }
}

/// Höhe des berittenen Monarchen in Units (121,5 Spiel-px bei 32 px je Unit): Maß M des Standards.
pub const MONARCH_UNITS: f64 = 121.5 / 32.0;

impl Look {
    /// Maßstab (px je Unit) einer Zelle der Höhe `cell_h` px, wenn `n` Zellen übereinanderliegen: Höhe der Welt durch
    /// `view_units`; bei mehreren Zellen mal `split_scale · n` (die natürliche Skalierung ist 1/n der Höhe), nie unter
    /// der Mindestgröße des Monarchen.
    pub fn cell_scale(&self, world_h: f64, n: usize) -> f64 {
        let f = if n >= 2 { self.split_scale * n as f64 } else { 1.0 };
        (world_h / self.view_units * f).max(self.min_figure_px / MONARCH_UNITS)
    }
}

/// `load` liest look.json.
pub fn load(raw: &str) -> Result<Looks, Fehler> {
    decode("data/look.json", raw)
}

/// Eingebaute Profile, falls die Datei fehlt oder nicht lesbar ist (Werte wie `data/look.json`).
fn builtin() -> BTreeMap<String, &'static Look> {
    let k2c = Look {
        world_share: 0.58,
        view_units: 13.828_125,
        split_scale: 0.7,
        min_figure_px: 40.0,
        sizes: true,
        tint: builtin_tint(),
        glow: Glow {
            torch_spread: 2.0,
            castle_torches: 2.6,
        },
    };
    BTreeMap::from([
        (K2C.to_string(), &*Box::leak(Box::new(k2c))),
        (GO.to_string(), &*Box::leak(Box::<Look>::default())),
    ])
}

/// Tönung des Profils k2c (Werte wie `data/look.json`).
fn builtin_tint() -> Tint {
    let t = |color, strength| TintColor { color, strength };
    Tint {
        full_moon: t([0.78, 0.86, 1.0], 0.5),
        blood_moon: t([1.0, 0.35, 0.3], 0.8),
        merchant_raid: t([1.0, 0.86, 0.55], 0.35),
    }
}

/// Die Profile einmal aus `data/look.json` (Fehler: Meldung auf stderr, eingebaute Werte).
fn table() -> &'static BTreeMap<String, &'static Look> {
    static TABLE: OnceLock<BTreeMap<String, &'static Look>> = OnceLock::new();
    TABLE.get_or_init(|| {
        let read = Source::from_env().read(FILE).and_then(|raw| load(&raw));
        match read {
            Ok(l) if l.profiles.contains_key(K2C) && l.profiles.contains_key(GO) => l
                .profiles
                .into_iter()
                .map(|(k, v)| (k, &*Box::leak(Box::new(v))))
                .collect(),
            other => {
                let why = other
                    .err()
                    .map_or_else(|| "Profil k2c oder go fehlt".to_string(), |e| e.to_string());
                eprintln!("❌ data/look.json nicht brauchbar, eingebaute Werte: {why}");
                builtin()
            }
        }
    })
}

/// Das Profil `name`, falls die Tabelle es kennt.
pub fn profile(name: &str) -> Option<&'static Look> {
    table().get(name).copied()
}

/// Wählt das Profil nach dem Wert von `K3C_LOOK`; unbekannt oder leer: Standard (unbekannt mit Meldung).
fn pick(env: &str) -> &'static Look {
    let want = env.trim().to_ascii_lowercase();
    let name = if want.is_empty() { K2C } else { want.as_str() };
    match profile(name) {
        Some(l) => l,
        None => {
            eprintln!("🐛 K3C_LOOK={want}: unbekanntes Profil, Standard {}", K2C);
            profile(K2C).unwrap_or(&FALLBACK)
        }
    }
}

static FALLBACK: Look = GO_LOOK;

thread_local! {
    static FORCED: Cell<Option<&'static Look>> = const { Cell::new(None) };
}

/// Das gewählte Profil (`K3C_LOOK`, einmal beim ersten Aufruf gelesen) oder das mit [`with_profile`] gesetzte.
pub fn current() -> &'static Look {
    if let Some(l) = FORCED.with(Cell::get) {
        return l;
    }
    static CURRENT: OnceLock<&'static Look> = OnceLock::new();
    CURRENT.get_or_init(|| pick(&std::env::var(ENV).unwrap_or_default()))
}

/// Führt `f` auf diesem Thread mit dem Profil `name` aus (Tests); ein unbekannter Name lässt das Profil unverändert.
pub fn with_profile<R>(name: &str, f: impl FnOnce() -> R) -> R {
    let prev = FORCED.with(Cell::get);
    if let Some(l) = profile(name) {
        FORCED.with(|c| c.set(Some(l)));
    }
    let r = f();
    FORCED.with(|c| c.set(prev));
    r
}

#[cfg(test)]
#[path = "look_tests.rs"]
mod look_tests;
