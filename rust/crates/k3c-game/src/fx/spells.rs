//! Zauber der Klassen in gemalten Stufen: Aus `skillCast` wird ein Ablauf aus Sammeln in der Hand, Flug, Wirkung und
//! Ausklang (Zeiten: `art::spelltime`). Dauerzauber enden, wenn ihre Wirkung in der Welt endet. Hier stehen Rezepte und
//! Zustand, `spells_draw` zeichnet. Fehlt ein Blatt, bleibt der Lichtschein aus `painted_marks::skill`.

use k3c_data::monarch::SkillEffect;
use k3c_sim::state::{Event as SimEvent, Player, World};

use super::effects::{num_of, str_of};
use super::looks::skills;
use super::spells_light::glows;
pub use super::spells_recipes::{Act, BOLTS, Hold, RECIPES, Recipe};
use super::status::{Carrier, Mark, StatusKind};
use crate::art::spelltime::{Blasts, SpellTime, spell_time};
use crate::art::{Clip, Painted};

/// Mindestabstand zweier Einschläge eines Gewitters in Sekunden.
const BOLT_GAP: f64 = 0.8;
/// So lange sieht man einen Einschlag des Gewitters höchstens.
pub const BOLT_SECONDS: f64 = 1.4;
/// Ausklang ohne eigenes Blatt (Gewitterwolke) in Sekunden.
pub const FADE: f64 = 0.8;
/// Die Eisenwand steht so weit vor dem König (Units).
const WALL_AHEAD: f64 = 2.9;
/// So lange lebt ein einmaliger Zauber mindestens: Sein Licht überdauert das Blatt.
const AFTER: f64 = 3.0;
/// Mehr Zauber leben je Stufe nie zugleich; der älteste geht zuerst.
const MANY: usize = 12;

/// Letzter Einschlag eines Gewitters: Beginn, Ort, laufende Nummer.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Bolt {
    pub start: f64,
    pub x: f64,
    pub n: i64,
    /// Bei „Blitze aus“ bleibt nur ein Glimmen am Boden
    pub bright: bool,
}

/// Ein laufender Zauber.
#[derive(Clone, Debug)]
pub struct Cast {
    pub recipe: &'static Recipe,
    pub time: SpellTime,
    /// Kennung des Wirkenden
    pub by: i64,
    pub start: f64,
    /// Zeit der Welt beim Wirken: Was an der Dauer der Fertigkeit hängt, läuft mit der Simulation, auch im Zeitraffer
    world: f64,
    /// Wirkort beim Wirken und woran er hängt
    pub x: f64,
    pub on: Carrier,
    /// Blick zum Ziel: 1 rechts, −1 links
    pub dir: f64,
    pub radius: f64,
    /// Der Schlag darf aufblitzen (höchstens dreimal je Sekunde, nie bei „Blitze aus“)
    pub bright: bool,
    struck: bool,
    /// Ende der Wirkung eines Dauerzaubers
    pub end: Option<f64>,
    pub bolt: Option<Bolt>,
    /// Letzter Treffer auf den Schild
    pub blow: f64,
    shield: f64,
}

impl Cast {
    /// Wirkort im gezeichneten Bild.
    pub fn at(&self, w: &World) -> f64 {
        self.x + self.on.moved(w)
    }

    /// Sekunden seit dem Einschlag bzw. Beginn der Wirkung.
    pub fn since(&self, clock: f64) -> f64 {
        clock - self.start - self.time.hit
    }

    /// Wann der Ausklang beginnt: nie, bevor das Blatt `auf` zu Ende ist.
    pub fn leave(&self, art: &Painted) -> Option<f64> {
        let up = art.clip(self.recipe.sheet, "auf").map_or(0.0, Clip::seconds);
        self.end.map(|e| e.max(self.start + self.time.hit + up))
    }

