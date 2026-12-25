//! Gemalte Geschosse, Münzen aus dem Geldsack und der Himmels-Effekt des Fests. Pfeile fliegen im Bogen vom Schützen (auch vom
//! Turm) zum Ziel; die Simulation kennt nur x, darum merkt sich [`Flights`], wo ein Geschoss begann.

use k3c_platform::{Art, Paint, Rgb};
use k3c_sim::enemies::waves::target_x;
use k3c_sim::state::{Projectile, World};
use k3c_sim::unit::archer::is_on_tower;

use super::effects::{Effect, UNIT_PX, num_of};
use super::festival::{
    BLOSSOM_ASSET, BLOSSOMS, LANTERN_ASSET, LANTERNS, Sky, TORCH_ASSET, blossom, lantern, sky_of, torch_xs,
};
use super::painted::{GOLD, Show, light, luck_of};
use super::painted_leaves::IDLE;
use crate::art::brush::{Place, UNIT, WALK};
use crate::art::skins::tower_sheet;
use crate::art::{Clip, Painted};
use crate::view::frame::Event;

const COIN: &str = "icons/muenze";
/// Höhe in Units, in der ein Schütze am Boden loslässt.
const HAND: f32 = 1.3;
/// Der Turm und seine Bilder je Ausbaustufe; ihr Merkpunkt `platz` ist der Fußpunkt der Schützen (wie `actors::towers`). Ohne
/// ihn gilt `DECK`.
const STAGES: [&str; 5] = ["stand", "stand.s2", "stand.s3", "stand.s4", "stand.s5"];
const DECK: f32 = 5.5;
/// Weg in Units, den ein Geschoss im Takt seines Abschusses schon geflogen ist, und wie weit es davon abweichen darf.
const FIRST: f64 = 0.83;
const STRAY: f64 = 1.0;
/// Ist das Ziel näher als die Hand, erscheint das Geschoss nach diesem Teil des Wegs.
const NEAR: f32 = 0.6;
/// Höhe, in der Geschosse einschlagen.
const CHEST: f32 = 0.95;
/// Fallbeschleunigung der Münzen in Units je Sekunde².
const FALL: f32 = 17.0;
const OWN: Rgb = [0.86, 0.92, 1.0];
const FOE: Rgb = [1.0, 0.34, 0.62];
/// Splitter des Titanen: das Violett seines Kerns, wie in seiner Hand.
const GEM: Rgb = [0.86, 0.38, 1.0];
/// Art des Feuergeists in den Daten.
const FIRE: &str = "fireSpirit";
/// Der Feuerball des Feuergeists: dunklere Glut und magentafarbener Schweif, damit ihn niemand mit dem des Zauberers verwechselt.
const EMBER: Rgb = [0.8, 0.3, 0.42];
const CURSE: Rgb = [1.0, 0.16, 0.62];
/// Reichweite (Punkte) und Stärke seines Lichts; mehr als `FIRES` leuchten je Bildhälfte nicht.
const FIRE_LAMP: (f32, f32) = (120.0, 0.26);
const FIRES: usize = 2;

/// Beginn eines Flugs: Geschoss, Ort des Schützen und das Bild des Turms, auf dem er steht.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Flight {
    id: i64,
    x: f64,
    tower: Option<&'static str>,
}

/// Die Flüge der Geschosse einer Stufe.
#[derive(Debug, Default)]
pub struct Flights(Vec<Flight>);

/// Lage eines Geschosses: Höhe in Units, Neigung, Flug nach links.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Pose {
    pub up: f32,
    pub lean: f32,
    pub left: bool,
    /// noch in der Hand des Wesens, dessen Blatt es zeigt
    pub held: bool,
}

/// Das Bild des Turms, auf dem der Schütze `from` steht; `None` = am Boden.
fn tower_of(w: &World, from: f64) -> Option<&'static str> {
    #[allow(clippy::cast_precision_loss)]
    let shooter = w.troops.iter().find(|t| t.id as f64 == from)?;
    let site = w.sites.iter().find(|s| Some(s.id) == shooter.tower_id)?;
    let i = usize::try_from(site.level.max(1) - 1).unwrap_or(0);
    is_on_tower(w, shooter).then(|| STAGES.get(i).copied().unwrap_or(STAGES[0]))
}

