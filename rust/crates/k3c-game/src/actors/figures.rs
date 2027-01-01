//! Port von `native/k3c-game/actors/figures.go`.
//!
//! Figuren mit Zustand: je Figur der Simulation (Stufe, Art, ID) ein Eintrag mit Blatt, Pose, Richtung und dem
//! Vor-Zustand. Listen gleicht die Einträge einmal je Frame mit der Welt ab; Draw liest sie nur. Ab `figure` steht der Rest
//! in `figures_pose.rs`.

use k3c_sim::state::{Troop, World as SimWorld};
use k3c_sim::world::values_room::values;
use k3c_sim::world::vein::gather_of;

use super::Actors;
use super::anim::{ANIM_ATTACK, ANIM_IDLE, Motion, Pose, Want, figure_want};
use super::call::Caller;
use super::catalog::{Look, UNIT_PX};
use super::marks::carrying;
use super::painted::{CROWN, LOAD, painted_want};
use crate::art::Monarch;
use crate::art::skins::world_skins;
use crate::view::frame::Frame;

/// class unterscheidet die Listen der Welt; IDs sind nur je Liste und Stufe eindeutig.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub enum Class {
    #[default]
    Player,
    Troop,
    Enemy,
}

/// key ist die stabile Kennung einer Figur über die Frames.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub struct Key {
    pub stage: i64,
    pub class: Class,
    pub id: i64,
}

// Höhe des Turm-Platzes ohne Fußpunkt im Blatt (270 Spiel-Pixel) und Abstand, ab dem eine Truppe auf ihrem Turm steht.
pub const TOWER_LIFT: f64 = 270.0 / UNIT_PX;
pub const ON_TOWER_MAX: f64 = 0.3;
/// Bauer arbeitet, wenn er so nah am Ziel steht (Units)
pub const WORK_NEAR: f64 = 0.5;
/// fliehende Gegner (Browser: worldRenderer.ts)
pub const FLEE_ALPHA: f64 = 0.7;
/// unsichtbarer Monarch, Smoke Bomb (Browser: worldRenderer.ts, B-577)
pub const STEALTH_MAX: f64 = 0.35;

