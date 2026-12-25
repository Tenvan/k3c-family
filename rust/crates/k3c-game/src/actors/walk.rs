//! Vier Bewegungen der gemalten Leute (B-1420): stehen, gehen (ohne Aufgabe), schnell gehen (mit Ziel oder Aufgabe) und laufen
//! (Feind in der Nähe oder auf der Flucht). Gewählt wird nur das Bild, die Simulation bleibt unberührt.
//!
//! Der stehende Fuß bleibt auf seiner Stelle in der Welt: Die Lage im Umlauf folgt dem gezeichneten Weg, zwischen zwei gemalten
//! Bildern schert nur der Oberkörper (`Figure::slip`), beim Wechsel der Gangart rechnet `Actors::land` die Lage auf denselben Fuß
//! um, und beim Anhalten geht die Figur ihren Schritt zu Ende (`halt.rs`). Dessen Weg bleibt als `lead` neben dem Welt-x stehen
//! und schwindet beim nächsten Gehen.

use k3c_sim::state::{Troop, World as SimWorld};
use k3c_sim::unit::flee::NEAR_REST;

use super::Actors;
use super::anim::{ANIM_IDLE, ANIM_RUN, MOVING_EPS, Want};
use super::catalog::UNIT_PX;
use super::figures::{Figure, on_tower};
use super::footing::{Foot, Gait, nearest};
use super::halt::{Fade, Halt};
use super::painted::JUMP;
use crate::art::Clip;

/// Gehen und schnelles Gehen (Namen in `tools/paint`); gelaufen wird mit `ANIM_RUN`.
pub const STROLL: &str = "gang";
pub const BRISK: &str = "eilig";
/// Ersatz für fehlende Blätter: `eilig` nimmt `lauf`, `gang` nimmt `eilig`, dann `lauf`.
const GAITS: [&str; 3] = [STROLL, BRISK, ANIM_RUN];
/// Ein Feind ist nah in der Hörweite der Bauern (`fetchEnemyDistance`; ohne Wertesatz `NEAR`) und bleibt es bis so viel weiter.
const NEAR: f64 = 8.0;
/// Unter diesem Anteil des vollen Tempos geht eine Figur gemächlich; erst nach so vielen Sekunden wechselt sie das Tempo im Bild.
const SLOW: f64 = 0.75;
const SURE: f64 = 0.2;
/// So weit bewegt sich eine gehende Figur je Takt mindestens (Units). Losgehen braucht mehr, damit kein Schubsen zum Schritt wird.
const GO_ON: f64 = 0.1 / UNIT_PX;
const SET_OFF: f64 = 0.5 * MOVING_EPS;
/// So weit darf der Körper beim Wechsel der Gangart höchstens springen (unter einem Bildpunkt).
const SHIFT: f64 = 0.02;
/// Je Unit Weg holt eine Figur so viele Units Abstand auf.
const CATCH: f64 = 0.3;
/// Höhe des Oberkörpers als Anteil der Figur: Dort gleicht die Scherung den Versatz des Fußes aus.
const CHEST: f64 = 0.72;

/// Was sich eine gehende Figur merkt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Walk {
    /// Zu Fuß unterwegs: Bilder runden zum nächsten, der Oberkörper schert
    on: bool,
    near: bool,
    slow: bool,
    /// Sekunden, in denen das Tempo schon zum anderen Gang passt
    odd: f64,
    /// Zeit der Welt und Welt-x im Takt davor
    time: f64,
    from: f64,
    /// Abstand des Bilds vom Welt-x bei `from`
    pub(super) lead: f64,
    /// Tempo zuletzt (Units je Sekunde)
    pub(super) speed: f64,
    pub(super) halt: Option<Halt>,
    pub(super) fade: Option<Fade>,
    /// Kam aus dem Gehen zum Stehen: Die Ruhe beginnt mit ihrem ersten Bild
    pub(super) fresh: bool,
}

impl Walk {
    /// Abstand des Bilds vom Welt-x, wenn die Figur in der Welt bei `x` ist (ohne Auslaufen).
    fn lead_at(&self, x: f64) -> f64 {
        self.lead.signum() * (self.lead.abs() - CATCH * (x - self.from).abs()).max(0.0)
    }

