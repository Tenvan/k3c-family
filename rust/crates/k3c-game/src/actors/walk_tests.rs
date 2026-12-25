//! Wahl der vier Bewegungen mit ihren Grenzen und der Fuß, der auf seiner Stelle bleibt: beim Gehen, Umdrehen, Wechseln, Anhalten.

use std::collections::BTreeMap;
use std::rc::Rc;
use std::sync::Arc;

use k3c_data::look::with_profile;
use k3c_sim::state::{Enemy, Job, World, WorldValues};

use super::super::figures::{Class, Key};
use super::super::footing::FEET;
use super::super::gestures::gestures_tests::{actors as forest, clip, frame, world};
use super::super::halt::ASIDE;
use super::*;
use crate::art::Painted;
use crate::art::brush::UNIT;

pub const DT: f64 = 1.0 / 30.0;
/// Erlaubtes Rutschen: zwei Bildpunkte.
pub const SLIP: f64 = 2.0 / 45.3;
const PEASANT: &str = "truppen/bauer";
const ARCHER: &str = "truppen/bogenschuetze";
const WARRIOR: &str = "truppen/krieger";
const VAGRANT: &str = "truppen/landstreicher";
const HEARING: f64 = 8.0;

/// Gangart wie in `tools/paint/assets/folk/gait.ts`: Weg je Umlauf, Anteil des Stands, Aufsetzpunkt vor der Figur (Units).
type Measure = (f64, f64, f64);
const STEPS: [(&str, Measure); 3] = [
    (STROLL, (1.38, 0.6, 0.39)),
    (BRISK, (2.0, 0.52, 0.47)),
    (ANIM_RUN, (2.1, 0.35, 0.33)),
];

#[allow(clippy::cast_precision_loss)]
fn points((stride, stand, front): Measure) -> BTreeMap<String, Vec<[f64; 2]>> {
    let foot = |shift: f64| {
        let at = |i: i64| {
            let u = (i as f64 / 12.0 + shift).fract();
            if u < stand {
                return [front - stride * u, 0.0];
            }
            let back = front - stride * stand;
            [back + (front - back) * (u - stand) / (1.0 - stand), -0.1]
        };
        (0..12).map(at).collect()
    };
    [("nah".to_string(), foot(0.0)), ("fern".to_string(), foot(0.5))].into()
}

/// Bauer mit allen Blättern, Bogenschütze ohne `gang`, Landstreicher nur mit seinem Schlurfen (`lauf`).
pub fn actors() -> Actors {
    let a = forest();
    let mut art = Painted::default();
    for id in [PEASANT, ARCHER, WARRIOR, VAGRANT] {
        art.add(id, ANIM_IDLE, clip(12, 6.0));
        art.add(id, "angriff", clip(12, 12.0));
        for (anim, m) in STEPS {
            if (id == VAGRANT && anim != ANIM_RUN) || (id == ARCHER && anim == STROLL) {
                continue;
            }
            let c = Clip {
                stride: m.0,
                ..clip(12, 12.0)
            };
            art.add(id, anim, c);
            art.add_points(id, anim, points(m));
        }
    }
    if let Some(l) = &a.lib {
        l.borrow_mut().painted = Some(Rc::new(art));
    }
    a
}

/// Bürger im Dienst (`peasant`), Landstreicher (`vagrant`) oder Kämpfer.
pub fn troop(kind: &str, x: f64) -> Troop {
    let citizen = kind == "peasant" || kind == "vagrant";
    Troop {
        id: 1,
        kind: if citizen { "citizen" } else { kind }.into(),
        wild: kind == "vagrant",
        x,
        target_x: 1000.0,
        hp: 1.0,
        ..Troop::default()
    }
}

pub fn job(kind: &str) -> Option<Job> {
    Some(Job {
        r#type: kind.into(),
        ..Job::default()
    })
}

