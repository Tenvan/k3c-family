//! Zeichnet die laufenden Zauber (`spells`): was deckt, zuerst, darüber das Licht; dazu wandernde Punktlichter, die Boden,
//! Figuren und Wasser färben. Alles folgt aus der Zeit seit dem Ereignis, nichts schaukelt sich je Bild auf.

use std::f32::consts::TAU;

use k3c_platform::{Art, Paint, Rgb};
use k3c_sim::state::World;

use super::painted::{Show, light};
use super::spells::{Act, BOLT_SECONDS, BOLTS, Bolt, Cast, FADE, Hold, Spells};
use super::spells_light::{ease, glows};
use crate::art::Clip;
use crate::art::Monarch;
use crate::art::arms::{TROT_FROM, arms_of, only_arm};
use crate::art::brush::{Luck, Place, UNIT, WALK};
use crate::art::spelltime::gesture_peak;

/// Diese Flammen gehören hinter König und Pferd.
const HIND: Hold = Hold::LastStand;
/// Liegen sie doch davor (kein `Behind` angemeldet), scheinen sie durch.
const VEIL: f32 = 0.6;
/// So viele Punktlichter werfen Zauber je Bildhälfte höchstens.
pub const LAMPS: usize = 6;
/// Hand am Zügel, in Units neben und über dem Fußpunkt des Königs.
const REIN: (f64, f64) = (0.74, 2.5);
/// Lichtfäden, die in die Hand ziehen.
const THREADS: i64 = 12;
/// Der Meteor kommt aus dieser Höhe und so weit von der Seite (Units).
const SKY: (f64, f32) = (9.0, 13.0);
/// Nimmt dem Rauch des Diebs den Stich ins Violette: Das ist die Farbe der Gegner.
const SMOKE: Rgb = [0.7, 0.92, 0.94];
/// Mitte des Körpers in Units, dort trifft ein Geschoss.
const CHEST: f32 = 0.8;

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
impl Show<'_> {
    /// Die Zauber der Stufe vor den Figuren. `behind`: Was hinter den König gehört, hat `spells_behind` schon gezeichnet.
    pub fn spells(&mut self, s: &Spells, w: &World, behind: bool) {
        self.lamps_left = LAMPS;
        for c in &s.casts {
            let t = self.clock - c.start;
            if t < 0.0 {
                continue;
            }
            self.gather(c, w, t);
            match c.recipe.act {
                Act::Bolt | Act::Fall => self.missile(c, w, t),
                Act::Once(anim) => self.once(c, w, anim),
                Act::Stay(HIND) if behind => {}
                Act::Stay(hold) => self.stay(c, w, hold, if hold == HIND { VEIL } else { 1.0 }),
                Act::Storm => self.thunder(c, w),
            }
        }
    }

    /// Was hinter dem König brennt, gezeichnet vor den Figuren.
    pub fn spells_behind(&mut self, s: &Spells, w: &World) {
        self.lamps_left = LAMPS;
        for c in s.casts.iter().filter(|c| c.recipe.act == Act::Stay(HIND)) {
            self.stay(c, w, HIND, 1.0);
        }
    }

    /// Bild `i` eines Zauberblatts: Farbe deckt, Glut wird mit der Stärke `k` addiert.
    fn leaf(&mut self, c: &Cast, anim: &str, i: i64, at: Place, (alpha, k): (f32, f32)) {
        let Some(clip) = self.leaf_of(c.recipe.sheet, anim) else {
            return;
        };
        let body = match c.recipe.skill {
            // Stahl steht in der Welt und nimmt ihr Licht an, alles andere trägt seine Helligkeit selbst
            "ironWall" => Paint {
                alpha,
                light: 1.4,
                foot: (WALK, 0.5),
                ..Paint::new(Art::Body)
            },
            "smokeBomb" | "backstab" => Paint {
                alpha,
                tint: SMOKE,
                ..Paint::new(Art::Color)
            },
            _ => Paint {
                alpha,
                ..Paint::new(Art::Color)
            },
        };
        let ((dark, day), night) = (c.recipe.shine, self.b.dst.sky().map_or(1.0, |s| s.night));
        let k = k * (day + (dark - day) * night);
        self.b.stamp(clip, i, at, &body);
        if let Some(tex) = clip.glow {
            self.b.stamp(&Clip { tex, ..*clip }, i, at, &light([1.0; 3], alpha * k));
        }
    }

    /// Punktlicht eines Zaubers oder brennenden Bodens mit Reichweite `r` in Units; über der Obergrenze der Bildhälfte entfällt es.
    pub(super) fn spell_lamp(&mut self, at: Place, r: f32, tint: Rgb, k: f32) {
        if k > 0.01 && self.lamps_left > 0 && self.lamp(at, r * UNIT, tint, k) {
            self.lamps_left -= 1;
        }
    }

    /// Hand des Wirkenden zur Zeit `t`: der Merkpunkt seiner Geste oder des gehobenen Arms im Ritt; ohne Blatt die Hand am Zügel.
    fn hand(&self, c: &Cast, w: &World, t: f64) -> Place {
        let p = w.players.iter().find(|p| p.id == c.by);
        let (x, dir) = p.map_or((c.x, c.dir), |p| (p.x, if p.facing < 0 { -1.0 } else { 1.0 }));
        let (anim, peak) = gesture_peak(c.recipe.skill);
        let who = Monarch::of(p.map_or(0, |p| p.index), self.queen_first);
        let own = p.and_then(|p| who.sheet(&p.mount));
        let king = own.filter(|r| self.art.clip(r, anim).is_some()).unwrap_or(who.horse());
        let arm = p.is_some_and(only_arm);
        let sheet = if arm { arms_of(king) } else { king };
        let i = self
            .art
            .clip(sheet, anim)
            .map(|g| g.once((peak - c.time.loose).max(0.0) + t));
        let point = i.and_then(|i| {
            let hand = self.art.point(sheet, anim, "hand", i)?;
            if !arm {
                return Some(hand);
            }
            // Das Bild der Gangart kennt nur die Figur; die Schulter wippt um weniger als die Hand breit ist
            let gait = if p.is_some_and(|p| p.vx.abs() >= TROT_FROM) {
                "trab"
            } else {
                "stand"
            };
            Some(self.art.joint(king, (gait, 0), (anim, i))?.map(hand))
        });
        let (side, up) = point.map_or(REIN, |[x, y]| (x, -y));
        self.at(x + dir * side, up as f32)
    }

    /// Sammeln: Lichtfäden ziehen in die Hand, der Kern wächst; nach dem Loslassen verglüht er.
    fn gather(&mut self, c: &Cast, w: &World, t: f64) {
        let loose = c.time.loose.max(0.01);
        let (q, after) = ((t / loose) as f32, ((t - loose) / 0.3) as f32);
        let k = if q < 1.0 { ease(q) } else { 1.0 - ease(after) };
        if k <= 0.0 {
            return;
        }
        let (at, tint) = (self.hand(c, w, t), c.recipe.tint);
        self.halo(at, 0.35 + 0.35 * k, tint, 0.9 * k);
        self.halo(at, 0.22 * k, [1.0, 0.97, 0.9], 0.9 * k);
        self.spell_lamp(at, 4.5, tint, 0.34 * k);
        if q >= 1.0 {
            return;
        }
        for i in 0..THREADS {
            let mut luck = Luck::of(31, i);
            let (a, far, wait) = (luck.between(0.0, TAU), luck.between(0.7, 1.6), luck.between(0.0, 0.45));
            let s = (q - wait) / (1.0 - wait);
            if s <= 0.0 {
                continue;
            }
            let spot = |s: f32| {
                let (r, a) = (far * UNIT * (1.0 - s * s), a + 2.2 * s);
                (at.x + a.cos() * r, at.y + a.sin() * r * 0.8)
            };
            self.streak(spot((s - 0.16).max(0.0)), spot(s), 4.0, tint, 0.9 * (s * 4.0).min(1.0));
        }
    }

    /// Glut der ersten Bilder: Bei „Blitze aus“ oder dicht nach einem anderen Blitz gedämpft.
    fn tame(c: &Cast, since: f64) -> f32 {
        if c.bright {
            1.0
        } else {
            0.4 + 0.6 * ease(since as f32 / 0.35)
        }
    }

    /// Feuerball und Meteor: Flug mit wanderndem Licht, dann der Einschlag.
    fn missile(&mut self, c: &Cast, w: &World, t: f64) {
        let since = c.since(self.clock);
        if since >= 0.0 {
            self.strike(c, "einschlag", self.at(c.at(w), 0.0), since);
            return;
        }
        let fly = c.time.hit - c.time.loose;
        let q = ((t - c.time.loose) / fly.max(0.01)) as f32;
        if q < 0.0 {
            return;
        }
        let goal = self.at(c.x, CHEST);
        let fall = c.recipe.act == Act::Fall;
        let (from, s, rise, anim) = if fall {
            (self.at(c.x - c.dir * SKY.0, SKY.1), q.powf(1.45), 0.0, "brocken")
        } else {
            (self.hand(c, w, c.time.loose), q, 0.7 * UNIT, "kugel")
        };
        let (dx, dy) = (goal.x - from.x, goal.y - from.y);
        let slope = dy - rise * 4.0 * (1.0 - 2.0 * s);
        let left = dx < 0.0;
        let tilt = slope.atan2(dx.abs());
        let size = if fall {
            0.45 + 0.55 * s
        } else {
            (0.55 + 3.0 * q).min(1.0)
        };
        let at = Place::new(from.x + dx * s, from.y + dy * s - rise * 4.0 * s * (1.0 - s));
        let i = self.art.clip(c.recipe.sheet, anim).map_or(0, |a| a.at(t));
        let pose = at.sized(size).flipped(left).leaning(if left { -tilt } else { tilt });
        self.leaf(c, anim, i, pose, ((q * 8.0).min(1.0), 1.0));
        let (reach, k) = if fall {
            (9.0 + 15.0 * s, 0.5 + 1.3 * s)
        } else {
            (8.0, 1.0)
        };
        self.spell_lamp(at, reach, c.recipe.tint, k);
    }

    /// Einschlag eines Geschosses samt seinem Licht.
    fn strike(&mut self, c: &Cast, anim: &str, at: Place, since: f64) {
        let i = self.art.clip(c.recipe.sheet, anim).map(|a| (a.at(since), a.frames));
        if let Some((i, _)) = i.filter(|(i, n)| i < n) {
            self.leaf(c, anim, i, at.flipped(c.dir < 0.0), (1.0, Self::tame(c, since)));
        }
        self.glows(c, at, since as f32);
    }

    /// Einmaliger Ablauf am Wirkort mit den Lichtern seiner Tafel.
    fn once(&mut self, c: &Cast, w: &World, anim: &str) {
        let (at, t) = (self.at(c.at(w), 0.0), c.sheet_time(self.clock));
        let Some(clip) = self.leaf_of(c.recipe.sheet, anim).filter(|_| t >= 0.0) else {
            return;
        };
        let (i, frames) = (clip.at(t), clip.frames);
        let pose = at.flipped(c.dir < 0.0);
        if i < frames {
            self.leaf(c, anim, i, pose, (1.0, Self::tame(c, c.since(self.clock))));
        }
        // Die Rauchkugel blitzt beim Platzen, wenn sie darf
        let spark = self.art.clip(c.recipe.sheet, "blitz").map(|b| (b.at(t), b.frames));
        if let Some((i, _)) = spark.filter(|(i, n)| c.bright && i < n) {
            self.leaf(c, "blitz", i, pose, (1.0, 1.0));
        }
        self.glows(c, at, t as f32);
    }

    /// Die Lichter aus der Tafel des Zaubers, `t` Sekunden nach dem Beginn seines Blatts.
    fn glows(&mut self, c: &Cast, at: Place, t: f32) {
        for g in glows(c.recipe.skill) {
            let k = g.at(t, c.bright);
            let (x, y) = (at.x + c.dir as f32 * g.side * UNIT, at.y - g.up * UNIT);
            if g.run.0 <= 0.0 {
                self.spell_lamp(Place::new(x, y), g.reach, g.tint, k);
                continue;
            }
            // Anfangs liegen beide Hälften übereinander, sonst brennt die Mitte weiß aus
            let way = g.way(t);
            let k = k * (0.35 + 0.65 * ease(way / 3.8));
            for side in [-1.0, 1.0] {
                self.spell_lamp(Place::new(x + side * way * UNIT, y), g.reach, g.tint, k);
            }
        }
    }

    /// Dauerzauber: `auf`, dann `stand` in Schleife, nach dem Ende der Wirkung `ab`.
    fn stay(&mut self, c: &Cast, w: &World, hold: Hold, veil: f32) {
        let since = c.since(self.clock);
        if since < 0.0 {
            return;
        }
        let clip = |a: &str| self.art.clip(c.recipe.sheet, a);
        let up = clip("auf").map_or(0.0, Clip::seconds);
        let gone = c.leave(self.art).map(|e| self.clock - e).filter(|t| *t >= 0.0);
        let (anim, t) = match gone {
            Some(t) => ("ab", t),
            None if since < up => ("auf", since),
            None => ("stand", since - up),
        };
        let Some((i, frames, long)) = clip(anim).map(|a| (a.at(t), a.frames, a.seconds())) else {
            return;
        };
        let at = self.at(c.at(w), 0.0);
        // Weicher Übergang: Der Ausklang beginnt mit seinem eigenen ersten Bild
        let rest = gone.map_or(0.0, |t| 1.0 - ease(t as f32 / 0.2));
        // Ein Treffer lässt den Schild aufleuchten
        let blow = (-6.0 * (self.clock - c.blow).max(0.0) as f32).exp();
        if anim == "stand" || i < frames {
            let k = if anim == "auf" { Self::tame(c, since) } else { 1.0 };
            self.leaf(
                c,
                anim,
                i,
                at.flipped(c.dir < 0.0),
                (veil * (1.0 - rest), k * (1.0 + 0.7 * blow)),
            );
        }
        if rest > 0.0 {
            let i = self.art.clip(c.recipe.sheet, "stand").map_or(0, |a| a.at(since - up));
            self.leaf(c, "stand", i, at.flipped(c.dir < 0.0), (rest, 1.0));
        }
        self.glows(c, at, since as f32);
        let fade = gone.map_or(1.0, |t| 1.0 - ease((t / long.max(0.01)) as f32));
        let breath = 1.0 + 0.07 * (self.clock as f32 * 2.3).sin();
        let k = c.recipe.light.1 * (ease(since as f32 / 0.4) * breath + 0.8 * blow) * fade;
        let high = if hold == Hold::LastStand { 2.0 } else { 1.2 };
        self.spell_lamp(Place::new(at.x, at.y - high * UNIT), c.recipe.light.0, c.recipe.tint, k);
    }

    /// Gewitter: Die Wolke zieht auf, Blitze schlagen in ruhigem Takt ein, am Ende zerreißt sie.
    fn thunder(&mut self, c: &Cast, w: &World) {
        let since = c.since(self.clock);
        let at = self.at(c.at(w), 0.0);
        let gone = c.end.map_or(0.0, |e| (self.clock - e) / FADE);
        let dense = ease(((since + 0.3) / 0.6) as f32) * (1.0 - ease(gone as f32));
        if let Some(b) = c.bolt.filter(|b| self.clock - b.start < BOLT_SECONDS) {
            self.bolt(c, b);
        }
        // Der Regen fällt erst, wenn die Wolke steht
        for (anim, k) in [("wolke", 1.0), ("regen", ease(((since - 0.4) / 0.5) as f32))] {
            let i = self
                .art
                .clip(c.recipe.sheet, anim)
                .map_or(0, |a| a.at(self.clock - c.start));
            self.leaf(c, anim, i, at, (dense * k, 1.0));
        }
        let belly = Place::new(at.x, at.y - 7.5 * UNIT);
        self.spell_lamp(belly, 6.0, c.recipe.tint, 0.22 * dense);
    }

    /// Ein Blitz mit Einschlag; bei „Blitze aus“ glimmt nur der Einschlag.
    fn bolt(&mut self, c: &Cast, b: Bolt) {
        let (t, spot) = (self.clock - b.start, self.at(b.x, 0.0).flipped(b.n % 2 == 1));
        let anim = BOLTS[usize::try_from(b.n.rem_euclid(3)).unwrap_or(0)];
        let dim = 0.35 * ease(t as f32 / 0.2);
        for (a, k) in [
            (anim, f32::from(b.bright)),
            ("einschlag", if b.bright { 1.0 } else { dim }),
        ] {
            let i = self.art.clip(c.recipe.sheet, a).map(|s| (s.at(t), s.frames));
            if let Some((i, _)) = i.filter(|(i, n)| k > 0.0 && i < n) {
                self.leaf(c, a, i, spot, (if b.bright { 1.0 } else { 0.6 }, k));
            }
        }
        if b.bright {
            let k = c.recipe.light.1 * (-5.0 * t as f32).exp();
            self.spell_lamp(Place::new(spot.x, spot.y - UNIT), c.recipe.light.0, c.recipe.tint, k);
            self.spell_lamp(Place::new(spot.x, spot.y - 6.5 * UNIT), 6.0, c.recipe.tint, 0.5 * k);
        }
    }
}

#[cfg(test)]
#[path = "spells_draw_tests.rs"]
mod spells_draw_tests;
