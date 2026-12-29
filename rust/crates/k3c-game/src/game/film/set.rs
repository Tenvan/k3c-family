//! Bühnenbau einer Einstellung: König, Volk, Gegner, Ausbau und Tageszeit direkt in der Insel des Films. Keine Spielregel;
//! nur `game::film` fasst die Welt so an.

use k3c_data::Data;
use k3c_sim::dev::combat::dev_spawn_boss;
use k3c_sim::dev::dev_build_all;
use k3c_sim::dev::spawn::dev_spawn_units;
use k3c_sim::island::Island;
use k3c_sim::state::common::apply_damage;
use k3c_sim::state::{CycleInfo, Event, World};
use k3c_sim::world::base::base;
use k3c_sim::world::cycle::{cycle_at, cycle_phases};

/// Die Phasen der Stundenachse der gemalten Welt: Morgengrauen 0 … 1, Tag 1 … 2, Dämmerung 2 … 3, Nacht 3 … 4.
const AXIS: [&str; 4] = ["dawn", "day", "dusk", "night"];

/// Zyklus-Sekunden zur Stunde `hour` am zweiten Tag.
fn seconds_of(hour: f64) -> Option<f64> {
    let day_night = &base().ok()?.day_night;
    let (phases, length) = cycle_phases(day_night);
    let h = hour.rem_euclid(4.0);
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let name = AXIS[(h.floor() as usize).min(3)];
    let p = phases.iter().find(|p| p.name == name)?;
    Some(length + p.start + p.length * h.fract().clamp(0.0, 0.999))
}

/// Der Stand des Zyklus zur Stunde `hour`.
pub fn cycle_of(hour: f64) -> Option<CycleInfo> {
    Some(cycle_at(&base().ok()?.day_night, seconds_of(hour)?))
}

/// Das erste Lager der Stufe, sonst die Burg.
pub fn camp_x(w: &World) -> f64 {
    let near = |a: &f64, b: &f64| (a - w.hub_x).abs().total_cmp(&(b - w.hub_x).abs());
    w.camps.iter().map(|c| c.x).min_by(near).unwrap_or(w.hub_x)
}

/// Das Portal rechts der Burg, sonst das letzte.
pub fn portal_x(w: &World) -> f64 {
    let right = w.portals.iter().copied().find(|x| *x > w.hub_x);
    right.or_else(|| w.portals.last().copied()).unwrap_or(w.hub_x)
}

/// Die innerste gebaute Mauer rechts der Burg (B-1504: nah am Geschehen).
pub fn wall_x(w: &World) -> f64 {
    let walls = w
        .sites
        .iter()
        .filter(|s| s.kind == "wall" && s.state == "built" && s.x > w.hub_x);
    walls.map(|s| s.x).min_by(f64::total_cmp).unwrap_or(w.hub_x + 40.0)
}

/// Stellen der Filmwelt relativ zur Burg (B-1504): Die Kamera zieht im Wesentlichen nach rechts und kehrt erst zum
/// Morgen heim, statt zwischen weit entfernten Orten hin und her zu springen.
const CAMP_DX: f64 = -50.0;
const PORTAL_DX: f64 = 75.0;
const LAIR_DX: f64 = 160.0;

/// Rückt Lager und Portal der unberührten Filmwelt an ihre Stellen und räumt dort die Bäume.
pub fn arrange(w: &mut World) {
    let (hub, camp) = (w.hub_x, camp_x(w));
    let to = hub + CAMP_DX;
    for c in w.camps.iter_mut().filter(|c| c.x == camp) {
        c.x = to;
    }
    let portal = portal_x(w);
    for x in w.portals.iter_mut().filter(|x| **x == portal) {
        *x = hub + PORTAL_DX;
    }
    w.nodes
        .retain(|n| n.kind != "tree" || ((n.x - to).abs() > 8.0 && (n.x - hub - PORTAL_DX).abs() > 8.0));
}

/// Lichtung für die Zauber: mitten im rechten Wald, weit genug von Burg und Bauten.
pub fn glade_x(w: &World) -> f64 {
    w.hub_x + 105.0
}

