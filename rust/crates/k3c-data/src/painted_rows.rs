//! Zeilen der gemalten Ebenen (`data/painted/<ebene>.json`): was in welcher Folge gezeichnet wird. Jede Zeile nennt ihre
//! Stücke mit vollem Namen (`gruppe/name`), Maße in Punkten des Vorbilds. Fehler nennen Liste, Stelle und Feld.

use serde::Deserialize;
use serde_json::Value;

use crate::painted_tones::Rgb;
use crate::painted_words::hex;
pub use crate::painted_words::{Art, From, Glow, Kind, Ramp, Shine, Span, Stage, Stand, Tint, When};

/// Gehlinie des Vorbilds: Vorgabe für `y`.
const WALK: f32 = 626.0;
/// Tiefer steht kein Ort: Davor liegt der Weg.
const PLACE_LOW: f32 = 640.0;
/// Kürzeste Blende vor der Quelle in Punkten; darunter springt das Stück beim Reiten.
const OPEN_MIN: f32 = 100.0;

/// Mehrere Stücke nebeneinander auf einem Platz.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Group {
    pub count: u32,
    /// Abstand der Stücke, je Stück neu gezogen.
    pub spread: Span,
}

/// Punktlicht an einem Platz der Streuung.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Light {
    #[serde(default)]
    pub dx: f32,
    #[serde(default)]
    pub dy: f32,
    #[serde(deserialize_with = "hex")]
    pub color: Rgb,
    pub radius: f32,
    pub k: f32,
    /// Anteil, um den es flackert.
    #[serde(default)]
    pub flicker: f32,
}

/// Eine Zeile; Felder, die ihre Art nicht braucht, bleiben auf der Vorgabe.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Row {
    pub kind: Kind,
    /// Genau ein Stück oder eine Familie (`<family>-1`, `-2` …).
    pub piece: String,
    pub family: String,
    pub art: Art,
    pub ramp: Option<Ramp>,
    pub haze: f32,
    pub light: Shine,
    pub strength: f32,
    /// Nur `trunk`: Breite des Seitenwechsels unter der Quelle in Punkten; 0 = harte Kante wie an den Stämmen des Walds.
    pub soft: f32,
    pub cover: f32,
    pub alpha: f32,
    pub when: When,
    pub tint: Tint,
    pub glow: Glow,
    /// Lage: x gilt mit Kamera auf dem Hub (`one`), dx, dy ab der Quelle (`light`).
    pub x: f32,
    pub y: Option<Span>,
    pub dx: f32,
    pub dy: f32,
    pub from: From,
    /// Bei `from: top`: höher als dieses y hängt nichts.
    pub limit: Option<f32>,
    /// Anteil der Kamerafahrt (1 = Boden).
    pub scroll: f32,
    /// Panorama: Streckung in der Höhe, Versatz und eigener Lauf in Punkten je Sekunde.
    pub ky: f32,
    pub offset: f32,
    pub speed: f32,
    /// Streuung: Zufallszahl, Abstand und Rand in Punkten.
    pub seed: u32,
    pub step: f32,
    pub margin: Option<f32>,
    pub size: Span,
    pub flip: bool,
    /// Wahrscheinlichkeit im Freien und im Verschatteten.
    pub chance: Span,
    pub over: Option<f32>,
    pub under: Option<f32>,
    pub fade: Option<Span>,
    /// Abstand in Units zu Bauplätzen, Rohstoffen, Portalen, Ausgängen.
    pub clear: f64,
    /// Hält die Sichtlinie zur Quelle frei: Versatz zur Quelle, unsichtbar bis und ganz da ab diesem Abstand in Punkten.
    pub open: Option<[f32; 3]>,
    pub group: Option<Group>,
    /// Wiegen: Neigung, Tempo, Versatz je Punkt.
    pub sway: [f32; 3],
    /// Größe nach dem Platz unter dem Ufer: a + b · k.
    pub fit: Span,
    pub also: Option<Box<Row>>,
    pub lamp: Option<Light>,
    /// Wolken: Lage und gespiegelt.
    pub at: Vec<(f32, f32, bool)>,
    /// Strahlen: Verdunklung dazwischen, Bahnen über das Tal.
    pub dark: f32,
    pub valley: f32,
    /// Bäume der Simulation: Reihe, Höhe der Krone über ihrem Ansatz, Gras am Fuß.
    pub row: Stand,
    pub base: f32,
    pub roots: String,
    /// Nur unter `places`: Schicht der Zeile.
    pub list: Option<Stage>,
    /// Chunk-Art, in der allein die Zeile gilt; leer = überall. Setzt der Leser aus `places`.
    #[serde(skip)]
    pub chunk: String,
    /// Gegenden, in denen die Zeile gilt; leer = überall. `mask` hält sie als Bits in der Folge von `regions` der Ebene.
    pub regions: Vec<String>,
    #[serde(skip)]
    pub mask: u32,
}