/// Eine Truppe auf ihrem Weg, Takt für Takt, und wo ihre Füße in den Bildern stehen.
pub struct Trip {
    pub a: Actors,
    pub w: World,
    pub clock: f64,
    /// Stelle, an der jeder stehende Fuß aufgesetzt hat
    down: BTreeMap<&'static str, f64>,
    pose: (String, bool),
    pub worst: f64,
    /// Ort des Körpers im Bild davor, letztes Tempo, größter Weg gegen die Blickrichtung und größter Satz über das Tempo hinaus
    body: f64,
    speed: f64,
    pub back: f64,
    pub leap: f64,
}

pub const ME: Key = Key {
    stage: 0,
    class: Class::Troop,
    id: 1,
};

impl Trip {
    pub fn new(t: Troop) -> Trip {
        let x = t.x;
        let mut w = world(0.0, &[]);
        let mut v = WorldValues::default();
        for (kind, speed) in [("peasant", 3.0), ("vagrant", 1.5), ("archer", 3.5), ("warrior", 3.5)] {
            let d = v.troops.entry(kind.to_string()).or_default();
            (d.speed, d.fetch_enemy_distance) = (speed, HEARING);
        }
        (w.vals, w.weather_speed) = (Some(Arc::new(v)), 1.0);
        w.troops.push(t);
        let mut trip = Trip {
            a: actors(),
            w,
            clock: 1.0,
            down: BTreeMap::new(),
            pose: Default::default(),
            worst: 0.0,
            body: x,
            speed: 0.0,
            back: 0.0,
            leap: 0.0,
        };
        trip.go(0.0, 2);
        trip
    }

    pub fn foe(mut self, x: f64, hp: f64) -> Trip {
        self.w.enemies.push(Enemy {
            id: 9,
            kind: "greedling".into(),
            x,
            hp,
            ..Enemy::default()
        });
        self
    }

    pub fn fig(&self) -> &Figure {
        &self.a.figs[&ME]
    }

    pub fn anim(&self) -> &str {
        &self.fig().pose.anim
    }

    /// `ticks` Takte mit `speed` Units je Sekunde, je Takt vier Bilder.
    pub fn go(&mut self, speed: f64, ticks: usize) -> &mut Trip {
        for _ in 0..ticks {
            self.speed = if speed == 0.0 { self.speed } else { speed.abs() };
            let (x0, c0) = (self.w.troops[0].x, self.clock);
            self.w.troops[0].x += speed * DT;
            self.w.time += DT;
            self.clock += DT;
            self.a.listen(&frame(self.clock, &self.w, &[]));
            for part in [0.25, 0.5, 0.75, 1.0] {
                self.a.run_out(c0 + part * DT);
                self.follow(x0 + part * speed * DT);
                self.look(x0 + part * speed * DT);
            }
        }
        self
    }

    /// Verfolgt den Körper: nie gegen die Blickrichtung, nie weiter als Tempo mal Zeit (samt Aufholen des Abstands).
    fn follow(&mut self, x: f64) {
        let fg = &self.a.figs[&ME];
        let (at, side) = (fg.place(x), if fg.left { -1.0 } else { 1.0 });
        let way = side * (at - std::mem::replace(&mut self.body, at));
        if fg.left == self.pose.1 {
            self.back = self.back.max(-way);
            self.leap = self.leap.max(way - (1.0 + CATCH) * self.speed * DT / 4.0);
        }
    }