/// Höhe der Hand am Anfang des Flugs.
fn hand(art: Option<&Painted>, w: &World, tower: Option<&'static str>) -> f32 {
    let deck = |anim| {
        art.and_then(|a| a.point(tower_sheet(w, a), anim, "platz", 0))
            .map_or(DECK, |p| -p[1] as f32)
    };
    HAND + tower.map_or(0.0, deck)
}

/// Flacher Bogen vom Schützen bei `x0` zum Ziel `goal`; das Geschoss ist bei `x` und verlässt die Hand `ahead` vor dem Schützen in
/// der Höhe `h0`.
#[allow(clippy::cast_possible_truncation)]
fn bow(x0: f64, goal: f64, x: f64, (ahead, h0): (f32, f32)) -> Pose {
    let far = (goal - x0).abs() as f32;
    let ahead = ahead.clamp(0.0, far * NEAR);
    let long = (far - ahead).max(0.5);
    let gone = (x - x0).abs() as f32 - ahead;
    let s = (gone / long).clamp(0.0, 1.0);
    let arc = (long * 0.07).min(0.9);
    let slope = ((CHEST - h0) + arc * 4.0 * (1.0 - 2.0 * s)) / long;
    let left = goal < x0;
    Pose {
        up: h0 + (CHEST - h0) * s + arc * 4.0 * s * (1.0 - s),
        lean: if left { slope.atan() } else { -slope.atan() },
        left,
        held: gone < 0.0,
    }
}

/// Wohin das Geschoss fliegt: beim Splitter der angekündigte Ort (B-1370), sonst das Ziel, ohne Ziel sein eigener Ort.
fn goal_of(w: &World, p: &Projectile) -> f64 {
    let ground = p.ground.map(|g| g.x);
    ground.or_else(|| target_x(w, p.target_id)).unwrap_or(p.x)
}

/// Wie schlecht das Ereignis `e` zum neuen Geschoss `p` passt: Abstand zum erwarteten Ort nach dem ersten Takt; `None`, wenn es
/// ein anderer Schuss ist.
fn misfit(e: &Event, w: &World, p: &Projectile) -> Option<f64> {
    let (to, x) = (num_of(&e.data, "to").0, num_of(&e.data, "x").0);
    #[allow(clippy::cast_precision_loss)]
    let same = e.type_() == "arrow" && to == p.target_id as f64;
    let goal = goal_of(w, p);
    let off = (p.x - x - FIRST.copysign(goal - x)).abs();
    (same && off < STRAY).then_some(off)
}

#[allow(clippy::cast_possible_truncation)]
impl Flights {
    /// Vergisst gelandete Geschosse und merkt sich neue; das Ereignis `arrow` nennt den Schützen.
    pub fn update(&mut self, w: &World, events: &[Event], stage: i64) {
        self.0.retain(|f| w.projectiles.iter().any(|p| p.id == f.id));
        let mut spent = Vec::new(); // jeder Schuss gehört zu genau einem Geschoss
        for p in &w.projectiles {
            if self.0.iter().any(|f| f.id == p.id) {
                continue;
            }
            let fits = |(i, e): (usize, &Event)| Some((i, misfit(e, w, p)?));
            let own = events.iter().enumerate().filter(|(_, e)| e.stage == stage);
            let best = own
                .filter(|(i, _)| !spent.contains(i))
                .filter_map(fits)
                .min_by(|a, b| a.1.total_cmp(&b.1));
            let (x, tower) = best.map_or((p.x, None), |(i, _)| {
                spent.push(i);
                let d = &events[i].data;
                (num_of(d, "x").0, tower_of(w, num_of(d, "from").0))
            });
            self.0.push(Flight { id: p.id, x, tower });
        }
    }

    /// Flugbahn ohne Blätter.
    #[cfg(test)]
    pub fn pose(&self, w: &World, p: &Projectile) -> Pose {
        self.path(w, p, None)
    }

