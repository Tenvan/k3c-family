//! Wörter und Werte in den Zeilen der gemalten Ebenen (`painted_rows`): Aufzählungen, Spannen, Farbreihen, Helligkeit,
//! Glut und Tönung. Jeder Fehler nennt sein Feld und das unbekannte Wort.

use serde::{Deserialize, Deserializer};

use crate::painted_tones::{RAMP_NAMES, Rgb, color};

/// Aufzählung, deren Werte im JSON als Wort stehen; der Fehler nennt Feld und Wort.
macro_rules! words {
    ($(#[$doc:meta])* $name:ident, $field:literal, $($word:literal => $var:ident),+) => {
        $(#[$doc])*
        #[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
        pub enum $name { $($var),+ }

        impl<'de> serde::Deserialize<'de> for $name {
            fn deserialize<D: serde::Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
                let s = <String as serde::Deserialize>::deserialize(d)?;
                match s.as_str() {
                    $($word => Ok($name::$var),)+
                    _ => Err(serde::de::Error::custom(format!(
                        "{}: {s:?} ist unbekannt, erlaubt: {}", $field, [$($word),+].join(", ")
                    ))),
                }
            }
        }
    };
}
pub(crate) use words;

words!(
    /// Art einer Zeile.
    Kind, "kind",
    "sky" => Sky, "strip" => Strip, "scatter" => Scatter, "one" => One, "light" => Light, "place" => Place, "moon" => Moon,
    "clouds" => Clouds, "depths" => Depths, "rays" => Rays, "stem" => Stem, "crown" => Crown, "lone" => Lone
);
words!(
    /// Malweise eines Stücks (Art des Shaders).
    Art, "art",
    "far" => Far, "cloud" => Cloud, "fog" => Fog, "trunk" => Trunk, "leaf" => Leaf, "grass" => Grass, "bank" => Bank,
    "body" => Body, "color" => Color, "front" => Front
);
words!(
    /// Wann eine Zeile zu sehen ist; ihre Deckkraft folgt weich.
    When, "when",
    "immer" => Always, "nacht" => Night, "tag" => Day, "quelle" => Source
);
words!(
    /// Woran `y` hängt: Gehlinie (Punkte des Vorbilds), Ober- oder Unterkante der Zelle.
    From, "from",
    "walk" => Walk, "top" => Top, "bottom" => Bottom
);
words!(
    /// Schicht einer Zeile unter `places`, alle hinter den Figuren: hinter Boden und Bauten, auf dem Boden, vor den Bauten.
    Stage, "list",
    "mid" => Mid, "near" => Near, "path" => Path
);
words!(
    /// Reihe der Bäume, die die Simulation setzt.
    Stand, "row",
    "deep" => Deep, "mid" => Mid, "front" => Front, "lone" => Lone
);

/// Zahl oder Spanne `[von, bis]`.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Span(pub f32, pub f32);

impl<'de> Deserialize<'de> for Span {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        #[derive(Deserialize)]
        #[serde(untagged, expecting = "Zahl oder [von, bis] erwartet")]
        enum Raw {
            One(f32),
            Two(f32, f32),
        }
        Ok(match Raw::deserialize(d)? {
            Raw::One(v) => Span(v, v),
            Raw::Two(a, b) => Span(a, b),
        })
    }
}

/// Farbreihe mit Namen (`ramp`), als Platz im Shader.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Ramp(pub u32);

impl<'de> Deserialize<'de> for Ramp {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        let s = <String as serde::Deserialize>::deserialize(d)?;
        (0..)
            .zip(RAMP_NAMES)
            .find(|(_, n)| *n == s)
            .map(|(i, _)| Ramp(i))
            .ok_or_else(|| {
                serde::de::Error::custom(format!(
                    "ramp: Reihe {s:?} ist unbekannt, erlaubt: {}",
                    RAMP_NAMES.join(", ")
                ))
            })
    }
}

/// Helligkeit: feste Zahl oder nach dem Licht im Grund (`"grund"`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Shine {
    Fixed(f32),
    Ground,
}

/// Glut eines Stücks: feste Stärke, Fenster nach Tageszeit (`"abend"`), mit dem Puls der Quelle (`"puls"`) oder je Stück
/// versetzt, sodass er durch die Halle wandert (`"welle"`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Glow {
    Fixed(f32),
    Evening,
    Pulse,
    Wave,
}

/// Tönung: Farbe, Farbe der Strahlen mal Stärke der Quelle (`"strahl"`) oder Umgebungslicht (`"umgebung"`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Tint {
    Fixed(Rgb),
    Ray,
    Ambient,
}

/// Zahl oder Wort.
#[derive(Deserialize)]
#[serde(untagged, expecting = "Zahl oder Wort erwartet")]
enum Loose {
    Number(f32),
    Word(String),
}

impl<'de> Deserialize<'de> for Shine {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        match Loose::deserialize(d)? {
            Loose::Number(v) => Ok(Shine::Fixed(v)),
            Loose::Word(s) if s == "grund" => Ok(Shine::Ground),
            Loose::Word(s) => Err(serde::de::Error::custom(format!(
                "light: {s:?} ist unbekannt, erlaubt: Zahl, grund"
            ))),
        }
    }
}

impl<'de> Deserialize<'de> for Glow {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        match Loose::deserialize(d)? {
            Loose::Number(v) => Ok(Glow::Fixed(v)),
            Loose::Word(s) => match s.as_str() {
                "abend" => Ok(Glow::Evening),
                "puls" => Ok(Glow::Pulse),
                "welle" => Ok(Glow::Wave),
                _ => Err(serde::de::Error::custom(format!(
                    "glow: {s:?} ist unbekannt, erlaubt: Zahl, abend, puls, welle"
                ))),
            },
        }
    }
}

impl<'de> Deserialize<'de> for Tint {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        match String::deserialize(d)?.as_str() {
            "strahl" => Ok(Tint::Ray),
            "umgebung" => Ok(Tint::Ambient),
            s => color(s)
                .map(Tint::Fixed)
                .map_err(|e| serde::de::Error::custom(format!("tint: {e}"))),
        }
    }
}

/// Farbe `#rrggbb`.
pub(crate) fn hex<'de, D: Deserializer<'de>>(d: D) -> Result<Rgb, D::Error> {
    color(&String::deserialize(d)?).map_err(|e| serde::de::Error::custom(format!("color: {e}")))
}