/// figure ist eine Figur mit Zustand.
pub struct Figure {
    pub look: Look,
    pub pose: Pose,
    pub left: bool,
    pub shift: f64,
    /// Fußpunkt über dem Boden in Units
    pub lift: f64,
    pub alpha: f64,
    /// Deckkraft der Anzeigen (Balken, Punkt, Gold): Container-Alpha des Browsers, ohne Sprite-Alpha
    pub ui: f64,
    pub generation: u64,
    /// Vor-Zustand gesetzt
    pub known: bool,
    pub x: f64,
    pub cd: f64,
    /// Lage im Umlauf der Gangart 0 … 1, folgt dem zurückgelegten Weg
    pub phase: f64,
    /// Farbe des Spielers auf dem Stoff des Monarchen (livery.rs)
    pub cloth: k3c_platform::Cloth,
    /// Handwerker mit der Axt statt dem Hammer: Er fällt einen Baum oder geht hin
    pub axe: bool,
    /// Erholung des Reittiers (graze.rs)
    pub rest: super::graze::Rest,
    /// Zusatz über dem Grundbild (Krone, Last); leer = keiner
    pub extra: &'static str,
    /// Geste, die nur der Arm über der Gangart spielt (arm.rs)
    pub arm: Option<super::arm::Arm>,
    /// Einstieg in die laufende Geste in Sekunden; `None` = der des Blatts (`painted::lead`)
    pub entry: Option<f64>,
    /// Gestrecktes Ausholen zum Flächenangriff (windup.rs)
    pub wind: Option<super::windup::Wind>,
    /// Platz neben dem Welt-x in Units (zwei Schützen auf einem Turm, Schwarm)
    pub side: f64,
    /// Platz in einem Schwarm (swarm.rs)
    pub swarm: Option<super::swarm::Place>,
    /// Rufe eines Bosses (call.rs)
    pub caller: Caller,
    /// Seit wann ein stehender Boss sich umdrehen will
    pub turn: Option<f64>,
    /// Versteck und Treffer des Ninjas (lurk.rs)
    pub lurk: super::lurk::Lurk,
    /// Schritte der gemalten Leute (walk.rs)
    pub walk: super::walk::Walk,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub struct WarnKey {
    pub what: String,
    pub name: String,
}

impl Figure {
    /// Helligkeit des gemalten Körpers: im Schwarm wechselnd, sonst voll.
    pub fn tone(&self) -> f32 {
        self.swarm.map_or(1.0, super::swarm::Place::tone)
    }
}

impl Actors {
    /// Listen gleicht die Figuren mit den Welten des Frames ab: neue anlegen, Zustand → Pose, verschwundene
    /// entfernen.
    pub fn listen(&mut self, f: &Frame) {
        if self.cat.is_none() {
            return;
        }
        self.step = self.time.listen(f);
        self.now += self.step;
        self.generation += 1;
        // Die Auflösung liegt während der Runde außerhalb (ohne Allokation: leere Tabellen), damit listen_enemy `&mut
        // self` nehmen kann; aufgelöst hat sie `follow_skins`.
        let skins = std::mem::take(self.skins.get_mut());
        for st in &f.stages {
            let Some(w) = &st.world else {
                continue;
            };
            if self.lib.as_ref().is_some_and(|l| l.borrow().loads(&st.level)) {
                continue; // dort zeichnet niemand
            }
            self.listen_players(w, st.index, f);
            self.scout(w);
            for t in &w.troops {
                self.listen_troop(w, st.index, t);
            }
            let active = skins.active(world_skins(w)).then_some(&skins);
            for e in &w.enemies {
                self.listen_enemy(st.index, e, active, w);
            }
        }
        *self.skins.get_mut() = skins;
        self.bury(f);
        let generation = self.generation;
        self.figs.retain(|_, fg| fg.generation == generation); // Reihenfolge egal: entfernt nur
    }

    fn listen_players(&mut self, w: &SimWorld, stage: i64, f: &Frame) {
        for p in &w.players {
            let Some(mut look) = self.cat.as_ref().map(|c| c.player(p.index)) else {
                return;
            };
            let k = Key {
                stage,
                class: Class::Player,
                id: p.id,
            };
            look.asset.clear();
            look.asset
                .push_str(self.rider_of(&k, p, Monarch::of(p.index, f.settings.queen_first)));
            let mut fg = self.figure(k, look);
            let want = self.king_want(&mut fg, p, stage, &f.events);
            self.apply(&mut fg, &want);
            self.stride(&mut fg, p.x);
            fg.cloth = super::livery::livery(p.index);
            fg.extra = if p.crown.is_none() { CROWN } else { "" };
            if p.facing != 0 {
                fg.left = p.facing < 0;
            }
            fg.rest.follow(p, self.now);
            fg.known = true;
            fg.x = p.x;
            fg.lift = 0.0;
            fg.alpha = monarch_alpha(p.stealth_for);
            fg.ui = fg.alpha;
            self.figs.insert(k, fg);
        }
    }