    /// Sekunden im einmaligen Blatt: Schattenlauf und fliegender Schild liegen vor dem Treffer.
    pub fn sheet_time(&self, clock: f64) -> f64 {
        let lead = match self.recipe.skill {
            "backstab" => 0.2,
            "shieldBash" => 0.15,
            _ => 0.0,
        };
        self.since(clock) + lead
    }

    /// Ob der Zauber zur Zeit `now` ganz vergangen ist.
    fn over(&self, art: &Painted, now: f64) -> bool {
        let long = |a: &str| art.clip(self.recipe.sheet, a).map_or(0.0, Clip::seconds);
        let since = self.since(now);
        match self.recipe.act {
            Act::Bolt | Act::Fall => since > long("einschlag"),
            Act::Once(a) => {
                // Die Kronen des Spotts hängen am Zauber, solange der Bann hält
                let hold = effect(self.recipe.skill).map_or(0.0, |e| e.duration);
                self.sheet_time(now) > long(a).max(AFTER).max(hold)
            }
            Act::Stay(_) => self.leave(art).is_some_and(|e| now > e + long("ab")),
            Act::Storm => self.end.is_some_and(|e| now > e + FADE.max(BOLT_SECONDS)),
        }
    }

    /// Ob die Wirkung in der Welt noch anhält.
    fn holds(&self, w: &World, p: Option<&Player>) -> bool {
        match self.recipe.act {
            Act::Stay(Hold::Shield) => p.is_some_and(|p| p.shield_for > 0.0 && p.shield > 0.0),
            Act::Stay(Hold::LastStand) => p.is_some_and(|p| p.last_stand_for > 0.0),
            Act::Stay(Hold::Time) => w.time < self.world + effect(self.recipe.skill).map_or(0.0, |e| e.duration),
            Act::Storm => w.storms.iter().any(|s| s.left > 0.0 && (s.x - self.x).abs() < 0.1),
            _ => true,
        }
    }
}

fn effect(skill: &str) -> Option<&'static SkillEffect> {
    skills().get(skill).map(|s| &s.effect)
}

/// Die laufenden Zauber einer Stufe.
#[derive(Debug, Default)]
pub struct Spells {
    pub casts: Vec<Cast>,
    /// Was im Bild noch nicht eingeschlagen ist
    blasts: Blasts,
    /// Leben der Truppen im letzten Bild: Wer steigt, den hat die Heilung getroffen
    health: Vec<(i64, f64)>,
    /// Wo im letzten Bild Kronen im Gras lagen: Dort schlägt die Lichtsäule ein
    crowns: Vec<f64>,
}