impl Default for Row {
    fn default() -> Row {
        Row {
            kind: Kind::Scatter,
            piece: String::new(),
            family: String::new(),
            art: Art::Far,
            ramp: None,
            haze: 0.0,
            light: Shine::Fixed(1.0),
            strength: 1.0,
            soft: 0.0,
            cover: 0.0,
            alpha: 1.0,
            when: When::Always,
            tint: Tint::Fixed([1.0; 3]),
            glow: Glow::Fixed(1.0),
            x: 0.0,
            y: None,
            dx: 0.0,
            dy: 0.0,
            from: From::Walk,
            limit: None,
            scroll: 1.0,
            ky: 1.0,
            offset: 0.0,
            speed: 0.0,
            seed: 0,
            step: 0.0,
            margin: None,
            size: Span(1.0, 1.0),
            flip: true,
            chance: Span(1.0, 1.0),
            over: None,
            under: None,
            fade: None,
            clear: 0.0,
            open: None,
            group: None,
            sway: [0.0; 3],
            fit: Span(1.0, 0.0),
            also: None,
            lamp: None,
            at: Vec::new(),
            dark: 0.0,
            valley: 0.0,
            row: Stand::Deep,
            base: 0.0,
            roots: String::new(),
            list: None,
            chunk: String::new(),
            regions: Vec::new(),
            mask: 0,
        }
    }
}

impl Row {
    /// `y` oder die Vorgabe: Gehlinie, an den Kanten 0.
    pub fn height(&self) -> Span {
        let edge = if self.from == From::Walk { WALK } else { 0.0 };
        self.y.unwrap_or(Span(edge, edge))
    }

    /// Schicht einer Zeile unter `places`.
    pub fn stage(&self) -> Stage {
        self.list.unwrap_or(Stage::Near)
    }

    /// Platz der Farbreihe im Shader; ohne `ramp` die übliche der Malweise.
    pub fn slot(&self) -> u32 {
        let usual = u32::from(self.art == Art::Far);
        let leaf = 6 * u32::from(self.art == Art::Leaf);
        self.ramp.map_or(usual + leaf, |r| r.0)
    }

    /// Prüft, ob die Zeile zu ihrer Art passt; der Fehler nennt das Feld.
    fn check(&self, lamp_only: bool) -> Result<(), String> {
        let (piece, family) = (!self.piece.is_empty(), !self.family.is_empty());
        let named = piece != family;
        let full = |n: &str| n.is_empty() || n.split('/').filter(|p| !p.is_empty()).count() == 2;
        if ![&self.piece, &self.family, &self.roots].into_iter().all(|n| full(n)) {
            return Err("piece, family und roots brauchen den vollen Namen gruppe/name".to_string());
        }
        match self.kind {
            Kind::Depths | Kind::Rays => return Ok(()),
            Kind::Scatter if lamp_only => {
                if self.lamp.is_none() || piece || family {
                    return Err("lamp fehlt, oder piece und family sind zu viel".to_string());
                }
            }
            _ if !named => return Err("genau eins von piece und family".to_string()),
            Kind::Strip | Kind::Sky | Kind::Moon if family => {
                return Err("family: hier geht nur ein einzelnes piece".to_string());
            }
            Kind::Clouds if self.at.is_empty() => return Err("at: keine Wolke".to_string()),
            _ => {}
        }
        if self.kind == Kind::Scatter && self.step < 20.0 {
            return Err("step: mindestens 20 Punkte".to_string());
        }
        if self.lamp.is_some() && (!matches!(self.kind, Kind::Scatter | Kind::Place) || self.scroll != 1.0) {
            return Err("lamp: nur bei scatter und place der Spielebene (scroll 1)".to_string());
        }
        if self
            .open
            .is_some_and(|o| self.kind != Kind::Scatter || o[1] < 0.0 || o[2] < o[1] + OPEN_MIN)
        {
            return Err(format!(
                "open: nur bei scatter, [dx, frei, voll] mit voll mindestens {OPEN_MIN} über frei"
            ));
        }
        self.check_look()?;
        self.also.as_ref().map_or(Ok(()), |a| a.check_second())
    }