/// Lichtung des Häuptlings: tief im rechten Wald, hinter der Lichtung der Zauber.
pub fn lair_x(w: &World) -> f64 {
    w.hub_x + LAIR_DX
}

/// Die Bühne einer Einstellung.
pub struct Set<'a> {
    pub isl: &'a mut Island,
    data: &'a Data,
    king: i64,
}

impl<'a> Set<'a> {
    pub fn new(isl: &'a mut Island, data: &'a Data, king: i64) -> Set<'a> {
        Set { isl, data, king }
    }

    pub fn world(&mut self) -> &mut World {
        &mut self.isl.stages[0]
    }

    pub fn hub(&self) -> f64 {
        self.isl.stages[0].hub_x
    }

    /// Stellt die Uhr der Simulation, ohne den Wechsel der Phase auszulösen.
    pub fn hour(&mut self, hour: f64) {
        let (Some(secs), Some(c)) = (seconds_of(hour), cycle_of(hour)) else {
            return;
        };
        let w = self.world();
        w.time = secs / w.cycle_speed.max(0.01);
        w.cycle = c;
    }

    /// Setzt den König an die Stelle `x` mit Blick in Richtung `facing`.
    pub fn king(&mut self, x: f64, facing: i64) {
        let king = self.king;
        if let Some(p) = self.world().players.iter_mut().find(|p| p.index == king) {
            (p.x, p.vx, p.facing) = (x, 0.0, facing);
        }
    }

    pub fn king_x(&self) -> f64 {
        let w = &self.isl.stages[0];
        w.players.iter().find(|p| p.index == self.king).map_or(w.hub_x, |p| p.x)
    }

    pub fn purse(&mut self, gold: i64) {
        let king = self.king;
        if let Some(p) = self.world().players.iter_mut().find(|p| p.index == king) {
            p.gold = gold;
        }
    }

    pub fn build(&mut self, level: i64) {
        dev_build_all(self.isl, level);
    }

    /// Baut vor laufender Kamera weiter: Jeder Platz im Umkreis `far` des Königs meldet sich fertig (Staub, Funken, Klang).
    pub fn raise(&mut self, level: i64, far: f64) {
        self.build(level);
        let x = self.king_x();
        let w = self.world();
        let near = |x1: &f64| (x1 - x).abs() < far;
        let sites = w.sites.iter().filter(|s| s.state == "built").map(|s| s.x);
        let done: Vec<f64> = sites.chain([w.hub_x]).filter(near).collect();
        for x in done {
            let mut e = Event::new();
            e.insert("type".to_string(), "built".into());
            e.insert("x".to_string(), x.into());
            w.events.push(e);
        }
    }

    /// Fällt die Bäume zwischen `from` und `to`, damit der Blick auf das Geschehen frei ist.
    pub fn clear(&mut self, from: f64, to: f64) {
        self.world()
            .nodes
            .retain(|n| n.kind != "tree" || n.x < from || n.x > to);
    }

    /// Räumt Bauten zwischen `from` und `to` weg: Auf der Lichtung hält keine alte Mauer die Gegner auf.
    pub fn raze(&mut self, from: f64, to: f64) {
        self.world().sites.retain(|s| s.x < from || s.x > to);
    }

    /// Gibt dem König die vier Fertigkeiten einer Klasse, alle bereit.
    pub fn school(&mut self, skills: [&str; 4]) {
        let king = self.king;
        if let Some(p) = self.world().players.iter_mut().find(|p| p.index == king) {
            p.skills = skills.map(String::from).to_vec();
            p.slots.clone_from(&p.skills);
            p.cooldowns.clear();
            p.skill_held = 0;
        }
    }

    /// Lässt allen Gegnern höchstens `hp` Leben: Im Film fällt jeder zur rechten Zeit.
    pub fn weaken(&mut self, hp: f64) {
        for e in &mut self.world().enemies {
            e.hp = e.hp.min(hp);
        }
    }

    /// Stellt den Endboss `id` an die Stelle `x`. Die Truppen kämpfen neben dem König wie an einem Bau.
    pub fn boss(&mut self, id: &str, x: f64) {
        let known = self.data.bosses.end_bosses.iter().find(|b| b.id == id);
        self.world().lair_boss = known.cloned();
        if dev_spawn_boss(self.isl, &self.data.difficulty, self.king, id).is_ok() {
            for e in self.world().enemies.iter_mut().filter(|e| e.boss) {
                e.x = x;
            }
        }
    }

    /// Lässt den Truppen nur den Anteil `share` ihres Lebens, damit der Heiler etwas zu tun hat.
    pub fn wound(&mut self, share: f64) {
        for t in self.world().troops.iter_mut().filter(|t| t.hp > 0.0) {
            t.hp = t.hp.min((t.max_hp * share).max(1.0));
        }
    }

    /// Steht ein lebender Gegner höchstens `reach` Units vom König entfernt?
    pub fn foe_within(&self, reach: f64) -> bool {
        let x = self.king_x();
        let enemies = &self.isl.stages[0].enemies;
        enemies.iter().any(|e| e.hp > 0.0 && (e.x - x).abs() <= reach)
    }

    /// B-1523: Der König wendet sich dem nächsten lebenden Gegner zu (Endboss zuerst).
    pub fn face_foe(&mut self) {
        let x = self.king_x();
        let enemies = &self.isl.stages[0].enemies;
        let near = |e: &&k3c_sim::state::Enemy| (!e.boss, (e.x - x).abs() as i64);
        let Some(at) = enemies.iter().filter(|e| e.hp > 0.0).min_by_key(near).map(|e| e.x) else {
            return;
        };
        self.king(x, if at < x { -1 } else { 1 });
    }

    /// Hat ein lebender Gegner den König gerade nach links passiert und zeigt ihm den Rücken?
    pub fn foe_passed(&self) -> bool {
        let x = self.king_x();
        let enemies = &self.isl.stages[0].enemies;
        enemies.iter().any(|e| e.hp > 0.0 && (0.5..1.8).contains(&(x - e.x)))
    }

    /// Hält alle Gegner am Leben, bis die Einstellung sie fallen lässt.
    pub fn harden(&mut self) {
        for e in &mut self.world().enemies {
            e.hp = e.hp.max(4000.0);
        }
    }

    /// Lässt alle Gegner im Umkreis `reach` des Königs fallen, mit Münzen und Meldung der Simulation. Sie rechnet einen
    /// Zauber sofort; im Film sollen Fall und Münzen mit dem Einschlag kommen.
    pub fn slay(&mut self, reach: f64) {
        let x = self.king_x();
        let w = self.world();
        let near = w.enemies.iter().filter(|e| (e.x - x).abs() <= reach);
        for id in near.map(|e| e.id).collect::<Vec<_>>() {
            apply_damage(w, id, f64::MAX);
        }
    }

    /// Stellt je eine Truppe der Art `unit` an die Stellen `xs`.
    pub fn folk(&mut self, unit: &str, xs: &[f64]) {
        self.place("troop", unit, xs);
    }

    /// Stellt je einen Gegner der Art `unit` an die Stellen `xs`.
    pub fn foes(&mut self, unit: &str, xs: &[f64]) {
        self.place("enemy", unit, xs);
    }

    fn place(&mut self, kind: &str, unit: &str, xs: &[f64]) {
        let count = i64::try_from(xs.len()).unwrap_or(0);
        let (troops, enemies) = (self.world().troops.len(), self.world().enemies.len());
        if dev_spawn_units(self.isl, &self.data.difficulty, self.king, kind, unit, count).is_err() {
            return;
        }
        let w = self.world();
        for (t, x) in w.troops.iter_mut().skip(troops).zip(xs) {
            (t.x, t.target_x) = (*x, *x);
        }
        for (e, x) in w.enemies.iter_mut().skip(enemies).zip(xs) {
            e.x = *x;
        }
    }

    /// Hält Wellen, Händler, Wachen und Truhen aus dem Bild.
    pub fn quiet(&mut self) {
        let w = self.world();
        w.pure = true;
        w.enemies.clear();
        w.pickups.clear();
        w.spawn_queue.clear();
        self.isl.dev.pure = true;
    }
}
