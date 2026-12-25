//! Hauptlicht, Verschattung und Wasser einer gemalten Ebene (`light`, `shade`, `waterLook` in `data/painted/<ebene>.json`).

use serde::Deserialize;

use crate::painted_words::{From, Span, words};

words!(
    /// Woher das Hauptlicht kommt: Sonne und Mond auf Bahnen, ein Loch in der Decke, eine feste ferne Glut oder nichts.
    LightKind, "light.kind",
    "himmel" => Sky, "loch" => Hole, "fern" => Far, "keine" => None
);
words!(
    /// Was das Bild verschattet: Bäume der Simulation, alles außer den Stellen im Licht, oder überall gleich.
    ShadeFrom, "shade.from",
    "trees" => Trees, "openings" => Openings, "even" => Even
);

/// Kürzester Puls in Sekunden: darunter blitzt das Bild öfter als dreimal je Sekunde.
const PULSE_MIN: f32 = 0.34;
/// Löcher liegen weiter auseinander, als ein Bild breit ist, damit die Quelle ungesehen wechselt.
const EVERY_MIN: f32 = 2000.0;

/// Das Hauptlicht.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Light {
    pub kind: LightKind,
    /// Bahnen von Sonne und Mond als [u, x, y] (nur `himmel`).
    pub sun: Vec<[f64; 3]>,
    pub moon: Vec<[f64; 3]>,
    /// Lage im Vorbild mit Kamera auf dem Hub, Anteil der Kamerafahrt, Abstand der Wiederholung (0 = einmal).
    pub x: f32,
    pub y: f32,
    /// Woran `y` hängt: Gehlinie, oder Oberkante der Zelle; dann schrumpft das Bündel im geteilten Bild mit.
    pub from: From,
    pub scroll: f32,
    pub every: f32,
    pub strength: f32,
    /// Puls: Tiefe 0 … 1 und Dauer in Sekunden.
    pub pulse: [f32; 2],
    /// Farbtafel und Nacht folgen der Stunde.
    pub daylight: Option<bool>,
    /// Feste Stärke der Feuer unter Tage.
    pub fire: f32,
}

impl Default for Light {
    fn default() -> Light {
        Light {
            kind: LightKind::None,
            sun: Vec::new(),
            moon: Vec::new(),
            x: 960.0,
            y: 120.0,
            from: From::Walk,
            scroll: 0.0,
            every: 0.0,
            strength: 1.0,
            pulse: [0.0, 1.0],
            daylight: None,
            fire: 1.5,
        }
    }
}

/// Die Verschattung.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Shade {
    pub from: ShadeFrom,
    /// Verschattung weit weg vom Licht.
    pub base: f32,
    /// Auftreffpunkt des Lichts neben der Quelle in Punkten; frei bis zum ersten, voll verschattet ab dem zweiten Halbmesser.
    pub dx: f32,
    pub radius: Span,
    /// Licht im Grund am Auftreffpunkt und weit weg.
    pub glow: Span,
}

impl Default for Shade {
    fn default() -> Shade {
        Shade {
            from: ShadeFrom::Even,
            base: 0.0,
            dx: 0.0,
            radius: Span(450.0, 900.0),
            glow: Span(1.0, 0.3),
        }
    }
}

/// Ob die Zeiten einer Liste aufsteigen (mindestens zwei).
pub(crate) fn rising(l: impl Iterator<Item = f64>) -> bool {
    let v: Vec<f64> = l.collect();
    v.len() >= 2 && v.windows(2).all(|w| w[0] < w[1])
}

impl Light {
    /// Ob Tafel und Nacht der Stunde folgen; ein Himmel tut das immer.
    pub fn by_hour(&self) -> bool {
        self.daylight.unwrap_or(self.kind == LightKind::Sky)
    }

    pub(crate) fn check(&self) -> Result<(), String> {
        let sky = self.kind == LightKind::Sky;
        if self.from == From::Bottom || (self.from == From::Top && (sky || self.y >= 600.0)) {
            return Err("light.from: walk, oder top mit kind loch und fern und y unter 600".to_string());
        }
        for (name, path) in [("sun", &self.sun), ("moon", &self.moon)] {
            if sky && !rising(path.iter().map(|p| p[0])) {
                return Err(format!("light.{name} braucht mindestens zwei aufsteigende Zeiten"));
            }
            if !sky && !path.is_empty() {
                return Err(format!("light.{name} gibt es nur mit kind himmel"));
            }
        }
        if sky && self.daylight == Some(false) {
            return Err("light.daylight: ein Himmel folgt immer der Stunde".to_string());
        }
        if (self.kind == LightKind::Hole || self.every != 0.0) && self.every < EVERY_MIN {
            return Err(format!("light.every braucht mindestens {EVERY_MIN} Punkte"));
        }
        if !(0.0..=1.0).contains(&self.pulse[0]) || self.pulse[1] < PULSE_MIN {
            return Err(format!("light.pulse: Tiefe 0 bis 1, Dauer mindestens {PULSE_MIN} s"));
        }
        Ok(())
    }

