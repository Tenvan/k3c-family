//! Kamera der gemalten Seekarte (B-1382, NW8.3), 1:1 aus `tools/paint/assets/seachart/layout.ts` (`kameraziel` =
//! `camera_target`, `kameraschritt` = `camera_step`). `ChartCamera` ist die Kamera einer Bildhälfte: eigener Zustand,
//! fester Takt `camera.step`, keine Belegung.

use k3c_data::scenes_sea::CameraRule;

/// Längste Zeit, die `ChartCamera::advance` nach einem Hänger nachholt, in Sekunden.
pub const MAX_LAG: f64 = 0.25;

/// Ziel der Kamera (linker Bildrand in der Karte): Insel bei `x` in die Mitte, an den Enden Halt; passt alles ins Bild
/// der Breite `width`, steht die Karte mittig.
pub fn camera_target([left, right]: [f64; 2], width: f64, x: f64) -> f64 {
    if right - left <= width {
        return (left + right - width) / 2.0;
    }
    (x - width / 2.0).max(left).min(right - width)
}

/// Linker Bildrand `x` und Geschwindigkeit `v`.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Glide {
    pub x: f64,
    pub v: f64,
}

/// Ein Takt der Kamera: gedämpfte Feder ohne Überschwingen, deren Beschleunigung nie über `accel` geht.
pub fn camera_step(rule: &CameraRule, k: Glide, target: f64) -> Glide {
    let w = 4.74 / rule.seconds;
    let far = rule.accel / (w * w);
    let d = (k.x - target).max(-far).min(far);
    let v = k.v + (-w * w * d - 2.0 * w * k.v) * rule.step;
    let x = k.x + v * rule.step;
    if (x - target).abs() < 0.25 && v.abs() < 4.0 {
        Glide { x: target, v: 0.0 }
    } else {
        Glide { x, v }
    }
}

/// Kamera einer Bildhälfte; `rest` ist die noch nicht gerechnete Zeit.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct ChartCamera {
    pub glide: Glide,
    rest: f64,
}

impl ChartCamera {
    /// Stellt die Kamera ohne Fahrt auf `x` (Öffnen der Karte).
    pub fn snap(&mut self, x: f64) {
        *self = ChartCamera {
            glide: Glide { x, v: 0.0 },
            rest: 0.0,
        };
    }

    /// Gleitet `dt` Sekunden in festen Takten auf `target` zu; unabhängig von der Bildrate.
    pub fn advance(&mut self, rule: &CameraRule, target: f64, dt: f64) {
        if rule.step <= 0.0 {
            return;
        }
        self.rest += dt.clamp(0.0, MAX_LAG);
        // Rundung der Summe darf keinen Takt verschlucken
        while self.rest >= rule.step - 1e-9 {
            self.glide = camera_step(rule, self.glide, target);
            self.rest -= rule.step;
        }
    }
}