    fn listen_troop(&mut self, w: &SimWorld, stage: i64, t: &Troop) {
        let craft = self.cat.as_ref().is_some_and(|c| c.troops.contains_key(CRAFTSMAN));
        let Some(look) = self
            .cat
            .as_ref()
            .and_then(|c| c.troops.get(look_kind(t, craft)))
            .cloned()
        else {
            self.warn(
                WarnKey {
                    what: "truppe".to_string(),
                    name: t.data_kind().to_string(),
                },
                &"unbekannte Truppen-Art",
            );
            return;
        };
        let k = Key {
            stage,
            class: Class::Troop,
            id: t.id,
        };
        let look = self.shedding(&k, t.x, look);
        let mut fg = self.figure(k, look.clone());
        let m = Motion {
            known: fg.known,
            prev_x: fg.x,
            x: t.x,
            prev_cd: fg.cd,
            cd: t.cooldown,
            attack_cooldown: false,
        };
        let (want, dir) = troop_want(t.data_kind(), m, working(w, t), nearest_enemy_dir(w, t.x));
        let (want, dir) = self.at_festival(w, t, (want, dir));
        // B-1542: Wer an der Mauer steht und nicht zuschlägt, schaut nach draußen, auch wenn der Gegner anderswo ist
        let still = !want.once && (t.target_x - t.x).abs() < WORK_NEAR;
        let watch = if still { wall_watch(w, t) } else { 0 };
        let dir = if watch != 0 { watch } else { dir };
        fg.axe = fells(w, t);
        let want = painted_want(want, t, fg.axe);
        let (want, dir) = self.lurking(t, &mut fg, (want, dir));
        self.walk(w, t, &mut fg, want, dir);
        fg.extra = if carrying(t.job.as_ref()) { LOAD } else { "" };
        fg.known = true;
        fg.x = t.x;
        fg.cd = t.cooldown;
        fg.alpha = look.alpha;
        fg.lift = look.lift;
        fg.side = 0.0;
        if on_tower(w, t) {
            let (up, side) = self.tower_place(w, t).unwrap_or((TOWER_LIFT, 0.0));
            fg.lift += up;
            fg.side = side;
        }
        self.figs.insert(k, fg);
    }