    /// Eine Zeile unter `places`: gehört zur Spielebene und liegt hinter dem Weg.
    fn check_place(&self) -> Result<(), String> {
        if !matches!(self.kind, Kind::Place | Kind::Strip | Kind::Scatter) {
            return Err("kind: hier gehen nur place, strip und scatter".to_string());
        }
        if self.scroll != 1.0 || self.speed != 0.0 {
            return Err("scroll und speed: Orte stehen fest auf der Spielebene".to_string());
        }
        if self.from == From::Bottom {
            return Err("from: Orte hängen am Boden (walk) oder an der Decke (top)".to_string());
        }
        if self.from == From::Walk && self.height().1 > PLACE_LOW {
            return Err(format!("y: Orte liegen hinter dem Weg, höchstens {PLACE_LOW}"));
        }
        if self.kind == Kind::Strip && (self.from != From::Walk || self.offset != 0.0 || self.ky != 1.0) {
            return Err("from, offset und ky: eine Strecke liegt auf dem Boden, Kachel an Kachel".to_string());
        }
        Ok(())
    }

    /// Das zweite Stück liegt auf dem Platz des ersten: Es nennt nur ein Bild und seine Malweise.
    fn check_second(&self) -> Result<(), String> {
        if self.piece.split('/').count() != 2 || !self.family.is_empty() {
            return Err("also: genau ein piece mit vollem Namen gruppe/name".to_string());
        }
        self.check_look().map_err(|e| format!("also.{e}"))
    }

    /// Felder, die nur manche Malweise kennt.
    fn check_look(&self) -> Result<(), String> {
        if self.ramp.is_some() && !matches!(self.art, Art::Far | Art::Leaf) {
            return Err("ramp: nur bei art far und leaf".to_string());
        }
        if self.soft < 0.0 || (self.soft > 0.0 && self.art != Art::Trunk) {
            return Err("soft: nur bei art trunk, ab 0 Punkten".to_string());
        }
        Ok(())
    }

    /// Alle Namen der Zeile: einzelne Stücke genau, Familien mit Bindestrich am Ende.
    pub fn names(&self) -> Vec<String> {
        let family = |n: &String| (!n.is_empty()).then(|| format!("{n}-"));
        let own = (!self.piece.is_empty()).then(|| self.piece.clone());
        let mut out: Vec<String> = [own, family(&self.family), family(&self.roots)]
            .into_iter()
            .flatten()
            .collect();
        out.extend(self.also.iter().flat_map(|a| a.names()));
        out
    }
}

/// Liest eine Liste; `name` ist ihr Ort in der Datei.
pub(crate) fn rows(name: &str, raw: Vec<Value>, lamp_only: bool) -> Result<Vec<Row>, String> {
    let one = |(i, v): (usize, Value)| {
        // Lichter ohne Stück sind immer Streuung, alle anderen nennen ihre Art selbst
        if !lamp_only && v.get("kind").is_none() {
            return Err(format!("{name}[{i}].kind fehlt"));
        }
        let row: Row = serde_json::from_value(v).map_err(|e| format!("{name}[{i}].{e}"))?;
        row.check(lamp_only).map_err(|e| format!("{name}[{i}].{e}"))?;
        Ok(row)
    };
    raw.into_iter().enumerate().map(one).collect()
}

/// Liest die Zeilen einer Chunk-Art; `lava` hat eigene Regeln (`world/painted/lava.rs`).
pub(crate) fn place_rows(chunk: &str, raw: Vec<Value>) -> Result<Vec<Row>, String> {
    let name = format!("places.{chunk}");
    let mut out = rows(&name, raw, false)?;
    for (i, r) in out.iter_mut().enumerate().filter(|_| chunk != "lava") {
        r.check_place().map_err(|e| format!("{name}[{i}].{e}"))?;
        chunk.clone_into(&mut r.chunk);
    }
    Ok(out)
}

/// Liest die Zeilen eines Wahrzeichens (B-1394): nur Orte, jede hält Abstand (`clear`).
pub(crate) fn landmark_rows(name: &str, raw: Vec<Value>) -> Result<Vec<Row>, String> {
    let name = format!("landmarks.{name}");
    let out = rows(&name, raw, false)?;
    if out.is_empty() {
        return Err(format!("{name}: die Liste ist leer"));
    }
    for (i, r) in out.iter().enumerate() {
        r.check_place().map_err(|e| format!("{name}[{i}].{e}"))?;
        if r.kind != Kind::Place {
            return Err(format!("{name}[{i}].kind: hier geht nur place"));
        }
    }
    Ok(out)
}
