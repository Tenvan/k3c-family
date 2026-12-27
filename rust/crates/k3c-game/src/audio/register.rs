//! Port von `native/k3c-game/audio/register.go`: Slot-Register der Klänge.
//!
//! data/sounds.json (wie src/audio/events.ts › sfxUrls und music.ts › musicTracks) mit den Skill-Linien aus
//! data/monarch.json (src/audio/skills.ts), den Fackel-Versätzen aus data/light.json und den Stellwerten von Umgebung und
//! Musikwechseln (`tuning`). Dateien sind Pfade unter public/. Eigene kleine Strukturen lesen die Dateien wie in Go (nur
//! `sprite` fehlt in `k3c_data::sounds`), damit die Fehlermeldungen gleich bleiben.
//!
//! Abweichung von Go: `load_register` bekommt statt `fs.ReadFileFS` eine Lesefunktion (Name → Bytes oder Fehlertext).

use std::collections::BTreeMap;

use serde::Deserialize;

use super::depths::LEVELS;
use super::duck::{DEFAULT_DUCK, DuckShape};
use super::tuning::{Echoes, Fight, Landscape, Omen, Times};

/// Mischpegel (B-935, Klangbild docs/rules/klang.md): Dämpfung je Bus vor den Einstellungen und Form des Duckings.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Mixing {
    pub effects: f64,
    pub music: f64,
    /// Umgebung: Wald, Fluss, Feuer, Wetter, Hufschlag (B-1338); folgt der Einstellung der Effekte
    pub ambient: f64,
    pub duck: DuckShape,
}

impl Mixing {
    /// Null-Wert (Go: `Mixing{}`): ein Register ohne Pegel.
    pub const ZERO: Mixing = Mixing {
        effects: 0.0,
        music: 0.0,
        ambient: 0.0,
        duck: DuckShape {
            level: 0.0,
            attack: 0.0,
            hold: 0.0,
            release: 0.0,
        },
    };
}

/// Ohne Abschnitt mischung: Busse ungedämpft, Ducking wie vor B-935.
pub const DEFAULT_MIXING: Mixing = Mixing {
    effects: 1.0,
    music: 1.0,
    ambient: 1.0,
    duck: DEFAULT_DUCK,
};

/// Slot-Linie eines Skills aus monarch.json.
#[derive(Clone, Debug, Default, PartialEq, Deserialize)]
#[serde(default)]
pub struct SkillInfo {
    pub kind: String,
    pub line: String,
}

/// Das Slot-Register der Klänge. `Default` ist der Null-Wert von Go (leer, Null-Pegel).
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Register {
    /// Effekt-Slot (Bus sfx) → erste Präferenz ohne Atlas-Sprite
    pub effects: BTreeMap<String, String>,
    /// Musik-Slot (Bus music) → erste Präferenz
    pub music: BTreeMap<String, String>,
    /// Umgebungs-Slot (Bus ambient) → erste Präferenz
    pub ambient: BTreeMap<String, String>,
    /// Fackel-Versätze je Bauplatz-Art aus light.json (Units zur Mitte, von der Hub-Mitte weg)
    pub torches: BTreeMap<String, Vec<f64>>,
    /// Mischpegel aus sounds.json › mischung; Null-Wert = `DEFAULT_MIXING`
    pub mix: Mixing,
    /// Pegel, Reichweiten und Gangarten der Umgebung; ohne den Abschnitt bleibt sie still
    pub landscape: Option<Landscape>,
    /// Pegel von Schlag, Treffer und Zaubern bei Nacht; ohne den Abschnitt klingen sie wie jeder Effekt
    pub fight: Option<Fight>,
    /// Abstände des Vorboten; ohne den Abschnitt gelten die Vorgaben in `omen`
    pub omen: Option<Omen>,
    /// Räume der Ebenen unter Tage, Reihenfolge wie `depths::LEVELS`; leer = alles klingt trocken
    pub rooms: Vec<Echoes>,
    /// Zeiten der Musikwechsel
    pub times: Times,
    pub skills: BTreeMap<String, SkillInfo>,
}

impl Register {
    /// Die Mischpegel; ein Register ohne Pegel (Null-Wert, z. B. in Tests) nimmt `DEFAULT_MIXING`.
    pub fn mixing(&self) -> Mixing {
        if self.mix == Mixing::ZERO {
            DEFAULT_MIXING
        } else {
            self.mix
        }
    }

