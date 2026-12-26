//! B-1462: Kleine Einlagen in der Kulisse hinter dem Menü. Die Szene läuft weiter; nach einer Ruhe tritt ein Trupp auf,
//! spielt seine Nummer und geht wieder ab. Alles wird je Takt gestellt, die Figuren sind die des Spiels.

use k3c_sim::crown::{CROWN_ENEMY, CROWN_GROUND, drop_crown};
use k3c_sim::state::PlayerCommand;

use super::set::Set;

/// Ruhe zwischen zwei Einlagen in Takten.
pub const PAUSE: i64 = 210;
/// Dauer der Einlagen: Kronenklau, Polonaise, Angsthase.
pub const LENGTH: [i64; 3] = [450, 420, 390];
/// Abstand der Kolonne in Takten.
const LAG: i64 = 9;
/// Ränder, hinter denen niemand zu sehen ist, ab der Burg.
const LEFT: f64 = -46.0;
const RIGHT: f64 = 34.0;
/// Ab hier geht der Trupp nach rechts ab (Takte vor Schluss).
const LEAVE: i64 = 100;

/// Eine laufende Einlage mit den Figuren, die nur ihretwegen da sind.
pub struct Gag {
    which: usize,
    pub t: i64,
    mob: Vec<i64>,
    foes: Vec<i64>,
}

/// Gerade Strecke von `a` nach `b` zwischen den Takten `from` und `to`.
fn way(t: i64, from: i64, to: i64, a: f64, b: f64) -> f64 {
    let k = ((t - from) as f64 / (to - from).max(1) as f64).clamp(0.0, 1.0);
    a + (b - a) * k
}

impl Gag {
    pub fn new(which: usize, set: &mut Set) -> Gag {
        let which = which % LENGTH.len();
        let (mob, foes) = match which {
            0 => (6, 2),
            1 => (8, 0),
            _ => (6, 1),
        };
        let hub = set.hub();
        let troops = set.world().troops.len();
        let enemies = set.world().enemies.len();
        set.folk("peasant", &vec![hub + RIGHT; mob]);
        set.foes("greed", &vec![hub + RIGHT + 4.0; foes]);
        let w = set.world();
        Gag {
            which,
            t: 0,
            mob: w.troops.iter().skip(troops).map(|t| t.id).collect(),
            foes: w.enemies.iter().skip(enemies).map(|e| e.id).collect(),
        }
    }

    pub fn done(&self) -> bool {
        self.t >= LENGTH[self.which]
    }

    /// Ein Takt: stellt Trupp, Gegner und Krone und liefert den Befehl an den König.
    pub fn play(&mut self, set: &mut Set) -> PlayerCommand {
        let hub = set.hub();
        let t = self.t;
        self.t += 1;
        match self.which {
            0 => self.crown_chase(set, hub, t),
            1 => self.polonaise(set, hub, t),
            _ => self.coward(set, hub, t),
        }
    }

    /// Räumt die Gäste weg und gibt dem König seine Krone.
    pub fn end(&self, set: &mut Set) {
        let w = set.world();
        w.troops.retain(|t| !self.mob.contains(&t.id));
        w.enemies.retain(|e| !self.foes.contains(&e.id));
        if let Some(p) = w.players.first_mut() {
            p.crown = None;
        }
    }

    fn troop(set: &mut Set, id: i64, x: f64) {
        if let Some(t) = set.world().troop_mut(id) {
            (t.x, t.target_x) = (x, x);
        }
    }

    fn foe(&self, set: &mut Set, i: usize, x: f64) {
        let Some(&id) = self.foes.get(i) else { return };
        if let Some(e) = set.world().enemies.iter_mut().find(|e| e.id == id) {
            (e.x, e.hp) = (x, e.max_hp);
        }
    }

    /// Der König reitet auf `x` zu.
    fn king_to(set: &mut Set, x: f64, pace: f64) -> PlayerCommand {
        let dx = x - set.king_x();
        PlayerCommand {
            move_x: if dx.abs() < 0.4 { 0.0 } else { dx.signum() * pace },
            ..PlayerCommand::default()
        }
    }

    /// Die Kolonne läuft dem Weg `path` mit Abstand nach und geht am Ende nach rechts ab.
    fn follow(&self, set: &mut Set, hub: f64, t: i64, path: impl Fn(i64) -> f64) {
        let leave = LENGTH[self.which] - LEAVE;
        for (i, &id) in self.mob.iter().enumerate() {
            let lag = LAG * (i as i64 + 1);
            let x = if t < leave {
                path(t - lag)
            } else {
                way(t, leave, leave + LEAVE - 10, path(leave - lag), hub + RIGHT)
            };
            Self::troop(set, id, x);
        }
    }

