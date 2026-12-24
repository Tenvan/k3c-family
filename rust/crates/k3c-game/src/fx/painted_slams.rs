//! Flächenschlag, gemalt (`slams` sagt, wo, wie weit und in welchem Stoff): Der Boden reißt von der Mitte bis genau an den Rand
//! des getroffenen Bereichs auf, Staub rollt nach außen, Brocken fliegen, bleiben kurz liegen und vergehen. Alles ist eine
//! Funktion der Zeit seit dem Schlag. Wo die Blätter der Tiefen fehlen (Wald), dienen bemooste Steine und ein Erdring.

use k3c_platform::{Art, Paint, Rgb};

use super::painted::{Show, light};
use super::painted_leaves::IDLE;
use super::slams::{LIFE, Running, Slam, Stuff};
use crate::art::brush::{Luck, Place, UNIT, WALK, smooth};
use crate::art::{Clip, Painted};

const CRACK: &str = "effekte/schlagriss";
const CHUNKS: &str = "effekte/schlagbrocken";
const STONE: &str = "objekte/felsen-klein";
const DUST: &str = "effekte/schlagstaub";
/// Staub mit Halmen: für den Wald und wo der eigene fehlt.
const GRASS: &str = "effekte/sturz";
/// Gemalte Risse mit ihrem Halbmesser in Units (`SCHLAGRADIEN` in `tools/paint/assets/depths/groundSlam.ts`).
const MADE: [(&str, f32); 2] = [("schmal", 3.0), ("breit", 5.0)];
/// Tempo der Staubwelle und Fall der Brocken, in Units und Sekunden.
const WAVE: f32 = 15.0;
const FALL: f32 = 19.0;
/// Anteil der halben Breite einer Staubwolke, mit dem sie innerhalb des Rands bleibt; außen ist sie nur noch Schleier.
const PUFF: f32 = 0.85;

/// Farbe des Staubs.
const fn dust_of(s: Stuff) -> Rgb {
    match s {
        Stuff::Rock => [0.62, 0.57, 0.53],
        Stuff::Iron => [0.74, 0.55, 0.38],
        Stuff::Crystal => [0.52, 0.62, 0.76],
        Stuff::Moss => [0.95, 0.84, 0.6],
    }
}
/// Licht, das aus aufgerissenem Kristall kommt.
const SHINE: Rgb = [0.4, 0.76, 1.0];

/// Flug eines Brockens: Startstelle, Ziel (Units von der Mitte), Dauer, Größe, Drehung je Sekunde, Bild.
struct Throw {
    from: f32,
    to: f32,
    air: f32,
    size: f32,
    spin: f32,
    frame: i64,
}

impl Throw {
    fn of(s: &Slam, n: i64, count: i64) -> Throw {
        let mut l = luck(s, 71, n);
        let r = s.r as f32;
        // Abwechselnd nach links und rechts, gleichmäßig über die Weite verteilt
        let side = if n % 2 == 0 { 1.0 } else { -1.0 };
        let far = (n as f32 + l.between(0.2, 1.0)) / count as f32;
        let grow = if s.boss { 1.0 } else { 0.62 };
        Throw {
            from: side * r * l.between(0.02, 0.3),
            to: side * (r - 0.35) * (0.2 + 0.8 * far),
            air: l.between(0.42, 0.9) * if s.boss { 1.0 } else { 0.6 },
            size: l.between(0.65, 1.15) * grow,
            spin: side * l.between(2.0, 9.0),
            frame: n + l.between(0.0, 6.0) as i64,
        }
    }

    /// Ort (Units), Höhe (Units) und Neigung nach `t` Sekunden; gelandet bleibt er liegen.
    fn at(&self, t: f32) -> (f32, f32, f32) {
        let u = t.min(self.air);
        let x = self.from + (self.to - self.from) * u / self.air;
        (x, FALL / 2.0 * u * (self.air - u), self.spin * u)
    }
}

fn luck(s: &Slam, seed: u32, n: i64) -> Luck {
    Luck::of(seed, (s.x * 10.0).round() as i64 * 64 + n)
}

/// Blatt und Bewegung der Brocken und ob ihr Fußpunkt unten statt in der Mitte liegt.
fn chunk_clip(art: &Painted, s: Stuff) -> Option<(Clip, f32, bool)> {
    let anim = match s {
        Stuff::Rock => "fels",
        Stuff::Iron => "eisen",
        Stuff::Crystal => "kristall",
        Stuff::Moss => "",
    };
    let own = art.clip(CHUNKS, anim).map(|c| (*c, 1.0, false));
    own.or_else(|| art.clip(STONE, IDLE).map(|c| (*c, 0.5, true)))
}

