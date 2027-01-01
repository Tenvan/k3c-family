//! Gegenden einer gemalten Ebene (`regions` in `data/painted/<ebene>.json`, B-1393): Jede hat eigene Zeilen (Feld `regions` der
//! Zeile) und eine eigene Lichtstimmung über den Farbtafeln. Wo welche liegt, legt das Spiel je Welt fest.

use serde::Deserialize;

use crate::painted_rows::{Kind, Row};
use crate::painted_tones::{Palette, Rgb};

/// So viele Gegenden kennt eine Ebene höchstens (Bits von [`Row::mask`]).
const MOST: usize = 16;
/// Schneller als mit diesem Anteil der Kamerafahrt läuft kein Panorama einer Gegend: Beim Überblenden sähe man es doppelt.
pub const BACKDROP: f32 = 0.4;
/// Farbreihen der Ferne, der Spielebene und des Laubs (`cloth` tragen Blüten); `castle` und `front` behalten ihre Farbe überall.
const FAR: [usize; 6] = [0, 1, 2, 3, 4, 5];
const NEAR: [usize; 6] = [7, 8, 9, 10, 11, 12];
const CROWN: [usize; 2] = [6, 13];
/// So viel ihrer Farbe behalten Kronen und Büsche bei Nacht.
const NIGHT_HUE: f32 = 0.25;

/// Lichtstimmung: Faktoren je Farbkanal über der Farbtafel der Stunde.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Mood {
    /// Himmel oder Grund hinter allem, Farbreihen der Ferne, Farbreihen und Umgebungslicht der Spielebene.
    pub sky: Rgb,
    pub far: Rgb,
    pub near: Rgb,
    /// Laub und Blüten der Bäume.
    pub crown: Rgb,
    /// Dunst, Licht der Quelle samt Strahlen, Wasser.
    pub air: Rgb,
    pub light: Rgb,
    pub water: Rgb,
    /// Dichte des Nebels und Stärke der Quelle.
    pub fog: f32,
    pub source: f32,
}

impl Default for Mood {
    fn default() -> Mood {
        let one = [1.0; 3];
        Mood {
            sky: one,
            far: one,
            near: one,
            crown: one,
            air: one,
            light: one,
            water: one,
            fog: 1.0,
            source: 1.0,
        }
    }
}

/// Eine Gegend.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Region {
    pub name: String,
    #[serde(default)]
    pub mood: Mood,
    /// Liegt immer um die Siedlung und am Weg dorthin; höchstens eine je Tabelle.
    #[serde(default)]
    pub home: bool,
}

impl Mood {
    /// Mischt zwei Stimmungen, `t` = Anteil von `o`.
    pub fn mix(&self, o: &Mood, t: f32) -> Mood {
        let k = |a: f32, b: f32| a + (b - a) * t;
        let c = |a: Rgb, b: Rgb| [0, 1, 2].map(|i| k(a[i], b[i]));
        Mood {
            sky: c(self.sky, o.sky),
            far: c(self.far, o.far),
            near: c(self.near, o.near),
            crown: c(self.crown, o.crown),
            air: c(self.air, o.air),
            light: c(self.light, o.light),
            water: c(self.water, o.water),
            fog: k(self.fog, o.fog),
            source: k(self.source, o.source),
        }
    }

    /// Dieselbe Stimmung zur Nacht (`night` = 1): Buntes Laub leuchtet dann nicht, es behält nur einen Hauch seiner Farbe und wird
    /// nie heller als das Laub der Nachttafel. Sonst verriete ein Busch, wer sich darin versteckt.
    pub fn after_dark(&self, night: f32) -> Mood {
        let most = self.crown.iter().copied().fold(f32::MIN_POSITIVE, f32::max);
        let dark = self
            .crown
            .map(|c| (1.0 - NIGHT_HUE + NIGHT_HUE * c / most) * most.min(1.0));
        Mood {
            crown: [0, 1, 2].map(|i| self.crown[i] + (dark[i] - self.crown[i]) * night),
            ..*self
        }
    }

    /// Legt die Stimmung über eine Farbtafel.
    pub fn grade(&self, p: &mut Palette) {
        fn dye(c: &mut Rgb, by: Rgb) {
            *c = [0, 1, 2].map(|i| (c[i] * by[i]).min(1.0));
        }
        p.sky.iter_mut().for_each(|(c, _)| dye(c, self.sky));
        for (rows, by) in [(&FAR[..], self.far), (&NEAR[..], self.near), (&CROWN[..], self.crown)] {
            for r in rows {
                p.ramps[*r].iter_mut().for_each(|c| dye(c, by));
            }
        }
        dye(&mut p.above, self.near);
        dye(&mut p.below, self.near);
        dye(&mut p.haze, self.air);
        for c in [
            &mut p.haze_light,
            &mut p.key,
            &mut p.ray,
            &mut p.source.1,
            &mut p.source.2,
        ] {
            dye(c, self.light);
        }
        dye(&mut p.water, self.water);
        p.k.fog *= self.fog;
    }
}

/// Prüft die Gegenden einer Ebene: Namen einmalig, Zahlen brauchbar.
pub(crate) fn check(regions: &[Region]) -> Result<(), String> {
    if regions.len() == 1 || regions.len() > MOST {
        return Err(format!("regions: keine oder 2 bis {MOST} Gegenden"));
    }
    if regions.iter().filter(|r| r.home).count() > 1 {
        return Err("regions: home steht bei mehr als einer Gegend".to_string());
    }
    for (i, r) in regions.iter().enumerate() {
        if r.name.is_empty() || regions[..i].iter().any(|o| o.name == r.name) {
            return Err(format!("regions[{i}].name: fehlt oder doppelt"));
        }
        let m = &r.mood;
        let all = [
            m.sky,
            m.far,
            m.near,
            m.crown,
            m.air,
            m.light,
            m.water,
            [m.fog, m.source, 1.0],
        ];
        if all.iter().flatten().any(|v| !(0.0..=4.0).contains(v)) {
            return Err(format!("regions[{i}].mood: Faktoren liegen zwischen 0 und 4"));
        }
    }
    Ok(())
}

/// Trägt in jede Zeile ein, in welchen Gegenden sie gilt; `name` ist der Ort der Liste in der Datei.
pub(crate) fn assign(name: &str, rows: &mut [Row], regions: &[Region]) -> Result<(), String> {
    for (i, r) in rows.iter_mut().enumerate() {
        for n in &r.regions {
            let at = regions.iter().position(|o| o.name == *n);
            let at = at.ok_or_else(|| format!("{name}[{i}].regions: {n:?} gibt es in regions nicht"))?;
            r.mask |= 1 << at;
        }
        if r.mask != 0 && r.kind == Kind::Strip && r.scroll > BACKDROP {
            return Err(format!(
                "{name}[{i}].regions: ein Panorama einer Gegend läuft höchstens mit scroll {BACKDROP}"
            ));
        }
    }
    Ok(())
}

#[cfg(test)]
#[path = "painted_regions_tests.rs"]
mod painted_regions_tests;
