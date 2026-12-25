//! B-1397: Auf dem Weg zum Endboss kämpfen die Truppen, statt an Gegnern vorbeizulaufen.

use k3c_data::Data;

use super::spot_testutil::*;
use crate::enemies::testutil::{DT, end_island};
use crate::island::testutil::test_data;
use crate::island::{Island, step_island};

/// Kristallhöhle mit wachem, betäubtem Endboss und zwei Königen; der Begleitschutz gilt.
struct March {
    isl: Island,
    data: Data,
    boss: i64,
    /// Richtung vom Hub zum Boss
    dir: f64,
    foes: Vec<i64>,
}

impl March {
    fn new() -> Self {
        let (mut isl, lair) = end_island(2);
        for p in &mut isl.stages[0].players {
            p.x = lair - 10.0;
        }
        let dir = if lair > isl.stages[0].hub_x { 1.0 } else { -1.0 };
        let mut m = Self {
            isl,
            data: test_data(),
            boss: 0,
            dir,
            foes: Vec::new(),
        };
        m.run(2.0);
        let e = m.isl.stages[0].enemies.iter().find(|e| e.boss).expect("Endboss");
        m.boss = e.id;
        m.foes.push(e.id);
        m
    }

    fn boss_x(&self) -> f64 {
        foe(&self.isl.stages[0], self.boss).expect("Endboss").x
    }

    fn tick(&mut self) {
        let (boss, foes) = (self.boss, &self.foes);
        let w = &mut self.isl.stages[0];
        if boss != 0 {
            w.enemies.retain(|e| foes.contains(&e.id));
            w.spawn_queue.clear();
            w.hazards.clear();
        }
        for e in w.enemies.iter_mut().filter(|e| e.id == boss) {
            (e.hp, e.max_hp, e.stun, e.damage) = (1e9, 1e9, 1e9, 0.0);
        }
        for p in &mut w.players {
            (p.crown, p.gold, p.last_stand_for) = (None, 1000, 1.0);
        }
        step_island(&mut self.isl, &[], &self.data.difficulty, DT);
    }

    fn run(&mut self, seconds: f64) {
        (0..(seconds / DT).round() as usize).for_each(|_| self.tick());
    }

    /// `n` Kämpfer der Art `kind`, `d` Units vor dem Boss. Zu mehreren Kriegern kommen vorher zwei, die als Wache an der Burg
    /// bleiben (NW10.2); einer allein geht mit.
    fn troops(&mut self, kind: &str, n: usize, d: f64) -> Vec<i64> {
        let x = self.boss_x() - self.dir * d;
        if kind == "warrior" && n > 1 {
            crowd(&mut self.isl.stages[0], kind, 2, 1.0);
        }
        let ids = crowd(&mut self.isl.stages[0], kind, n, 1.0);
        for t in self.isl.stages[0].troops.iter_mut().filter(|t| ids.contains(&t.id)) {
            t.x = x;
        }
        ids
    }

    /// Ein Gegner, der `d` Units vor dem Boss steht.
    fn foe(&mut self, d: f64) -> i64 {
        let x = self.boss_x() - self.dir * d;
        let id = dummy(&mut self.isl.stages[0], x);
        self.foes.push(id);
        id
    }

    fn kill(&mut self, id: i64) {
        self.foes.retain(|f| *f != id);
    }

    /// Abstand der Truppe zum Boss.
    fn left(&self, id: i64) -> f64 {
        (self.boss_x() - x_of(&self.isl.stages[0], id)) * self.dir
    }

    fn hurt(&self, id: i64) -> f64 {
        hurt(&self.isl.stages[0], id)
    }
}

#[test]
fn der_krieger_haelt_vor_dem_gegner_besiegt_ihn_und_geht_weiter() {
    let mut m = March::new();
    let k = m.troops("warrior", 1, 40.0)[0];
    let e = m.foe(25.0);
    m.run(10.0);
    let d = m.left(k);
    assert!((25.0..=26.7).contains(&d), "steht {d:.1} vor dem Boss");
    let hit = m.hurt(e);
    m.run(5.0);
    assert_eq!(m.left(k), d, "hält nicht still");
    assert!(m.hurt(e) > hit, "kämpft nicht");
    m.kill(e);
    m.run(10.0);
    assert!(m.left(k) < 2.0, "geht nach dem Sieg nicht weiter");
}

#[test]
fn der_schuetze_haelt_in_seiner_reichweite() {
    let mut m = March::new();
    let a = m.troops("archer", 1, 50.0)[0];
    let e = m.foe(25.0);
    m.run(15.0);
    let d = m.left(a);
    assert!(
        (34.0..=35.0).contains(&d),
        "steht {d:.1} vor dem Boss, der Gegner bei 25"
    );
    assert!(m.hurt(e) > 0.0);
    m.kill(e);
    m.run(12.0);
    assert!(m.left(a) < 9.0, "geht nach dem Sieg nicht weiter");
}

#[test]
fn ohne_gegner_kommt_der_erste_so_schnell_an_wie_bisher() {
    let time = |old: bool| {
        let mut m = March::new();
        if old {
            legacy(&mut m.isl.stages[0]);
        }
        let k = m.troops("warrior", 1, 40.0)[0];
        let n = (0..2000).find(|_| {
            m.tick();
            m.left(k) <= 1.31
        });
        n.expect("kommt nie an")
    };
    assert_eq!(time(false), time(true));
}