impl Spells {
    /// Vor den Ereignissen eines Takts: Merkt sich, welche Treffer erst mit dem Einschlag zu sehen sind.
    pub fn prepare<'a>(&mut self, events: impl Iterator<Item = &'a SimEvent>, now: f64) {
        self.blasts.note(events, now);
    }

    /// Sekunden, die ein Treffer oder Tod bei `x` auf den Einschlag wartet.
    pub fn wait(&self, x: f64, now: f64) -> f64 {
        self.blasts.wait(x, 0.0, now)
    }

    /// Beginnt den Zauber eines Ereignisses `skillCast`; `false`, wenn sein Blatt fehlt. `aim` = Ort des letzten Treffers.
    pub fn cast(&mut self, d: &SimEvent, w: &World, art: &Painted, now: f64, aim: Option<f64>) -> bool {
        let Some(recipe) = Recipe::of(&str_of(d, "skill")).filter(|r| r.ready(art)) else {
            return false;
        };
        #[allow(clippy::cast_possible_truncation)]
        let by = num_of(d, "from").0.round() as i64;
        let Some(p) = w.players.iter().find(|p| p.id == by) else {
            return false;
        };
        let (x, on) = self.place(recipe, num_of(d, "x").0, p, w, aim);
        let side = if (x - p.x).abs() > 0.2 {
            x - p.x
        } else {
            p.facing as f64
        };
        let mut c = Cast {
            recipe,
            time: spell_time(recipe.skill),
            by,
            start: now,
            world: w.time,
            x,
            on,
            dir: if side < 0.0 { -1.0 } else { 1.0 },
            radius: num_of(d, "radius").0,
            bright: false,
            struck: false,
            end: None,
            bolt: None,
            blow: f64::NEG_INFINITY,
            shield: p.shield,
        };
        if recipe.act == Act::Stay(Hold::Shield) {
            // Ein laufender Schild weicht nur einem größeren
            if effect(recipe.skill).is_some_and(|e| p.shield <= e.hp) {
                self.end_shields(by, now);
            } else {
                c.end = Some(now);
            }
        }
        if self.casts.len() >= MANY {
            self.casts.remove(0);
        }
        self.casts.push(c);
        true
    }

    /// Wirkort: Schutz und Heilung hängen an ihrer Figur, ein Stich am Opfer, alles andere am Ort des Ereignisses.
    fn place(&self, r: &Recipe, x: f64, p: &Player, w: &World, aim: Option<f64>) -> (f64, Carrier) {
        let king = (p.x, Carrier::Player(p.index, p.x));
        let far = |a: &f64| (a - p.x).abs();
        match (r.act, r.skill) {
            (_, "ironWall") => (p.x + p.facing.signum() as f64 * WALL_AHEAD, king.1),
            (Act::Stay(Hold::Shield | Hold::LastStand), _) => king,
            (_, "shieldBash") => {
                // Der Betäubte steht still, auf ihm zerspringt der Schild
                let near = w.enemies.iter().filter(|e| e.stun > 0.0 && far(&e.x) <= 2.5);
                let foe = near.map(|e| e.x).max_by(|a, b| far(b).total_cmp(&far(a)));
                (foe.unwrap_or(p.x + p.facing.signum() as f64 * 2.0), Carrier::Place)
            }
            (_, "resurrection") => {
                let near = self.crowns.iter().copied().min_by(|a, b| far(a).total_cmp(&far(b)));
                near.map_or(king, |x| (x, Carrier::Place))
            }
            (_, "backstab") => (aim.unwrap_or(p.x + p.facing as f64), Carrier::Place),
            (_, "heal") => {
                let gain = |t: &k3c_sim::state::Troop| {
                    let old = self.health.iter().find(|(id, _)| *id == t.id);
                    old.map_or(0.0, |(_, hp)| t.hp - hp)
                };
                let best = w.troops.iter().filter(|t| gain(t) > 0.0);
                best.max_by(|a, b| gain(a).total_cmp(&gain(b)))
                    .map_or(king, |t| (t.x, Carrier::Troop(t.id, t.x)))
            }
            _ => (x, Carrier::Place),
        }
    }

    fn end_shields(&mut self, by: i64, now: f64) {
        let own = |c: &&mut Cast| c.by == by && c.recipe.act == Act::Stay(Hold::Shield) && c.end.is_none();
        for c in self.casts.iter_mut().filter(own) {
            c.end = Some(now);
        }
    }

    /// Nach den Ereignissen: beendet, was in der Welt vorbei ist. `grant` erlaubt einen Blitz.
    pub fn update(&mut self, w: &World, art: &Painted, now: f64, grant: &dyn Fn() -> bool) {
        let here = |id: i64| w.players.iter().find(|p| p.id == id);
        self.casts
            .retain(|c| now >= c.start && here(c.by).is_some() && !c.over(art, now));
        for c in &mut self.casts {
            let p = here(c.by);
            if c.end.is_none() && !c.holds(w, p) {
                c.end = Some(now);
            }
            if let Some(p) = p.filter(|_| c.recipe.act == Act::Stay(Hold::Shield)) {
                if p.shield < c.shield - 1e-6 && grant() {
                    c.blow = now;
                }
                c.shield = p.shield;
            }
        }
        self.health.clear();
        self.health.extend(w.troops.iter().map(|t| (t.id, t.hp)));
        self.crowns.clear();
        self.crowns
            .extend(w.players.iter().filter_map(|p| p.crown.as_ref()).map(|c| c.x));
    }

    /// Vor den Ereignissen eines Bilds: Einschläge und die Blitze des Gewitters bekommen den erlaubten Blitz zuerst, sonst
    /// nähmen ihnen die Funken der vielen kleinen Treffer jeden Platz. `calm` = „Blitze aus“.
    pub fn flash(&mut self, now: f64, calm: bool, grant: &dyn Fn() -> bool) {
        for c in self.casts.iter_mut().filter(|c| c.since(now) >= 0.0) {
            if !c.struck {
                (c.struck, c.bright) = (true, grant());
            } else if c.recipe.act == Act::Storm
                && c.end.is_none()
                && let Some(b) = next_bolt(c, now)
            {
                let bright = grant();
                if bright || calm {
                    c.bolt = Some(Bolt { bright, ..b });
                }
            }
        }
    }

    /// Nimmt den Marken den Lichtschein, den ein gemalter Zauber ersetzt; der Balken des Schilds bleibt.
    pub fn hush(&self, marks: &mut Vec<Mark>, w: &World) {
        if self.casts.is_empty() {
            return;
        }
        marks.retain(|m| match m.kind {
            StatusKind::LastStand => !self.covers(Act::Stay(Hold::LastStand), m.on, m.x),
            StatusKind::Storm => !self.covers(Act::Storm, m.on, m.x),
            _ => true,
        });
        for m in marks.iter_mut().filter(|m| m.kind == StatusKind::Taunt) {
            m.from = self.called(m.on, w).unwrap_or(m.from);
        }
        for m in marks.iter_mut().filter(|m| m.kind == StatusKind::Shield) {
            if self.covers(Act::Stay(Hold::Shield), m.on, m.x) {
                m.radius = 0.0;
            }
        }
    }

    /// Wann die Welle des Rufs, der den Gegner `on` gebannt hat, ihn erreicht: Dann glimmt seine Krone auf und bleibt.
    fn called(&self, on: Carrier, w: &World) -> Option<f64> {
        let Carrier::Enemy(id, _) = on else {
            return None;
        };
        let e = w.enemies.iter().find(|e| e.id == id)?;
        let own = |c: &&Cast| c.recipe.skill == "taunt" && c.by == e.taunt_id;
        let c = self.casts.iter().rev().find(own)?;
        #[allow(clippy::cast_possible_truncation)]
        let way = glows("taunt").get(1)?.arrives((e.x - c.x).abs() as f32);
        Some(c.start + c.time.hit + f64::from(way))
    }

    /// Ob ein gemalter Dauerzauber dieser Art dort noch wirkt.
    fn covers(&self, act: Act, on: Carrier, x: f64) -> bool {
        self.casts.iter().any(|c| {
            c.recipe.act == act
                && c.end.is_none()
                && match (c.on, on) {
                    (Carrier::Player(a, _), Carrier::Player(b, _)) => a == b,
                    _ => (c.x - x).abs() < 0.1,
                }
        })
    }
}

/// Der nächste Einschlag eines Gewitters, wenn er fällig ist: reihum links, Mitte, rechts mit fester Streuung.
fn next_bolt(c: &Cast, now: f64) -> Option<Bolt> {
    let last = c.bolt.map_or(c.start + c.time.hit, |b| b.start);
    let n = c.bolt.map_or(0, |b| b.n + 1);
    if now - last < if n == 0 { 0.35 } else { BOLT_GAP } {
        return None;
    }
    #[allow(clippy::cast_possible_truncation)]
    let mut luck = crate::art::brush::Luck::of(77, (c.x * 10.0).round() as i64 * 31 + n);
    let side = [0.1, -0.65, 0.6, -0.25, 0.85, -0.9][usize::try_from(n.rem_euclid(6)).unwrap_or(0)];
    let x = c.x + c.radius * (side + f64::from(luck.between(-0.1, 0.1)));
    Some(Bolt {
        start: now,
        x,
        n,
        bright: true,
    })
}

#[cfg(test)]
#[path = "spells_tests.rs"]
mod spells_tests;