    /// Abstand des Bilds vom Welt-x samt Auslaufen.
    pub fn shift(&self, x: f64) -> f64 {
        self.lead_at(x) + self.halt.map_or(0.0, |h| h.way * h.done)
    }

    /// Feind in der Nähe, mit Nachlauf: `dist` ist der Abstand zum nächsten, `range` die Hörweite.
    fn scent(&mut self, dist: f64, range: f64) {
        self.near = dist <= if self.near { range + NEAR_REST } else { range };
    }

    /// Merkt sich das Tempo: `slow` = gemächlich (`None` = unbekannt), `idler` = kann bummeln, `going` = war schon unterwegs.
    fn pace(&mut self, slow: Option<bool>, idler: bool, going: bool, step: f64) {
        if !going {
            (self.slow, self.odd) = (idler && slow.unwrap_or(true), 0.0);
        } else if slow.is_none_or(|s| s == self.slow) {
            self.odd = 0.0;
        } else {
            self.odd += step;
            if self.odd >= SURE {
                (self.slow, self.odd) = (!self.slow, 0.0);
            }
        }
    }

    /// Gangart einer Figur, die sich bewegt. Wer langsam ist, läuft auch am Feind nicht: Das wäre Laufen in Zeitlupe.
    fn gait(&self, t: &Troop) -> &'static str {
        if (self.near || t.fleeing) && !self.slow {
            ANIM_RUN
        } else if self.slow && !busy(t) {
            STROLL
        } else {
            BRISK
        }
    }
}

/// Ziel oder Aufgabe: Arbeit, Holen, Tragen, Bauen; bei Bürgern auch Flucht und Schutzplatz (Kämpfer behalten einen alten).
fn busy(t: &Troop) -> bool {
    t.job.is_some() || (t.serving() && (t.fleeing || t.shelter != 0))
}

/// Der Name der Gangart in der Pose, falls die Figur gerade geht.
pub(super) fn gait_of(anim: &str) -> Option<&'static str> {
    GAITS.into_iter().find(|g| *g == anim)
}

impl Figure {
    /// x der Figur im Bild zum Welt-x `x`, ohne Auslaufen und Platz neben der Mitte: Danach geht der Umlauf.
    pub(super) fn trod(&self, x: f64) -> f64 {
        self.stand(x) + self.walk.lead_at(x)
    }

    /// Lage im Umlauf 0 … 1, wenn die Figur im Bild beim Welt-x `x` ist. `phase` gilt für den Takt; Zwischenbilder liegen davor.
    pub(super) fn phase_at(&self, x: f64, stride: f64) -> f64 {
        let way = (self.trod(self.x) - self.trod(x)).abs();
        let back = if way > JUMP { 0.0 } else { way / stride };
        let out = self.walk.halt.map_or(0.0, |h| h.turns * h.done);
        (self.phase - back + out).rem_euclid(1.0)
    }

    /// Bild der Gangart `c` beim Welt-x `x`: zu Fuß das nächste, sonst das begonnene.
    #[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
    pub(super) fn step_of(&self, c: &Clip, x: f64) -> i64 {
        let p = self.phase_at(x, c.stride);
        if self.walk.on {
            nearest(c, p)
        } else {
            (p * c.frames as f64) as i64
        }
    }

    /// Wie weit das gemalte Bild am Boden neben der Figur liegen muss, damit der stehende Fuß genau auf seiner Stelle bleibt.
    #[allow(clippy::cast_precision_loss)]
    pub(super) fn slip(&self, c: &Clip, x: f64) -> f64 {
        if !self.walk.on || c.stride <= 0.0 {
            return 0.0;
        }
        let p = self.phase_at(x, c.stride);
        let off = (p - nearest(c, p) as f64 / c.frames as f64) * c.stride;
        if self.left { off } else { -off }
    }

    /// Scherung, die den Versatz `slip` in Brusthöhe ausgleicht: Punkte nach rechts je Punkt Höhe.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn shear(c: &Clip, slip: f64) -> f32 {
        (-slip * f64::from(c.density) / (CHEST * f64::from(c.foot.1.max(1.0)))) as f32
    }
}

