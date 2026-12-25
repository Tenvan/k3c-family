//! Rufe der gemalten Bosse: beim Erscheinen, bei einer neuen Phase und zu ihrer Fähigkeit. Wer Helfer beschwört, holt vorher aus,
//! damit sie auf dem Höhepunkt der Bewegung erscheinen; die Flammenspur erreicht ihn, wenn der Boden zündet. Bodenschlag und
//! Wurf stehen in `windup.rs`. Gelesen wird die Wartezeit der Fähigkeit (`Enemy::aoe_in`). Während des Rufs bleibt ein gehender Boss im Bild stehen und holt den Weg danach auf,
//! sonst rutschten seine Füße.

use std::collections::BTreeMap;

use k3c_sim::state::Enemy;

use super::Actors;
use super::catalog::BossEntry;
use super::figures::Figure;

/// Bewegung des Rufs (Name in `tools/paint`).
pub const CALL: &str = "ruf";
/// Eine Flammenspur legt der Boss jede Sekunde, gerufen wird höchstens so oft (Sekunden).
const TRAIL_GAP: f64 = 6.0;
/// So viel schneller als die Simulation geht er nach dem Ruf, und weiter weg steht er nie (Units).
const CATCH_UP: f64 = 1.6;
const FAR: f64 = 3.0;

/// Fähigkeit eines Bosses (`type` in `data/bosses.json`). Der Splitter-Wurf fehlt: Er ist der Angriff seines Blatts.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Power {
    Summon,
    /// Flächenschlag: beim Miniboss sein Ruf, beim Endboss der Angriff
    Slam,
    Blow,
    Trail,
}

/// Fähigkeiten eines Bosses mit der Lebensschwelle in Prozent, unter der sie gelten (0 = von Anfang an).
pub type Powers = Vec<(f64, Power)>;