    /// Beim Fest feiern alle am Hub, die nicht arbeiten.
    fn at_festival(&self, w: &SimWorld, t: &Troop, (want, dir): (Want, i64)) -> (Want, i64) {
        if w.festival.is_none() || w.biome.depth != 0 {
            return (want, dir);
        }
        let guest = super::festival::Guest {
            kind: t.data_kind(),
            id: t.id,
            x: t.x,
            hub_x: w.hub_x,
            working: working(w, t),
            now: self.now,
        };
        super::festival::festival_want(guest, want, dir)
    }
}

/// MonarchAlpha liefert die Deckkraft des Monarchen: fast durchsichtig, solange die Smoke Bomb wirkt.
pub fn monarch_alpha(stealth_for: f64) -> f64 {
    if stealth_for > 0.0 {
        return STEALTH_MAX;
    }
    1.0
}

/// TroopWant wählt die Animation einer Truppe: Kämpfer schlagen nach Cooldown, Landstreicher und Bauern nutzen ihn
/// fürs Warten; ein arbeitender Bauer schlägt in Schleife, ein stehender Bogenschütze schaut zum nächsten Gegner.
pub fn troop_want(kind: &str, mut m: Motion, working: bool, enemy_dir: i64) -> (Want, i64) {
    m.attack_cooldown = kind != "vagrant" && kind != "peasant";
    let (mut want, mut dir) = figure_want(&m);
    // B-1454: Wer angreift, sieht zum Gegner, auch wenn er dabei zurückweicht
    if want.once && enemy_dir != 0 {
        dir = enemy_dir;
    }
    if dir == 0 && (kind == "archer" || kind == "eliteArcher") {
        dir = enemy_dir;
    }
    if kind == "peasant" && working && want.anim == ANIM_IDLE {
        want = Want {
            anim: ANIM_ATTACK.to_string(),
            ..Want::default()
        };
    }
    (want, dir)
}

/// So nah an einer Mauer (Units) hält ein stehender Kämpfer Wache.
const WATCH_UNITS: f64 = 8.0;

/// B-1542: Wer an einer Mauer steht, schaut von der Stadt weg; 0 = keine Vorgabe.
fn wall_watch(w: &SimWorld, t: &Troop) -> i64 {
    let civil = matches!(t.data_kind(), "vagrant" | "peasant" | "citizen");
    let guards = |s: &k3c_sim::state::Site| s.kind == "wall" && s.state == "built" && (s.x - t.x).abs() <= WATCH_UNITS;
    if civil || !w.sites.iter().any(guards) {
        return 0;
    }
    1.0_f64.copysign(t.x - w.hub_x) as i64
}

/// Schlüssel des Handwerkers in `data/paper.json` (FG1.3): ein Bürger im Dienst mit Werkzeuggürtel.
const CRAFTSMAN: &str = "craftsman";

/// Schlüssel der Gruppenführer in `data/paper.json` (B-1536): Schildkrieger mit Setzschild.
const LEADERS: [(&str, &str); 2] = [("warrior", "shieldWarrior"), ("eliteWarrior", "eliteShieldWarrior")];

/// Ob der Handwerker `t` einen Baum fällt oder auf dem Weg dorthin ist (B-1463).
fn fells(w: &SimWorld, t: &Troop) -> bool {
    let job = t.job.as_ref().filter(|j| j.r#type == "gather");
    let node = job.and_then(|j| w.nodes.iter().find(|n| n.id == j.node_id));
    node.is_some_and(|n| gather_of(&values(w), &n.kind).is_some_and(|g| g.resource == "wood"))
}

/// look_kind: Schlüssel der Grafik einer Truppe; Handwerker (Bürger mit Hammer) und Gruppenführer haben eine eigene Figur, sonst
/// gilt die Art aus den Daten. `craft`: Der Katalog kennt `craftsman`, sonst bleibt es beim Bauern.
fn look_kind(t: &Troop, craft: bool) -> &str {
    if t.leader
        && let Some((_, own)) = LEADERS.iter().find(|(kind, _)| *kind == t.data_kind())
    {
        return own;
    }
    if craft && t.hammer && t.kind == "citizen" && !t.wild {
        CRAFTSMAN
    } else {
        t.data_kind()
    }
}

/// So nah (Units) an Baum, Fels oder Bauplatz gilt die Arbeit als angefangen; Bauplätze sind breit.
const AT_WORK: f64 = 4.0;

/// working: bei der Arbeit (hacken, bauen, ausbessern) am Ort des Auftrags (B-1549). Ob er dabei noch läuft, entscheidet die
/// Bewegung: Die Arbeitspose ersetzt nur das Stehen.
pub fn working(w: &SimWorld, t: &Troop) -> bool {
    let Some(j) = &t.job else {
        return false;
    };
    let at = match j.r#type.as_str() {
        "gather" => w.nodes.iter().find(|n| n.id == j.node_id).map(|n| n.x),
        "build" | "repair" | "upgrade" => w.sites.iter().find(|s| s.id == j.site_id).map(|s| s.x),
        _ => None,
    };
    let there = at.is_some_and(|x| (x - t.x).abs() <= AT_WORK);
    // sonst wie bisher: Sammeln und Bauen am eigenen Ziel
    there || (matches!(j.r#type.as_str(), "gather" | "build") && (t.target_x - t.x).abs() < WORK_NEAR)
}

/// nearestEnemyDir: Richtung zum nächsten Gegner (0 = keiner da).
pub fn nearest_enemy_dir(w: &SimWorld, x: f64) -> i64 {
    let (mut best, mut dist) = (0, f64::INFINITY);
    for e in &w.enemies {
        let d = (e.x - x).abs();
        if d < dist {
            best = 1.0_f64.copysign(e.x - x) as i64;
            dist = d;
        }
    }
    best
}

/// onTower: Truppe steht auf ihrem Turm (viewRules.ts › isOnTower).
pub fn on_tower(w: &SimWorld, t: &Troop) -> bool {
    let Some(id) = t.tower_id else {
        return false;
    };
    w.sites
        .iter()
        .find(|s| s.id == id)
        .is_some_and(|s| (s.x - t.x).abs() < ON_TOWER_MAX)
}

#[cfg(test)]
#[path = "figures_tests.rs"]
mod figures_tests;