impl Actors {
    /// Merkt sich die lebenden Gegner der Stufe nach x; der Puffer bleibt.
    pub(super) fn scout(&mut self, w: &SimWorld) {
        self.foes.clear();
        self.foes.extend(w.enemies.iter().filter(|e| e.hp > 0.0).map(|e| e.x));
        self.foes.sort_unstable_by(f64::total_cmp);
    }

    /// Abstand zum nächsten lebenden Gegner der Stufe.
    fn foe_distance(&self, x: f64) -> f64 {
        let i = self.foes.partition_point(|f| *f < x);
        let of = |i: Option<usize>| {
            i.and_then(|i| self.foes.get(i))
                .map_or(f64::INFINITY, |f| (f - x).abs())
        };
        of(Some(i)).min(of(i.checked_sub(1)))
    }

    /// Ruft `f` mit der Gangart `anim` der Figur, wenn ihr Blatt da ist und nach dem Weg läuft.
    pub(super) fn with_gait<T>(&self, fg: &Figure, anim: &str, f: impl Fn(&Gait) -> Option<T>) -> Option<T> {
        let l = self.lib.as_ref()?.borrow();
        let (art, id) = (l.painted.as_deref()?, fg.look.asset.as_str());
        let clip = *art.clip(id, anim).filter(|c| c.stride > 0.0 && c.frames > 0)?;
        f(&Gait { art, id, anim, clip })
    }

    /// Stellt Bewegung, Blick und Umlauf der gemalten Truppe `t` ein. `want` und `dir` sind der Wunsch ohne Gangart; `fg.x` ist
    /// noch das Welt-x des Takts davor.
    pub(super) fn walk(&mut self, w: &SimWorld, t: &Troop, fg: &mut Figure, want: Want, dir: i64) {
        #[allow(clippy::float_cmp)]
        if fg.known && self.step <= 0.0 && t.x == fg.x {
            return; // Pause: Die Figur hält nicht an, sie bleibt mitten im Schritt; `x` ändert sich nur durch Laden
        }
        let up = on_tower(w, t);
        let dx = if fg.known { t.x - fg.x } else { 0.0 };
        let leaps = up || !fg.known || dx.abs() > JUMP;
        if leaps {
            (fg.walk.lead, fg.walk.halt, fg.walk.from) = (0.0, None, t.x);
        } else {
            (fg.walk.lead, fg.walk.from) = (fg.walk.lead_at(fg.x), fg.x);
        }
        fg.walk.on = true;
        let was = gait_of(&fg.pose.anim);
        self.sense(w, t, fg, dx, was.is_some());
        let enough = if was.is_some() && fg.walk.halt.is_none() {
            GO_ON
        } else {
            SET_OFF
        };
        let calm = dir == 0 && (want.anim == ANIM_IDLE || want.anim == super::painted::SIT);
        let goes = want.anim == ANIM_RUN || (calm && dx.abs() > enough && dx.abs() <= JUMP);
        let left = if goes { dx < 0.0 } else { fg.left };
        let past = self.now - self.step;
        if goes && !want.once {
            fg.halt_here(past);
            self.go(t, fg, was, left);
        } else if want.once || leaps || !self.runs_out(fg) {
            fg.halt_here(past);
            fg.walk.fade = fg.walk.fade.filter(|_| !want.once && !leaps);
            let old = was.filter(|_| !want.once && !leaps).and_then(|_| self.still(fg));
            self.apply(fg, &want);
            let left = if dir == 0 { fg.left } else { dir < 0 };
            if was.is_some() {
                (fg.walk.fade, fg.walk.fresh) = (old.filter(|_| left == fg.left), true);
            }
            fg.left = left;
        }
    }