/// Die Fähigkeiten aller Bosse; Phasen ohne eigene behalten die davor.
pub fn powers(all: &[BossEntry]) -> BTreeMap<String, Powers> {
    let of = |b: &BossEntry| {
        let own = b.ability.iter().map(|a| (0.0, a, false));
        let phases = b
            .phases
            .iter()
            .filter_map(|p| Some((p.below, p.ability.as_ref()?, true)));
        own.chain(phases)
            .filter_map(|(below, a, end)| Some((below, power(&a.r#type, end)?)))
            .collect()
    };
    all.iter().map(|b| (b.id.clone(), of(b))).collect()
}

/// Ausholzeit der Flammenspur je Boss (s), für den Einstieg in seinen Ruf.
pub fn trail_windups(all: &[BossEntry]) -> BTreeMap<String, f64> {
    let of = |b: &BossEntry| {
        let phases = b.phases.iter().filter_map(|p| p.ability.as_ref());
        let trail = phases.chain(&b.ability).filter(|a| a.r#type == "flameTrail");
        trail.map(|a| a.windup_seconds).fold(0.0, k3c_det::fmax)
    };
    all.iter().map(|b| (b.id.clone(), of(b))).collect()
}

fn power(kind: &str, end: bool) -> Option<Power> {
    Some(match kind {
        "summon" => Power::Summon,
        "flameTrail" => Power::Trail,
        "aoe" if end => Power::Blow,
        "aoe" => Power::Slam,
        _ => return None,
    })
}

/// Die Fähigkeit, die `e` gerade nutzt.
fn active(list: &[(f64, Power)], e: &Enemy) -> Option<Power> {
    let on = |below: f64| below <= 0.0 || 100.0 * e.hp < below * e.max_hp;
    list.iter().rev().find(|(below, _)| on(*below)).map(|(_, p)| *p)
}

/// Was sich die Figur eines Bosses über seine Rufe merkt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Caller {
    /// Wartezeit der Fähigkeit und die Fähigkeit im letzten Takt
    wait: f64,
    power: Option<Power>,
    /// Beginn des letzten Rufs
    last: Option<f64>,
    halt: Option<Halt>,
    /// Restzeit des Ausholens im letzten Takt (`windup.rs`)
    pub(super) windup: Option<f64>,
}

/// Platz, an dem ein Boss beim Ruf stehen bleibt, und sein Welt-x am Ende des Rufs.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Halt {
    at: f64,
    end: Option<f64>,
}

impl Halt {
    /// Wo die Figur im Bild steht, wenn sie in der Welt bei `x` ist; stetig in `x`, darum ruckeln auch Zwischenbilder nicht.
    fn stand(&self, x: f64) -> f64 {
        let p = self.end.map_or(self.at, |end| {
            let dir = (end - self.at).signum();
            let p = self.at + dir * ((x - end) * dir).max(0.0) * CATCH_UP;
            if (x - p) * dir <= 0.0 { x } else { p }
        });
        p.clamp(x - FAR, x + FAR)
    }
}

impl Figure {
    /// x der Figur im Bild zum Welt-x `x` des Frames, ohne ihren Platz im Schwarm.
    pub fn stand(&self, x: f64) -> f64 {
        self.caller.halt.map_or(x, |h| h.stand(x))
    }

    /// x der Figur im Bild samt Auslaufen (walk.rs) und Platz neben der Mitte (Turm, Schwarm).
    pub fn place(&self, x: f64) -> f64 {
        self.stand(x) + self.walk.shift(x) + self.side
    }
}

impl Actors {
    /// Der Ruf, den der gemalte Boss `e` in diesem Takt beginnt: Bewegung und Einstieg in Sekunden. Bosse ohne das Blatt `ruf`
    /// (Wald) bleiben bei ihren Schlägen.
    pub(super) fn call_of(&self, fg: &mut Figure, e: &Enemy) -> Option<(&'static str, f64)> {
        if !e.boss || !self.has_clip(&fg.look.asset, CALL) {
            return None;
        }
        let now = active(self.cat.as_ref()?.powers.get(&e.kind)?, e);
        let before = fg.caller;
        (fg.caller.wait, fg.caller.power) = (e.aoe_in, now);
        if !fg.known {
            fg.x = e.x;
        }
        if !fg.known || before.power != now {
            return self.start(fg, 0.0); // Auftritt oder neue Phase: Er bäumt sich auf
        }
        let power = now?;
        let used = e.aoe_in > before.wait + 1e-6;
        let shout = self.hit(&fg.look.asset, CALL).unwrap_or(0.0);
        let rested = before.last.is_none_or(|t| self.now - t >= TRAIL_GAP);
        match power {
            Power::Summon if before.wait > shout && e.aoe_in <= shout => self.start(fg, shout - e.aoe_in),
            Power::Trail if used && rested => {
                let until = self.cat.as_ref()?.trails.get(&e.kind).copied().unwrap_or(0.0);
                let entry = self.swing_in(fg, CALL, until);
                self.start(fg, entry)
            }
            _ => None,
        }
    }

    /// Die Fähigkeit, die der Boss `e` laut Katalog gerade nutzt.
    pub(super) fn power_of(&self, e: &Enemy) -> Option<Power> {
        active(self.cat.as_ref().filter(|_| e.boss)?.powers.get(&e.kind)?, e)
    }

    /// Beginnt einen Ruf mit dem Einstieg `entry`.
    fn start(&self, fg: &mut Figure, entry: f64) -> Option<(&'static str, f64)> {
        self.stop(fg);
        Some((CALL, entry))
    }

    /// Die Figur bleibt für ihren Ruf stehen, wo sie im Bild zuletzt stand.
    pub(super) fn stop(&self, fg: &mut Figure) {
        let at = fg.stand(fg.x);
        fg.caller.halt = Some(Halt { at, end: None });
        fg.caller.last = Some(self.now);
    }

    /// Ob die Figur gerade ruft; ihre Schläge warten so lange.
    pub(super) fn calling(&self, fg: &Figure) -> bool {
        fg.pose.anim == CALL && fg.pose.running(self.now)
    }

    /// Lässt den Boss nach dem Ruf weitergehen und vergisst den Platz, sobald er aufgeholt hat. Vor `fg.x = x`.
    pub(super) fn move_on(&self, fg: &mut Figure, x: f64) {
        let Some(mut h) = fg.caller.halt else {
            return;
        };
        if h.end.is_none() && !self.calling(fg) {
            h.end = Some(fg.x);
        }
        let even = |x: f64| (h.stand(x) - x).abs() < 1e-9;
        fg.caller.halt = (h.end.is_none() || !even(x) || !even(fg.x)).then_some(h);
    }
}

#[cfg(test)]
#[path = "call_tests.rs"]
mod call_tests;