    /// Lage der Sonne zur Zeit `u` in Punkten des Vorbilds; `None`, solange sie nicht läuft.
    pub fn sun(&self, u: f64) -> Option<(f64, f64)> {
        on_path(&self.sun, u)
    }

    /// Lage des Mondes; seine Bahn reicht über Mitternacht in den Morgen (u über 4 gilt für u − 4).
    pub fn moon(&self, u: f64) -> Option<(f64, f64)> {
        on_path(&self.moon, u).or_else(|| on_path(&self.moon, u + 4.0))
    }

    /// Wie stark der Puls zur Zeit `clock` gerade ist, 1 − Tiefe … 1.
    #[allow(clippy::cast_possible_truncation)]
    pub fn beat(&self, clock: f64) -> f32 {
        let turn = (clock / f64::from(self.pulse[1])).fract() * std::f64::consts::TAU;
        1.0 - self.pulse[0] * (0.5 - 0.5 * turn.cos()) as f32
    }

    /// Der Puls an einer Stelle, die `away` Wellenlängen rechts vom Anfang liegt: Er kommt dort später an.
    pub fn wave(&self, clock: f64, away: f32) -> f32 {
        self.beat(clock - f64::from(away) * f64::from(self.pulse[1]))
    }
}

/// Wie das Wasser vor der Bühne aussieht (`waterLook`); die Vorgabe ist die Strömung im Wald.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct WaterLook {
    /// 0 = Strömung, 1 = fast ein Spiegel.
    pub calm: f32,
    /// Stärke der vereinzelten Glanzstriche und der Glanzbahn unter der Quelle.
    pub sparkle: f32,
    pub path: f32,
    /// Tropfen von der Decke, die Ringe ziehen (0 = keine).
    pub rings: f32,
    /// Wie klar es ist: 1 = der Grund (`river.under`) scheint ganz durch.
    pub clear: f32,
}

impl Default for WaterLook {
    fn default() -> WaterLook {
        WaterLook {
            calm: 0.0,
            sparkle: 1.0,
            path: 1.0,
            rings: 0.0,
            clear: 0.0,
        }
    }
}

impl WaterLook {
    pub(crate) fn check(&self) -> Result<(), String> {
        let glints = [self.sparkle, self.path];
        if !(0.0..=1.0).contains(&self.calm) || !glints.iter().all(|v| (0.0..=2.0).contains(v)) {
            return Err("waterLook: calm 0 bis 1, sparkle und path 0 bis 2".to_string());
        }
        if ![self.rings, self.clear].iter().all(|v| (0.0..=1.0).contains(v)) {
            return Err("waterLook: rings und clear 0 bis 1".to_string());
        }
        // Beide rechnet der Shader nur für ruhiges Wasser, die Strömung im Wald bleibt davon frei
        if self.calm <= 0.0 && self.rings + self.clear > 0.0 {
            return Err("waterLook: rings und clear brauchen calm über 0".to_string());
        }
        Ok(())
    }
}

impl Shade {
    pub(crate) fn check(&self, light: LightKind) -> Result<(), String> {
        if self.from == ShadeFrom::Openings && !matches!(light, LightKind::Hole | LightKind::Far) {
            return Err("shade.from: openings braucht light.kind loch oder fern".to_string());
        }
        if self.radius.0 < 0.0 || self.radius.1 <= self.radius.0 {
            return Err("shade.radius braucht zwei aufsteigende Halbmesser".to_string());
        }
        Ok(())
    }
}

/// Lage auf einer Bahn (Catmull-Rom, damit die Quelle ohne Knick wandert); `None` außerhalb.
fn on_path(path: &[[f64; 3]], u: f64) -> Option<(f64, f64)> {
    let i = path.windows(2).position(|w| u >= w[0][0] && u <= w[1][0])?;
    let at = |j: usize| path[j.min(path.len() - 1)];
    let (a, b, c, d) = (at(i.saturating_sub(1)), at(i), at(i + 1), at(i + 2));
    let t = (u - b[0]) / (c[0] - b[0]);
    let slope = |p: [f64; 3], q: [f64; 3], k: usize| {
        let du = q[0] - p[0];
        if du > 0.0 { (q[k] - p[k]) / du } else { 0.0 }
    };
    let h = c[0] - b[0];
    let one = |k: usize| {
        let (m0, m1) = (slope(a, c, k) * h, slope(b, d, k) * h);
        let (t2, t3) = (t * t, t * t * t);
        (2.0 * t3 - 3.0 * t2 + 1.0) * b[k] + (t3 - 2.0 * t2 + t) * m0 + (3.0 * t2 - 2.0 * t3) * c[k] + (t3 - t2) * m1
    };
    Some((one(1), one(2)))
}
