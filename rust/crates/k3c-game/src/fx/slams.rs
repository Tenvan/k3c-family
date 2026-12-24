//! Der Flächenschlag selbst: erkennt im Ereignis `strike` den Schlag eines Bosses auf eine Fläche (und den kleineren der
//! Elite-Gegner), nennt Ort, Halbmesser und Stoff und merkt sich, was gerade läuft. Zeichnen: `painted_slams`, Beben:
//! `game::quake`.
//!
//! Das Ereignis trägt nur Angreifer und Ort und sieht aus wie jeder andere Hieb. Den Flächenschlag verrät die Wartezeit: Sie
//! steht im selben Takt wieder auf dem vollen Abstand der Fähigkeit. Voll steht sie auch, wenn ein Boss erscheint oder die Phase
//! wechselt; das sortiert `Watch` aus.

use std::collections::BTreeMap;
use std::sync::OnceLock;

use k3c_data::Source;
use k3c_data::enemies::{self, EnemyData};
use k3c_sim::boss::data::boss_by_id;
use k3c_sim::state::{Enemy, Event, World};

use super::effects::{num_of, str_of};
use super::hazards::{ability, bosses};
use crate::view::frame::Event as StageEvent;

/// So lange (s) liegen Riss und Brocken, danach ist der Boden wieder heil.
pub const LIFE: f64 = 2.2;
/// So viel (s) darf von der Wartezeit schon vergangen sein: Ein Bild kann mehrere Takte zeigen.
const JUST: f64 = 0.15;
/// In dieser Zeit (s) nach einem Flächenschlag, dem Erscheinen oder einer neuen Phase ist ein Hieb ein gewöhnlicher: Der kürzeste
/// Abstand zweier Flächenschläge ist 4 s.
const AGAIN: f64 = 1.0;
/// Breite des kleinen Schlags in Units. Kein Schadensbereich: Der liegt um das Ziel, und das nennt das Ereignis nicht.
const SMALL: f64 = 2.0;

/// Woraus die Stücke sind, die ein Schlag aus dem Boden reißt.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Stuff {
    Rock,
    /// Bohlen und Eisen der Grube
    Iron,
    Crystal,
    /// Bemooste Steine und Erde
    Moss,
}

/// Ein Flächenschlag.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Slam {
    pub from: i64,
    pub x: f64,
    /// Halbmesser in Units; bei einem Boss genau der seiner Fähigkeit
    pub r: f64,
    pub stuff: Stuff,
    /// Schlag eines Bosses
    pub boss: bool,
}

/// Ein laufender Schlag, seit `at` auf der Uhr der Effekte.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Running {
    pub slam: Slam,
    pub at: f64,
}

/// Die Gegner aus data/enemies.json; nicht lesbare Daten meldet das Laden des Spiels.
fn foes() -> &'static BTreeMap<String, EnemyData> {
    static F: OnceLock<BTreeMap<String, EnemyData>> = OnceLock::new();
    F.get_or_init(|| {
        let raw = Source::from_env().read(enemies::FILE).unwrap_or_default();
        enemies::load(&raw).unwrap_or_default()
    })
}

/// Stoff eines Angreifers; wer hier fehlt, schlägt Fels.
fn stuff_of(kind: &str) -> Stuff {
    match kind {
        "forestChieftain" => Stuff::Moss,
        "pitLord" => Stuff::Iron,
        "crystalHeartWarden" | "crystalGuardian" => Stuff::Crystal,
        _ => Stuff::Rock,
    }
}

/// Halbmesser im Bild und Abstand der Flächenschläge dieses Gegners.
fn area(e: &Enemy) -> Option<(f64, f64)> {
    if e.boss {
        let a = ability(e).filter(|a| a.r#type == "aoe")?;
        return Some((a.radius, a.interval_seconds));
    }
    e.traits.iter().find(|t| *t == "aoe")?;
    foes().get(&e.kind).map(|d| (SMALL, d.aoe.interval_seconds))
}

/// Der Flächenschlag hinter dem Ereignis `d` (Art `typ`); `None` bei jedem anderen Hieb.
fn slam_of(typ: &str, d: &Event, w: &World) -> Option<Slam> {
    if typ != "strike" || d.contains_key("hit") {
        return None;
    }
    let ((from, true), (x, true)) = (num_of(d, "from"), num_of(d, "x")) else {
        return None;
    };
    #[allow(clippy::cast_possible_truncation)]
    let e = w.enemies.iter().find(|e| e.id == from as i64)?;
    let (r, wait) = area(e)?;
    let fresh = e.aoe_in > 0.0 && e.aoe_in <= wait + 1e-6 && e.aoe_in > wait - JUST;
    fresh.then(|| Slam {
        from: e.id,
        x,
        r,
        stuff: stuff_of(&e.kind),
        boss: e.boss,
    })
}

/// Hält echte Flächenschläge und solche auseinander, die nur so aussehen; Kennungen zählt jede Ebene für sich.
#[derive(Debug, Default)]
pub struct Watch {
    /// Eben gestellt: Ebene, Art des Bosses, Uhr. Seine Wartezeit steht auf voll, ohne dass er schlug
    set: Vec<(i64, String, f64)>,
    /// Eben geschlagen: Ebene, Kennung, Uhr
    struck: Vec<(i64, i64, f64)>,
}

impl Watch {
    /// Der neue Flächenschlag hinter dem Ereignis `e` in seiner Welt `w`. Muss auch `bossSpawned` und `bossPhase` sehen.
    pub fn slam(&mut self, e: &StageEvent, w: &World, now: f64) -> Option<Slam> {
        // Eine zurückgestellte Uhr zählt als vorbei
        self.set.retain(|s| (0.0..AGAIN).contains(&(now - s.2)));
        self.struck.retain(|s| (0.0..AGAIN).contains(&(now - s.2)));
        if sets_wait(e.type_(), &e.data) {
            self.set.push((e.stage, str_of(&e.data, "boss"), now));
            return None;
        }
        let s = slam_of(e.type_(), &e.data, w)?;
        let set = |kind: &str| self.set.iter().any(|(at, k, _)| *at == e.stage && k == kind);
        let fresh = w.enemies.iter().any(|b| b.id == s.from && b.boss && set(&b.kind));
        let twice = self.struck.iter().any(|o| (o.0, o.1) == (e.stage, s.from));
        if fresh || twice {
            return None;
        }
        self.struck.push((e.stage, s.from, now));
        Some(s)
    }
}

/// Ob das Ereignis die Wartezeit eines Bosses auf voll stellt: Er erscheint, oder seine neue Phase bringt eine Fähigkeit mit.
fn sets_wait(typ: &str, d: &Event) -> bool {
    let brings = || {
        let phases = &boss_by_id(bosses(), &str_of(d, "boss"))?.phases;
        let nr = num_of(d, "phase").0;
        let own = (1..).zip(phases).find(|(i, _)| (f64::from(*i) - nr).abs() < 0.5)?;
        own.1.ability.as_ref()
    };
    typ == "bossSpawned" || typ == "bossPhase" && brings().is_some()
}

/// Vergisst, was vorbei ist; eine zurückgestellte Uhr zählt auch als vorbei.
pub fn expire(list: &mut Vec<Running>, now: f64) {
    list.retain(|o| (o.at..o.at + LIFE).contains(&now));
}

#[cfg(test)]
#[path = "slams_tests.rs"]
mod slams_tests;