    /// Nähe der Gegner und Tempo der Figur.
    fn sense(&self, w: &SimWorld, t: &Troop, fg: &mut Figure, dx: f64, going: bool) {
        let troops = w.vals.as_ref().map(|v| &v.troops);
        let of = |kind: &str| troops.and_then(|m| m.get(kind));
        let range = of("peasant").map_or(NEAR, |d| d.fetch_enemy_distance);
        if t.serving() && w.vals.as_ref().is_some_and(|v| v.native_rules) {
            fg.walk.near = t.near_foe; // die Simulation wechselt damit das Tempo (`unit::flee`)
        } else {
            fg.walk.scent(self.foe_distance(t.x), range);
        }
        let kind = t.data_kind();
        let secs = w.time - std::mem::replace(&mut fg.walk.time, w.time);
        let full = of(kind).map_or(0.0, |d| d.speed * w.weather_speed) * secs;
        let slow = (fg.known && full > 0.0).then(|| dx.abs() < SLOW * full);
        let idler = kind == "peasant" || kind == "vagrant";
        fg.walk.pace(slow, idler, going, self.step);
        if (t.fleeing || t.near_foe) && slow == Some(false) {
            (fg.walk.slow, fg.walk.odd) = (false, 0.0); // wer davonläuft, wartet nicht auf `SURE`
        }
    }

    /// Nächster Schritt: wählt die Gangart und setzt den Umlauf fort, beim Wechsel und beim Umdrehen auf demselben Fuß.
    fn go(&mut self, t: &Troop, fg: &mut Figure, was: Option<&'static str>, left: bool) {
        let wish = fg.walk.gait(t);
        let i = GAITS.iter().position(|g| *g == wish).unwrap_or(0);
        let found = GAITS[i..].iter().find(|g| self.has_clip(&fg.look.asset, g));
        let gait = found.copied().unwrap_or(ANIM_RUN);
        let turned = left != fg.left;
        let old = if turned || was.is_some() { None } else { self.still(fg) };
        fg.left = left;
        if let Some(from) = was {
            if (turned || from != gait) && !self.change(fg, from, gait, turned) && turned {
                self.change(fg, from, from, turned);
            }
        } else {
            self.enter(fg, gait);
            if fg.pose.anim != gait {
                return; // ein Schlag läuft noch
            }
            if let Some(p) = self.with_gait(fg, gait, |g| g.passing()) {
                // Losgehen aus dem Stand: ein Fuß steht, der andere schwingt daran vorbei; im Trupp nicht im Gleichschritt
                let other = if t.id % 2 == 0 { 0.0 } else { 0.5 };
                fg.phase = (p + other + 0.03 * (fg.shift - 0.9)).rem_euclid(1.0);
            }
            (fg.walk.fade, fg.walk.fresh, fg.walk.speed) = (old, false, 0.0);
        }
        self.stride(fg, t.x);
        let dx = (t.x - fg.x).abs();
        if self.step > 0.0 {
            // Der letzte Takt vor dem Ziel ist oft kürzer: Das Auslaufen nimmt das Tempo davor
            fg.walk.speed = (dx / self.step).max(0.5 * fg.walk.speed);
        }
    }

    /// Stellt die Gangart `gait` als Pose ein.
    fn enter(&mut self, fg: &mut Figure, gait: &str) {
        let want = Want {
            anim: gait.to_string(),
            ..Want::default()
        };
        self.apply(fg, &want);
    }

    /// Wechselt von `from` zu `to` und setzt den Umlauf so, dass der stehende Fuß auf seiner Stelle bleibt. Müsste der Körper dafür
    /// springen, bleibt es vorerst bei `from` (`false`). Beim Umdrehen darf er nach vorn rücken.
    pub(super) fn change(&mut self, fg: &mut Figure, from: &str, to: &str, turned: bool) -> bool {
        let foot = self.with_gait(fg, from, |g| g.planted(fg.phase, turned));
        let spot = foot.and_then(|foot: Foot| {
            let (phase, at) = self.with_gait(fg, to, |g| g.landing(foot))?;
            Some((phase, foot.1.map_or(0.0, |x| x - at)))
        });
        if let Some((phase, gap)) = spot {
            if gap < -SHIFT || (gap > SHIFT && !turned) {
                return false;
            }
            fg.phase = phase;
            fg.walk.lead += if fg.left { -gap } else { gap };
        }
        self.enter(fg, to);
        true
    }
}

#[cfg(test)]
#[path = "walk_tests.rs"]
pub(super) mod walk_tests;

#[cfg(test)]
#[path = "walk_flee_tests.rs"]
mod walk_flee_tests;