    /// Setzt die Krone je Takt: am Boden oder bei dem Gierling, der gerade an der Reihe ist; liefert, wo sie lag.
    fn hand_crown(&self, set: &mut Set, t: i64) -> Option<f64> {
        let lying = set.world().players.first().and_then(|p| p.crown.as_ref()).map(|c| c.x);
        let (first, second) = (self.foes.first().copied(), self.foes.get(1).copied());
        let holder = match t {
            110..=229 => first,
            230..=319 => second,
            _ => None,
        };
        // Wer die Krone hat, bestimmt die Bühne; der andere trägt keine
        let w = set.world();
        if let Some(p) = w.players.first_mut()
            && let Some(crown) = p.crown.as_mut()
            && t >= 110
        {
            crown.carrier = holder.unwrap_or(0);
            crown.state = if holder.is_some() { CROWN_ENEMY } else { CROWN_GROUND }.into();
            if let Some(e) = w.enemies.iter().find(|e| Some(e.id) == holder) {
                crown.x = e.x;
            }
        }
        let worn = p_crown(set);
        for e in &mut set.world().enemies {
            e.crown = worn.clone().filter(|_| Some(e.id) == holder);
        }
        lying
    }

    /// „König für einen Augenblick“: Die Krone fällt, ein Gierling schnappt sie, alle hinterher; der zweite übernimmt.
    fn crown_chase(&mut self, set: &mut Set, hub: f64, t: i64) -> PlayerCommand {
        let c = hub - 4.0;
        let run = move |t: i64| {
            if t < 0 {
                hub + RIGHT
            } else if t < 90 {
                way(t, 0, 80, hub + RIGHT, c + 9.0)
            } else {
                c + 9.0 * ((t - 90) as f64 / 26.0).cos() * 1.2 - 1.8
            }
        };
        if t == 70 {
            drop_crown(set.world(), 0, "gag");
        }
        let lying = self.hand_crown(set, t);
        let grab = lying.unwrap_or(c);
        let a = match t {
            0..=89 => way(t, 0, 80, hub + RIGHT, c + 9.0),
            90..=109 => way(t, 90, 109, c + 9.0, grab),
            110..=229 => run(t),
            _ => way(t, 230, 300, run(229), hub + RIGHT + 4.0),
        };
        let b = match t {
            0..=169 => hub + LEFT,
            170..=229 => way(t, 170, 229, hub + LEFT, run(230)),
            230..=319 => run(t),
            _ => way(t, 320, 380, run(319), hub + LEFT),
        };
        self.foe(set, 0, a);
        self.foe(set, 1, b);
        self.follow(set, hub, t, |t| {
            if t < 110 {
                way(t, 40, 105, hub + RIGHT, c + 14.0)
            } else {
                run(t.min(319)) + 1.5
            }
        });
        if t >= 340
            && set.king_x() - grab < 0.6
            && let Some(p) = set.world().players.first_mut()
        {
            p.crown = None; // wieder auf dem Kopf
        }
        match t {
            0..=69 => Self::king_to(set, c, 0.6),
            70..=129 => PlayerCommand::default(), // verdutzt
            130..=319 => Self::king_to(set, run(t - LAG * 7), 0.9),
            _ => Self::king_to(set, lying.unwrap_or(hub - 6.0), 0.5),
        }
    }

    /// Der König will allein ausreiten; das halbe Dorf läuft ihm in einer Schlange nach, jede Kehre mit.
    fn polonaise(&mut self, set: &mut Set, hub: f64, t: i64) -> PlayerCommand {
        let c = hub - 5.0;
        let dance = move |t: i64| {
            if t < 60 {
                way(t, 0, 60, hub + RIGHT, c)
            } else {
                c + 11.0 * ((t - 60) as f64 / 34.0).sin() + 0.5 * ((t - 60) as f64 / 3.5).sin()
            }
        };
        self.follow(set, hub, t, dance);
        if t < 330 {
            Self::king_to(set, dance(t + 14), 0.8)
        } else {
            Self::king_to(set, hub - 6.0, 0.5)
        }
    }

    /// Ein einzelner Gierling: Das ganze Dorf flieht, er guckt, zuckt und geht wieder.
    fn coward(&mut self, set: &mut Set, hub: f64, t: i64) -> PlayerCommand {
        let c = hub - 1.0;
        let look = if (110..230).contains(&t) {
            ((t - 110) as f64 / 7.0).sin() * 0.8
        } else {
            0.0
        };
        let beast = match t {
            0..=109 => way(t, 0, 109, hub + RIGHT, c),
            110..=229 => c + look,
            _ => way(t, 230, 330, c, hub + RIGHT + 4.0),
        };
        self.foe(set, 0, beast);
        let leave = LENGTH[2] - LEAVE;
        for (i, &id) in self.mob.iter().enumerate() {
            let home = hub - 2.0 + 2.2 * i as f64;
            let hide = hub - 19.0 - 1.3 * i as f64;
            let x = match t {
                0..=59 => way(t, 0, 50, hub + RIGHT, home),
                60..=239 => way(t, 60 + 3 * i as i64, 100 + 3 * i as i64, home, hide),
                _ if t < leave => way(t, 240, leave, hide, home - 4.0),
                _ => way(t, leave, leave + LEAVE - 10, home - 4.0, hub + RIGHT),
            };
            Self::troop(set, id, x);
        }
        match t {
            60..=239 => Self::king_to(set, hub - 17.0, 1.0),
            _ => Self::king_to(set, hub - 6.0, 0.45),
        }
    }
}

/// Die Krone des Königs als Abschrift für den Träger.
fn p_crown(set: &mut Set) -> Option<k3c_sim::state::Crown> {
    set.world().players.first().and_then(|p| p.crown.clone())
}

#[cfg(test)]
#[path = "gags_tests.rs"]
mod gags_tests;