    /// Flugbahn: flacher Bogen von der Hand zum Ziel; die Neigung folgt der Bahn.
    pub fn path(&self, w: &World, p: &Projectile, art: Option<&Painted>) -> Pose {
        let start = self.0.iter().find(|f| f.id == p.id);
        let (x0, h0) = start.map_or((p.x, HAND), |f| (f.x, hand(art, w, f.tower)));
        // Wesen der Tiefen lassen erst vor sich los; bis dahin zeigt ihr eigenes Blatt das Geschoss in der Hand
        let from = art.and_then(|a| foe_hand(a, p)).unwrap_or((0.0, h0));
        bow(x0, goal_of(w, p), p.x, from)
    }

    #[cfg(test)]
    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }
}

/// Blatt, Farbe der Leuchtspur und ihre Stärke: eigener Pfeil, Pfeil der Schattenbrut, Feuerball des Feuergeists, Splitter des
/// Titanen.
pub fn shot_of(p: &Projectile) -> (&'static str, Rgb, f32) {
    if p.splash > 0.0 {
        ("effekte/splitter", GEM, 0.45)
    } else if p.cause == FIRE {
        ("zauber/feuerball", CURSE, 0.5)
    } else if p.team == "enemy" {
        ("effekte/goblinpfeil", FOE, 0.36)
    } else {
        ("effekte/pfeil", OWN, 0.2)
    }
}

/// Form eines Geschosses: Bewegung des Blatts, Größe, Tönung von Körper und Glut, Länge und Breite der Leuchtspur in Punkten, eigenes Licht.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Form {
    anim: &'static str,
    size: f32,
    body: Rgb,
    glow: Rgb,
    tail: (f32, f32),
    burns: bool,
}

fn form_of(p: &Projectile) -> Form {
    let arrow = Form {
        anim: IDLE,
        size: 1.0,
        body: [1.0; 3],
        glow: [1.0; 3],
        tail: (70.0, 4.0),
        burns: false,
    };
    if p.splash > 0.0 {
        Form {
            size: 1.7,
            body: GEM,
            glow: GEM,
            tail: (110.0, 9.0),
            ..arrow
        }
    } else if p.cause == FIRE {
        Form {
            anim: "kugel",
            size: 0.42,
            glow: EMBER,
            tail: (120.0, 22.0),
            burns: true,
            ..arrow
        }
    } else {
        arrow
    }
}

