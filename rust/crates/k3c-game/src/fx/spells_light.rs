//! Punktlichter der gemalten Zauber: Farbe, Lage, Reichweite und Verlauf ab dem Beginn des Blatts. Reine Tafel samt Rechnung,
//! `spells_draw` setzt sie in die Szene.

use k3c_platform::Rgb;

const FLAME: Rgb = [1.0, 0.54, 0.2];
const BURST: Rgb = [1.0, 0.74, 0.42];
const EMBERS: Rgb = [1.0, 0.35, 0.11];
const EMBER: Rgb = [0.91, 0.6, 0.17];
const WARM: Rgb = [1.0, 0.8, 0.4];
const LEAF: Rgb = [0.73, 0.87, 0.45];
const SILVER: Rgb = [0.78, 0.85, 0.94];
const STEEL: Rgb = [0.6, 0.76, 1.0];
const FROST: Rgb = [0.42, 0.72, 1.0];

/// Verlauf der Stärke über die Zeit.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Course {
    /// Schwillt von … bis an, vergeht von … bis
    Swell([f32; 4]),
    /// Blitzt zur Zeit `.0` auf und verliert je `.1` Sekunden die Hälfte
    Flash(f32, f32),
    /// Feuerschein: steht ab `.0` sofort, verliert je `.1` Sekunden die Hälfte und ist bei `.2` aus
    Fade(f32, f32, f32),
}

/// Ein Punktlicht: Versatz in Blickrichtung und Höhe in Units, Reichweite in Units.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Glow {
    pub tint: Rgb,
    pub side: f32,
    pub up: f32,
    pub reach: f32,
    pub k: f32,
    pub course: Course,
    /// Wandert so weit nach beiden Seiten (0 = steht), in dieser Zeit und mit dieser Hochzahl des Ausrollens
    pub run: (f32, f32, f32),
}

const fn glow(tint: Rgb, (side, up): (f32, f32), reach: f32, k: f32, course: Course) -> Glow {
    Glow {
        tint,
        side,
        up,
        reach,
        k,
        course,
        run: (0.0, 1.0, 1.0),
    }
}

const fn runs(g: Glow, run: (f32, f32, f32)) -> Glow {
    Glow { run, ..g }
}

const fn plate(i: f32) -> Glow {
    glow(STEEL, (i - 2.0, 0.6), 5.0, 0.6, Course::Flash(0.12 + 0.1 * i, 0.12))
}

const FIREBALL: [Glow; 3] = [
    glow(BURST, (0.0, 1.0), 7.8, 1.0, Course::Flash(0.0, 0.05)),
    glow(FLAME, (0.0, 1.0), 12.0, 1.4, Course::Fade(0.0, 0.3, 1.6)),
    glow(EMBERS, (0.0, 0.3), 5.5, 0.6, Course::Fade(0.2, 0.7, 1.8)),
];
const METEOR: [Glow; 2] = [
    glow(FLAME, (0.0, 2.0), 33.0, 1.8, Course::Fade(0.0, 0.55, 1.5)),
    glow(EMBERS, (0.0, 0.4), 9.0, 0.8, Course::Fade(0.2, 0.8, 1.5)),
];
const HEAL_TIME: Course = Course::Swell([0.3, 0.75, 1.2, 1.9]);
const HEAL: [Glow; 2] = [
    glow(EMBER, (0.0, 0.4), 5.5, 0.7, HEAL_TIME),
    glow(LEAF, (0.0, 1.8), 2.6, 0.3, HEAL_TIME),
];
const GROUP: [Glow; 3] = [
    runs(
        glow(WARM, (0.0, 0.5), 4.6, 0.55, Course::Swell([0.0, 0.2, 0.85, 1.35])),
        (9.7, 1.15, 1.9),
    ),
    glow(EMBER, (5.5, 0.5), 6.5, 0.3, Course::Swell([0.4, 0.8, 1.2, 2.0])),
    glow(EMBER, (-5.5, 0.5), 6.5, 0.3, Course::Swell([0.4, 0.8, 1.2, 2.0])),
];
const REVIVE: [Glow; 3] = [
    glow(WARM, (0.0, 0.5), 6.5, 0.45, Course::Swell([0.05, 0.12, 0.75, 1.5])),
    glow(WARM, (0.0, 0.8), 6.5, 0.4, Course::Flash(0.08, 0.2)),
    glow(WARM, (0.0, 6.5), 7.0, 0.3, Course::Swell([0.05, 0.12, 0.75, 1.5])),
];
const STAB: [Glow; 1] = [glow(SILVER, (0.0, 1.3), 6.0, 0.6, Course::Flash(0.2, 0.1))];
const SMOKE: [Glow; 1] = [glow(SILVER, (1.1, 0.6), 5.0, 0.5, Course::Flash(0.0, 0.07))];
const TAUNT: [Glow; 2] = [
    glow(SILVER, (0.0, 0.4), 7.0, 0.6, Course::Flash(0.0, 0.14)),
    runs(
        glow(WARM, (0.0, 0.5), 4.0, 0.7, Course::Swell([0.03, 0.2, 0.5, 0.95])),
        (9.2, 0.62, 2.2),
    ),
];
const BASH: [Glow; 4] = [
    glow(STEEL, (-0.8, 1.4), 3.4, 0.6, Course::Swell([0.0, 0.1, 0.15, 0.4])),
    glow(STEEL, (0.0, 1.4), 8.0, 0.7, Course::Flash(0.15, 0.13)),
    glow(STEEL, (0.0, 1.0), 8.0, 0.2, Course::Fade(0.2, 0.27, 1.2)),
    glow(WARM, (0.2, 0.8), 4.0, 0.4, Course::Swell([0.15, 0.25, 0.5, 1.1])),
];
const PLATES: [Glow; 5] = [plate(0.0), plate(1.0), plate(2.0), plate(3.0), plate(4.0)];
const RIME: [Glow; 2] = [
    glow(FROST, (0.0, 0.6), 4.5, 0.5, Course::Swell([0.0, 0.12, 0.3, 0.7])),
    glow(FROST, (0.0, 1.6), 7.0, 0.3, Course::Flash(0.3, 0.2)),
];
const STAND: [Glow; 1] = [glow([0.8, 0.86, 1.0], (0.0, 3.4), 10.0, 0.7, Course::Flash(0.3, 0.16))];