    /// Slot zum Wirken eines Skills wie skills.ts › skillSlot: eigener Slot, bei aktiven Skills der Slot der Linie,
    /// sonst der gemeinsame; ein passiver Skill ohne eigenen Slot bleibt still (`None`).
    pub fn skill_slot(&self, id: &str) -> Option<String> {
        let own = format!("sfx:skill:{id}");
        if self.effects.contains_key(&own) {
            return Some(own);
        }
        let s = self.skills.get(id)?;
        if s.kind != "active" {
            return None;
        }
        let line = format!("sfx:skill:{}", s.line);
        if self.effects.contains_key(&line) {
            return Some(line);
        }
        Some(SKILL_FALLBACK.to_string())
    }
}

/// Klingt für aktive Skills ohne eigenen Slot und ohne Slot der Linie (skills.ts › SKILL_FALLBACK).
pub const SKILL_FALLBACK: &str = "sfx:skill";

/// Abschnitt mischung in sounds.json.
#[derive(Default, Deserialize)]
#[serde(default)]
struct MixingFile {
    #[serde(rename = "effekte")]
    effects: f64,
    #[serde(rename = "musik")]
    music: f64,
    /// fehlt = ungedämpft
    #[serde(rename = "umgebung")]
    ambient: Option<f64>,
    #[serde(rename = "duckPegel")]
    duck_level: f64,
    #[serde(rename = "duckAnstieg")]
    duck_attack: f64,
    #[serde(rename = "duckHalten")]
    duck_hold: f64,
    #[serde(rename = "duckAbklingen")]
    duck_release: f64,
    #[serde(rename = "landschaft")]
    landscape: Option<Landscape>,
    #[serde(rename = "uebergaenge")]
    times: Option<Times>,
    #[serde(rename = "kampf")]
    fight: Option<Fight>,
    #[serde(rename = "vorbote")]
    omen: Option<Omen>,
    #[serde(rename = "raeume")]
    rooms: BTreeMap<String, Echoes>,
}

impl MixingFile {
    /// Prüft die Werte: Pegel in (0, 1], Ducking-Pegel in (0, 1), Rampen > 0, Halten ≥ 0.
    fn parse(&self) -> Result<Mixing, String> {
        let unit = |v: f64| v > 0.0 && v <= 1.0;
        if !unit(self.effects) || !unit(self.music) {
            return Err(format!(
                "❌ data/sounds.json › mischung: effekte {} / musik {} nicht in (0, 1]",
                self.effects, self.music
            ));
        }
        let ambient = self.ambient.unwrap_or(1.0);
        if !unit(ambient) {
            return Err(format!(
                "❌ data/sounds.json › mischung: umgebung {ambient} nicht in (0, 1]"
            ));
        }
        if self.duck_level <= 0.0 || self.duck_level >= 1.0 {
            return Err(format!(
                "❌ data/sounds.json › mischung: duckPegel {} nicht in (0, 1)",
                self.duck_level
            ));
        }
        if self.duck_attack <= 0.0 || self.duck_release <= 0.0 || self.duck_hold < 0.0 {
            return Err(format!(
                "❌ data/sounds.json › mischung: Ducking-Zeiten {} / {} / {} ungültig",
                self.duck_attack, self.duck_hold, self.duck_release
            ));
        }
        Ok(Mixing {
            effects: self.effects,
            music: self.music,
            ambient,
            duck: DuckShape {
                level: self.duck_level,
                attack: self.duck_attack,
                hold: self.duck_hold,
                release: self.duck_release,
            },
        })
    }
}

#[derive(Default, Deserialize)]
#[serde(default)]
struct ChoiceFile {
    #[serde(rename = "datei")]
    file: String,
    sprite: String,
}

#[derive(Default, Deserialize)]
#[serde(default)]
struct SlotFile {
    id: String,
    #[serde(rename = "art")]
    kind: String,
    bus: String,
    #[serde(rename = "wahl")]
    choices: Vec<ChoiceFile>,
}

#[derive(Default, Deserialize)]
#[serde(default)]
struct SoundsFile {
    #[serde(rename = "mischung")]
    mix: Option<MixingFile>,
    slots: Vec<SlotFile>,
}

#[derive(Default, Deserialize)]
#[serde(default)]
struct MonarchFile {
    skills: BTreeMap<String, SkillInfo>,
}