impl Show<'_> {
    /// Hinter den Figuren: aufgerissener Boden, die hintere Hälfte von Staub und Brocken.
    pub fn slams_behind(&mut self, list: &[Running], calm: bool) {
        for (o, t) in running(list, self.clock) {
            self.gash(&o.slam, t, calm);
            self.dust_wave(&o.slam, t, true);
            self.throws(&o.slam, t, true);
        }
    }

    /// Vor den Figuren: die vordere Hälfte, bei Kristall dazu ein kurzes Licht (nicht bei „Blitze aus“).
    pub fn slams_front(&mut self, list: &[Running], calm: bool) {
        for (o, t) in running(list, self.clock) {
            self.throws(&o.slam, t, false);
            self.dust_wave(&o.slam, t, false);
            if o.slam.stuff == Stuff::Crystal && !calm {
                let k = 0.45 * glow(t);
                self.spell_lamp(self.at(o.slam.x, 0.4), o.slam.r as f32 * 1.2 + 1.0, SHINE, k);
            }
        }
    }

    /// Riss im Boden, genau bis zum Halbmesser des Schlags.
    fn gash(&mut self, s: &Slam, t: f32, calm: bool) {
        let alpha = smooth(LIFE as f32, LIFE as f32 - 0.9, t);
        let r = s.r as f32;
        let made = MADE.iter().find(|m| r < m.1 * 1.3).or(MADE.last());
        let sheet = made.and_then(|(a, m)| Some((*self.art.clip(CRACK, a)?, *m)));
        let Some((c, made)) = sheet else {
            return self.furrow(s.x, s.r, alpha * smooth(0.0, 0.1, t));
        };
        let (i, tf) = (c.once(f64::from(t)), self.spread(&c, s.x, r / made));
        let body = Paint {
            alpha,
            foot: (WALK, 0.3),
            ..Paint::new(Art::Body)
        };
        self.b.dst.paint(Some(c.tex), c.src(i), tf, &body);
        if s.stuff == Stuff::Crystal && c.glow.is_some() {
            let k = if calm {
                0.35 * alpha
            } else {
                0.25 * alpha + 0.85 * glow(t)
            };
            self.b.dst.paint(c.glow, c.src(i), tf, &light(SHINE, k));
        }
    }

    /// Staubwelle: Wolken springen der Reihe nach von der Mitte zum Rand auf.
    fn dust_wave(&mut self, s: &Slam, t: f32, hind: bool) {
        let own = self.art.clip(DUST, IDLE).filter(|_| s.stuff != Stuff::Moss);
        let Some(c) = own.or_else(|| self.art.clip(GRASS, IDLE)).copied() else {
            return;
        };
        let r = s.r as f32;
        let count = (r * if hind { 1.4 } else { 1.0 }).ceil().max(1.0) as i64;
        for n in 0..count * 2 {
            let mut l = luck(s, if hind { 73 } else { 79 }, n);
            let side = if n % 2 == 0 { 1.0 } else { -1.0 };
            let far = ((n / 2) as f32 + l.between(0.3, 1.0)) / count as f32 * r;
            let (size, slow) = (l.between(0.95, 1.4), l.between(0.75, 1.0));
            let age = (t - far / WAVE) * slow;
            let i = c.at(f64::from(age * 0.8));
            if age < 0.0 || i >= c.frames {
                continue;
            }
            // Rollt noch ein Stück weiter, aber nie über den Rand
            let size = size * if s.boss { 1.0 + 0.4 * far / r } else { 0.6 };
            let room = (r - PUFF * c.w / c.density / 2.0 * size).max(0.0);
            let x = (far + 0.7 * (1.0 - (-3.0 * age).exp())).min(room) * side;
            let low = if hind { -5.0 } else { 7.0 };
            let at = Place::new(self.b.v.x(s.x) + x * UNIT, WALK + low)
                .sized(size)
                .flipped(side < 0.0);
            let paint = Paint {
                foot: (WALK, 0.4),
                light: self.dust,
                tint: dust_of(s.stuff),
                alpha: if hind { 0.85 } else { 0.55 },
                ..Paint::new(Art::Body)
            };
            self.b.stamp(&c, i, at, &paint);
        }
    }

    /// Fliegende und liegende Brocken; jeder zweite gehört vor die Figuren.
    fn throws(&mut self, s: &Slam, t: f32, hind: bool) {
        let Some((c, base, stands)) = chunk_clip(self.art, s.stuff) else {
            return;
        };
        let count = if s.boss { (4.0 + 2.4 * s.r) as i64 } else { 6 };
        for n in 0..count {
            // Zwei nach links und rechts gehören zusammen, sonst läge vorn nur eine Seite
            if (n / 2 % 2 == 0) != hind {
                continue;
            }
            let q = Throw::of(s, n, count);
            let (x, up, turn) = q.at(t);
            let gone = smooth(LIFE as f32, LIFE as f32 - 0.5, t);
            let size = q.size * base;
            let lift = if stands {
                0.0
            } else {
                c.h / c.density * UNIT * size * 0.3
            };
            let low = if hind { -4.0 } else { 8.0 };
            let at = Place::new(self.b.v.x(s.x) + x * UNIT, WALK + low - lift - up * UNIT)
                .sized(size)
                .flipped(n % 3 == 0)
                .leaning(turn);
            let body = Paint {
                alpha: gone,
                ..Paint::new(Art::Body)
            };
            self.b.stamp(&c, q.frame % c.frames.max(1), at, &body);
            if let Some(tex) = c.glow {
                self.b.stamp(
                    &Clip { tex, ..c },
                    q.frame % c.frames.max(1),
                    at,
                    &light([1.0; 3], 0.8 * gone),
                );
            }
        }
    }
}

/// Was zur Zeit `clock` zu sehen ist, mit den Sekunden seit dem Schlag. Zwischen zwei Takten läuft die Uhr dem Aufräumen voraus.
fn running(list: &[Running], clock: f64) -> impl Iterator<Item = (&Running, f32)> {
    let live = list.iter().map(move |o| (o, clock - o.at));
    live.filter(|(_, t)| (0.0..LIFE).contains(t))
        .map(|(o, t)| (o, t as f32))
}

/// Aufleuchten nach dem Schlag: weich herauf, langsam zurück, kein Blitz.
fn glow(t: f32) -> f32 {
    smooth(0.0, 0.18, t) * (1.0 - t / 1.3).max(0.0).powi(2)
}

#[cfg(test)]
#[path = "painted_slams_tests.rs"]
mod painted_slams_tests;