/// Die Lichter zum Beginn der Wirkung; Dauerzauber leuchten danach ruhig weiter (`spells_draw`).
pub fn glows(skill: &str) -> &'static [Glow] {
    match skill {
        "fireball" => &FIREBALL,
        "meteor" => &METEOR,
        "heal" => &HEAL,
        "groupHeal" => &GROUP,
        "resurrection" => &REVIVE,
        "backstab" => &STAB,
        "smokeBomb" => &SMOKE,
        "taunt" => &TAUNT,
        "shieldBash" => &BASH,
        "ironWall" => &PLATES,
        "iceWall" => &RIME,
        "lastStand" => &STAND,
        _ => &[],
    }
}

/// Weicher Anlauf von 0 auf 1.
pub fn ease(t: f32) -> f32 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

impl Glow {
    /// Stärke zur Zeit `t`; ohne Erlaubnis zum Blitzen schwillt ein Blitz sanft an und bleibt schwach.
    pub fn at(&self, t: f32, bright: bool) -> f32 {
        let k = match self.course {
            Course::Swell([a, b, c, d]) => {
                ease((t - a) / (b - a).max(0.01)) * (1.0 - ease((t - c) / (d - c).max(0.01)))
            }
            Course::Flash(from, _) if t < from => 0.0,
            Course::Flash(from, half) if bright => (-(t - from) / half).exp2(),
            Course::Fade(from, half, end) => {
                let rise = if bright { 0.03 } else { 0.3 };
                ease((t - from) / rise) * (-(t - from).max(0.0) / half).exp2() * (1.0 - ease((t - end + 0.5) / 0.5))
            }
            Course::Flash(from, _) => 0.4 * ease((t - from) / 0.25) * (1.0 - ease((t - from - 0.25) / 0.6)),
        };
        self.k * k
    }

    /// Zeit, zu der das wandernde Licht den Abstand `far` erreicht (Umkehrung von `way`).
    pub fn arrives(&self, far: f32) -> f32 {
        let (long, time, power) = self.run;
        time * (1.0 - (1.0 - (far / long.max(0.1)).clamp(0.0, 1.0)).powf(1.0 / power))
    }

    /// Weg eines wandernden Lichts in Units: vorn schnell, hinten ausrollend wie die Wellen in den Blättern.
    pub fn way(&self, t: f32) -> f32 {
        let (long, time, power) = self.run;
        long * (1.0 - (1.0 - (t / time).clamp(0.0, 1.0)).powf(power))
    }
}