/// Liest sounds.json, monarch.json und die Fackeln aus light.json über `read` (Name unter data/ → Bytes oder Fehlertext).
pub fn load_register(read: &dyn Fn(&str) -> Result<Vec<u8>, String>) -> Result<Register, String> {
    let sounds = read("sounds.json").map_err(|e| format!("❌ Slot-Register data/sounds.json: {e}"))?;
    let monarch = read("monarch.json").map_err(|e| format!("❌ Skills data/monarch.json: {e}"))?;
    let mut r = parse_register(&sounds, &monarch)?;
    // B-1520: die gesprochenen Intro-Sätze stehen im Code, nicht in sounds.json
    let voice = super::voice::VOICE.iter().map(|v| (v.1.to_string(), v.2.to_string()));
    r.effects.extend(voice);
    r.torches = read_torches(read);
    Ok(r)
}

/// Die Fackel-Versätze aus light.json; ohne lesbare Datei bleiben nur die Fackeln still, das Spiel meldet den Fehler beim Licht.
fn read_torches(read: &dyn Fn(&str) -> Result<Vec<u8>, String>) -> BTreeMap<String, Vec<f64>> {
    read(k3c_data::light::FILE)
        .ok()
        .and_then(|raw| String::from_utf8(raw).ok())
        .and_then(|raw| k3c_data::light::load(&raw).ok())
        .map(|l| l.torches)
        .unwrap_or_default()
}

impl MixingFile {
    /// Die geprüften Stellwerte von Umgebung und Musikwechseln; beide Abschnitte sind Pflicht.
    fn tuning(&self) -> Result<(Landscape, Times), String> {
        let missing = |name: &str| format!("❌ data/sounds.json › mischung: Abschnitt {name} fehlt");
        let l = self.landscape.ok_or_else(|| missing("landschaft"))?;
        let t = self.times.ok_or_else(|| missing("uebergaenge"))?;
        l.check()?;
        t.check()?;
        Ok((l, t))
    }

    /// Die Räume in der Reihenfolge der Ebenen; ohne den Abschnitt gibt es keinen Hall, mit ihm braucht jede Ebene ihren Raum.
    fn echoes(&self) -> Result<Vec<Echoes>, String> {
        if self.rooms.is_empty() {
            return Ok(Vec::new());
        }
        let room = |biome: &str| {
            let missing = || format!("❌ data/sounds.json › mischung › raeume: {biome} fehlt");
            let e = self.rooms.get(biome).ok_or_else(missing)?;
            e.check(biome).map(|()| *e)
        };
        LEVELS.iter().map(|l| room(l.biome)).collect()
    }
}

/// Baut das Register aus den Inhalten von sounds.json und monarch.json.
pub fn parse_register(sounds: &[u8], monarch: &[u8]) -> Result<Register, String> {
    let sf: SoundsFile = serde_json::from_slice(sounds).map_err(|e| format!("❌ data/sounds.json: {e}"))?;
    let mf: MonarchFile = serde_json::from_slice(monarch).map_err(|e| format!("❌ data/monarch.json: {e}"))?;
    let (mut mix, mut landscape, mut times) = (DEFAULT_MIXING, None, Times::default());
    if let Some(m) = &sf.mix {
        mix = m.parse()?;
        let (l, t) = m.tuning()?;
        (landscape, times) = (Some(l), t);
    }
    let fight = sf.mix.as_ref().and_then(|m| m.fight);
    if let Some(k) = &fight {
        k.check()?;
    }
    let rooms = sf.mix.as_ref().map_or(Ok(Vec::new()), MixingFile::echoes)?;
    let mut r = Register {
        mix,
        landscape,
        fight,
        omen: sf.mix.as_ref().and_then(|m| m.omen),
        rooms,
        times,
        skills: mf.skills,
        ..Register::default()
    };
    for s in sf.slots.iter().filter(|s| s.kind == "sound") {
        match s.bus.as_str() {
            "sfx" => {
                if let Some(w) = s.choices.iter().find(|w| w.sprite.is_empty() && !w.file.is_empty()) {
                    r.effects.insert(s.id.clone(), w.file.clone());
                }
            }
            "music" => {
                if let Some(w) = s.choices.first().filter(|w| !w.file.is_empty()) {
                    r.music.insert(s.id.clone(), w.file.clone());
                }
            }
            "ambient" => {
                if let Some(w) = s.choices.first().filter(|w| !w.file.is_empty()) {
                    r.ambient.insert(s.id.clone(), w.file.clone());
                }
            }
            _ => {}
        }
    }
    Ok(r)
}