#[test]
fn drei_gegner_hintereinander_fallen_nacheinander() {
    let mut m = March::new();
    let k = m.troops("warrior", 1, 40.0)[0];
    for d in [30.0, 20.0, 10.0] {
        let e = m.foe(d);
        m.run(8.0);
        let at = m.left(k);
        assert!(
            (d..=d + 1.7).contains(&at),
            "steht {at:.1} vor dem Boss, der Gegner bei {d}"
        );
        m.kill(e);
    }
    m.run(6.0);
    assert!(m.left(k) < 2.0);
}

#[test]
fn fuenf_krieger_halten_nebeneinander_und_schlagen_alle_zu() {
    let fight = |n: usize| {
        let mut m = March::new();
        let ids = m.troops("warrior", n, 40.0);
        let e = m.foe(25.0);
        m.run(12.0);
        let at: Vec<f64> = ids.iter().map(|i| m.left(*i)).collect();
        if n > 1 {
            apart(at.clone(), MIN);
        }
        assert!(at.iter().all(|d| *d >= 25.0), "einer ist vorbeigelaufen: {at:.1?}");
        let start = m.hurt(e);
        m.run(10.0);
        assert_eq!(
            at,
            ids.iter().map(|i| m.left(*i)).collect::<Vec<f64>>(),
            "jemand zappelt"
        );
        m.hurt(e) - start
    };
    assert_eq!(fight(5), 5.0 * fight(1));
}

#[test]
fn schuetzen_bleiben_hinter_den_kriegern_und_alle_kommen_an() {
    let mut m = March::new();
    let k = m.troops("warrior", 3, 45.0);
    let a = m.troops("archer", 3, 45.0);
    let e = m.foe(25.0);
    m.run(12.0);
    for (k, a) in k.iter().zip(&a) {
        assert!(
            m.left(*k) < 30.0 && m.left(*a) >= 34.0,
            "{:.1} {:.1}",
            m.left(*k),
            m.left(*a)
        );
    }
    m.kill(e);
    m.run(20.0);
    let at: Vec<f64> = k.iter().chain(&a).map(|i| m.left(*i)).collect();
    apart(at.clone(), MIN);
    assert!(at.iter().all(|d| *d < 16.0 && *d > 0.0), "{at:.1?}");
}

#[test]
fn wer_flieht_oder_ausser_reichweite_ist_haelt_niemanden_auf() {
    let mut m = March::new();
    let k = m.troops("warrior", 1, 40.0)[0];
    let far = m.foe(60.0);
    let gone = m.foe(25.0);
    let w = &mut m.isl.stages[0];
    w.enemies
        .iter_mut()
        .filter(|e| e.id == gone)
        .for_each(|e| e.fleeing = true);
    m.run(14.0);
    assert!(m.left(k) < 2.0, "hängt bei {:.1}", m.left(k));
    assert_eq!(m.hurt(far), 0.0);
}

/// Kommt immer wieder Nachschub, rückt der Krieger in jeder Lücke vor und erreicht so den Boss.
#[test]
fn bei_staendigem_nachschub_rueckt_er_in_jeder_luecke_vor() {
    let mut m = March::new();
    let k = m.troops("warrior", 1, 40.0)[0];
    let mut last = m.left(k);
    let mut e = m.foe(28.0);
    m.run(6.0);
    for _ in 0..12 {
        assert!(m.left(k) <= last + 1e-9, "weicht zurück");
        last = m.left(k);
        m.kill(e);
        m.run(1.0);
        if last < 6.0 {
            break;
        }
        e = m.foe((m.left(k) - 1.0).max(2.0));
        m.run(2.0);
    }
    assert!(m.left(k) < 6.0, "kommt nicht voran: {:.1}", m.left(k));
}

#[test]
fn am_boss_kaempfen_alle_wie_bisher() {
    let mut m = March::new();
    let mut ids = m.troops("warrior", 8, 30.0);
    ids.extend(m.troops("archer", 8, 30.0));
    m.run(20.0);
    let at: Vec<f64> = ids.iter().map(|i| m.left(*i)).collect();
    apart(at.clone(), MIN);
    assert!(at.iter().all(|d| *d > 0.0 && *d < 25.0), "{at:.1?}");
    let strikes = |m: &March| {
        let w = &m.isl.stages[0];
        w.troops.iter().filter(|t| t.cooldown > 0.0).count()
    };
    assert_eq!(strikes(&m), 16, "nicht alle kämpfen");
}

/// Auf der Lava bleibt niemand stehen, auch nicht vor einem Gegner.
#[test]
fn in_der_lava_haelt_er_nicht_an() {
    let mut m = March::new();
    let k = m.troops("warrior", 1, 40.0)[0];
    m.foe(25.0);
    let mid = m.boss_x() - m.dir * 27.5;
    let w = &mut m.isl.stages[0];
    w.level.chunks.clear();
    lava(w, mid - 1.5, mid + 1.5);
    m.run(10.0);
    let d = m.left(k);
    assert!(
        (25.0..26.0).contains(&d),
        "steht {d:.1} vor dem Boss, die Lava reicht von 29 bis 26"
    );
}