    /// Vergleicht die stehenden Füße des Bilds beim Welt-x `x` mit der Stelle, an der sie aufgesetzt haben.
    fn look(&mut self, x: f64) {
        let fg = &self.a.figs[&ME];
        let seen = self.a.with_gait(fg, &fg.pose.anim, |g| {
            let i = fg.frame_of(&g.clip, 0.0, x);
            let at = fg.place(x) + fg.slip(&g.clip, x);
            let side = if fg.left { -1.0 } else { 1.0 };
            Some(FEET.map(|f| (f, g.sole(f, i).filter(|s| s.1).map(|s| at + side * s.0))))
        });
        let seen = seen.unwrap_or(FEET.map(|f| (f, None)));
        let pose = (fg.pose.anim.clone(), fg.left);
        if std::mem::replace(&mut self.pose, pose.clone()) != pose {
            // Beim Wechsel und beim Umdrehen trägt ein Fuß; stehen beide am Boden, setzt der andere neu auf
            let held = |(f, at): &(&'static str, Option<f64>)| Some((at.as_ref()? - self.down.get(f)?).abs());
            let holds = seen.iter().filter_map(|s| held(s).map(|d| (d, s.0)));
            let best = holds.min_by(|a, b| a.0.total_cmp(&b.0)).map(|h| h.1);
            self.down.retain(|f, _| Some(*f) == best);
        }
        for (foot, at) in seen {
            match at {
                Some(at) => {
                    let first = *self.down.entry(foot).or_insert(at);
                    self.worst = self.worst.max((at - first).abs());
                }
                None => {
                    self.down.remove(foot);
                }
            }
        }
    }
}

fn painted(f: impl FnOnce()) {
    with_profile("k2c", f);
}

#[test]
fn vier_bewegungen_nach_aufgabe_und_feind() {
    painted(|| {
        let mut t = Trip::new(troop("peasant", 0.0));
        assert_eq!(t.anim(), ANIM_IDLE, "ohne Bewegung steht er");
        assert_eq!(t.go(1.5, 3).anim(), STROLL, "halbes Tempo ohne Aufgabe");
        t.w.troops[0].job = job("gather");
        // Der Wechsel wartet bis zu vier Takte auf einen Schritt, der in beide Gangarten passt
        assert_eq!(t.go(3.0, 4).anim(), BRISK, "Aufgabe");
        let mut t = t.foe(50.0, 1.0);
        assert_eq!(t.go(3.0, 4).anim(), BRISK, "ferner Feind, auch nachts");
        t.w.enemies[0].x = t.w.troops[0].x + 5.0;
        assert_eq!(t.go(3.0, 4).anim(), ANIM_RUN, "naher Feind");
        t.w.enemies[0].hp = 0.0;
        assert_eq!(t.go(3.0, 4).anim(), BRISK, "ein toter Feind schreckt nicht");
    });
}

#[test]
fn schutzsuche_und_langsame_flucht_sind_ein_ziel() {
    painted(|| {
        for set in [|t: &mut Troop| t.shelter = 2, |t: &mut Troop| t.fleeing = true] {
            let mut t = Trip::new(troop("peasant", 0.0));
            set(&mut t.w.troops[0]);
            assert_eq!(t.go(1.6, 2).anim(), BRISK);
        }
    });
}

#[test]
fn naehe_endet_spaeter_als_sie_beginnt() {
    let mut w = Walk::default();
    let mut near = |d: f64| {
        w.scent(d, HEARING);
        w.near
    };
    assert!(!near(8.01));
    assert!(near(8.0));
    assert!(near(9.9), "Nachlauf");
    assert!(!near(10.1));
    assert!(!near(9.0), "wieder erst in Hörweite");
    assert!(!near(f64::INFINITY));
}

#[test]
fn naechster_feind_auf_beiden_seiten() {
    let mut a = actors();
    let mut w = world(0.0, &[(1, "greedling", false, 30.0), (2, "greedling", false, -4.0)]);
    a.scout(&w);
    assert_eq!(a.foe_distance(0.0), f64::INFINITY, "ohne Leben");
    w.enemies.iter_mut().for_each(|e| e.hp = 1.0);
    a.scout(&w);
    assert_eq!(
        [0.0, 14.0, 40.0, -9.0].map(|x| a.foe_distance(x)),
        [4.0, 16.0, 10.0, 5.0]
    );
}

#[test]
fn bummeln_nach_echtem_tempo_und_wetter() {
    painted(|| {
        let mut t = Trip::new(troop("peasant", 0.0));
        assert_eq!(t.go(3.0, 3).anim(), BRISK, "volles Tempo ohne Aufgabe");
        assert_eq!(t.go(1.5, 4).anim(), BRISK, "ein kurzer Bremser zählt nicht");
        assert_eq!(t.go(1.5, 4).anim(), STROLL);
        let mut t = Trip::new(troop("peasant", 0.0));
        t.w.weather_speed = 0.5;
        assert_eq!(t.go(1.5, 3).anim(), BRISK, "im Sturm ist das volles Tempo");
    });
}

#[test]
fn kaempfer_eilen_und_gehen_nur_auf_dauer() {
    painted(|| {
        let mut t = Trip::new(troop("archer", 0.0));
        assert_eq!(t.go(3.5, 3).anim(), BRISK);
        assert_eq!(t.go(1.2, 9).anim(), BRISK, "gang fehlt ihm: Ersatz ist eilig");
        assert!(t.fig().walk.slow);
        let mut v = Trip::new(troop("vagrant", 0.0));
        assert_eq!(v.go(0.75, 3).anim(), ANIM_RUN, "Landstreicher haben nur ihr Schlurfen");
        assert_eq!(v.go(0.75 * 0.4, 3).anim(), ANIM_RUN, "auch im Sturm");
    });
}

#[test]
fn der_stehende_fuss_bleibt_stehen() {
    painted(|| {
        for speed in [1.5, -1.5, 0.9] {
            let mut t = Trip::new(troop("peasant", 0.0));
            t.go(speed, 90);
            assert!(t.worst < SLIP, "gehen {speed}: {}", t.worst * f64::from(UNIT));
        }
        for near in [100.0, 4.0] {
            let mut t = Trip::new(troop("archer", 0.0)).foe(near, 1.0);
            t.go(3.5, 60);
            assert!(t.worst < SLIP, "Feind bei {near}: {}", t.worst * f64::from(UNIT));
        }
    });
}

#[test]
fn wechsel_umdrehen_und_anhalten_rutschen_nicht() {
    painted(|| {
        for lead_in in 5..20 {
            let mut t = Trip::new(troop("peasant", 0.0)).foe(500.0, 1.0);
            t.go(1.5, lead_in);
            t.w.troops[0].job = job("gather");
            t.go(3.0, lead_in);
            t.w.enemies[0].x = t.w.troops[0].x;
            t.go(3.0, lead_in);
            t.w.enemies[0].x = 500.0;
            t.go(-3.0, lead_in).go(0.0, 9).go(3.0, lead_in).go(0.0, 2).go(-3.0, 20);
            assert!(t.worst < SLIP, "Vorlauf {lead_in}: {}", t.worst * f64::from(UNIT));
        }
    });
}

#[test]
fn anhalten_laeuft_kurz_aus() {
    painted(|| {
        for lead_in in 3..24 {
            let mut t = Trip::new(troop("peasant", 0.0));
            t.w.troops[0].job = job("gather");
            t.go(3.0, lead_in);
            let mut ticks = 0;
            while ticks < 30 && t.go(0.0, 1).anim() != ANIM_IDLE {
                ticks += 1;
            }
            assert!(f64::from(ticks) * DT <= 0.2 + 1e-9, "Vorlauf {lead_in}: {ticks} Takte");
            let x = t.w.troops[0].x;
            assert!((t.fig().place(x) - x).abs() <= ASIDE + 1e-9);
            t.go(3.0, 80);
            let x = t.w.troops[0].x;
            assert!((t.fig().place(x) - x).abs() < 1e-9, "der Abstand schwindet beim Gehen");
        }
    });
}

#[test]
fn ein_schlag_wartet_nicht() {
    painted(|| {
        let mut t = Trip::new(troop("archer", 0.0));
        t.go(3.5, 7);
        t.w.troops[0].cooldown = 1.0;
        assert_eq!(t.go(0.0, 1).anim(), "angriff");
    });
}