/// Wo ein Wesen der Tiefen sein Geschoss loslässt, in Units vor und über seinem Fußpunkt: die Hand im Treffermoment des Blatts.
fn foe_hand(art: &Painted, p: &Projectile) -> Option<(f32, f32)> {
    let (id, point) = match p.cause.as_str() {
        FIRE => ("gegner/feuergeist", "hand"),
        "shardTitan" => ("bosse/splitter-titan", "wurf"),
        _ => return None,
    };
    let anim = "angriff";
    let i = art.clip(id, anim)?.at(art.hit(id, anim)? + 1e-3);
    #[allow(clippy::cast_possible_truncation)]
    art.point(id, anim, point, i).map(|p| (p[0] as f32, -p[1] as f32))
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
impl Show<'_> {
    /// Beleuchtetes Bild samt seiner Glut.
    fn thing(&mut self, id: &str, i: i64, at: Place, alpha: f32) {
        if let Some(c) = self.art.clip(id, IDLE) {
            self.lit(*c, i, at, alpha, ([1.0; 3], [1.0; 3]));
        }
    }

    /// Bild `i` der Bewegung `c` samt seiner Glut, getönt mit den Farben `body` und `glow`.
    fn lit(&mut self, c: Clip, i: i64, at: Place, alpha: f32, (tint, glow): (Rgb, Rgb)) {
        let body = Paint {
            alpha,
            tint,
            ..Paint::new(Art::Body)
        };
        self.b.stamp(&c, i, at, &body);
        if let Some(tex) = c.glow {
            self.b.stamp(&Clip { tex, ..c }, i, at, &light(glow, alpha));
        }
    }

    /// Geschosse mit feiner Leuchtspur, damit man sie nachts kommen sieht.
    pub fn shots(&mut self, w: &World, flights: Option<&Flights>) {
        let none = Flights::default();
        let flights = flights.unwrap_or(&none);
        let mut fires = FIRES;
        for p in &w.projectiles {
            let v = &self.b.v;
            let x = v.x(p.x);
            if x < v.left - UNIT || x > v.right + UNIT {
                continue;
            }
            let ((id, tint, k), form) = (shot_of(p), form_of(p));
            let Some(c) = self.art.clip(id, form.anim).copied() else {
                continue;
            };
            let pose = flights.path(w, p, Some(self.art));
            if pose.held {
                continue;
            }
            let at = self
                .at(p.x, pose.up)
                .flipped(pose.left)
                .leaning(pose.lean)
                .sized(form.size);
            let (sin, cos) = pose.lean.sin_cos();
            let dir = if pose.left { -1.0 } else { 1.0 };
            let (long, wide) = form.tail;
            let tail = (at.x - cos * dir * long, at.y - sin * dir * long);
            self.streak(tail, (at.x + cos * dir * 14.0, at.y + sin * dir * 14.0), wide, tint, k);
            self.lit(c, c.at(self.clock) + p.id, at, 1.0, (form.body, form.glow));
            if form.burns && fires > 0 && self.lamp(at, FIRE_LAMP.0, CURSE, FIRE_LAMP.1) {
                fires -= 1;
            }
        }
    }

    /// Münzen springen aus dem Geldsack, fallen zu Boden und verblassen dort.
    pub fn coins(&mut self, e: &Effect, t: f64) {
        let (mut luck, t) = (luck_of(e), t as f32);
        let fade = ((e.look.duration as f32 - t) * 4.0).clamp(0.0, 1.0);
        let from = e.y as f32 / UNIT_PX as f32;
        for i in 0..e.look.particles {
            let (vx, vy, turn) = (luck.between(-2.4, 2.4), luck.between(2.6, 5.2), luck.between(0.0, 12.0));
            let land = (vy + (vy * vy + 2.0 * FALL * from).sqrt()) / FALL;
            let s = t.min(land);
            let at = self.at(e.x + f64::from(vx * s), (from + vy * s - FALL / 2.0 * s * s).max(0.0));
            self.thing(COIN, (turn + s * 20.0) as i64 + i, at.sized(0.75), fade);
        }
    }

    /// Himmels-Effekt des Fests: Laternen steigen, Fackeln stehen am Ufer, Blüten treiben auf dem Wasser.
    pub fn festival(&mut self, w: &World) {
        let (sky, clock) = (sky_of(w), self.clock);
        if sky == Sky::Lanterns {
            for i in 0..LANTERNS {
                let (x, up, alpha) = lantern(i, clock, w.hub_x);
                let at = self.at(x, up as f32);
                self.thing(LANTERN_ASSET, (clock * 8.0) as i64 + i as i64, at, alpha as f32);
                self.halo(at, 1.3, GOLD, 0.16 * alpha as f32);
            }
        }
        if sky == Sky::Torches {
            for (i, x) in torch_xs(w.width_units, w.hub_x).into_iter().enumerate() {
                let at = self.at(x, 0.0);
                self.thing(TORCH_ASSET, (clock * 12.0) as i64 + i as i64 * 5, at, 1.0);
                self.lamp(self.at(x, 1.6), 190.0, GOLD, 0.26);
            }
            let river = (self.b.v.bottom - WALK).max(0.0);
            for i in 0..BLOSSOMS {
                let (x, d) = blossom(i, clock, w.hub_x);
                let at = Place::new(self.b.v.x(x), WALK + 40.0 + d as f32 * river * 0.7);
                self.thing(BLOSSOM_ASSET, (clock * 5.0) as i64 + i as i64, at.sized(0.6), 0.9);
            }
        }
    }
}

#[cfg(test)]
#[path = "painted_shots_tests.rs"]
mod painted_shots_tests;
