//! Der Körper beim Anhalten und Wechseln, langsame Leute nahe am Feind, Flucht, Turm, Arbeit und zwei Stufen.

use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_sim::state::Site;

use super::super::anim::{ANIM_ATTACK, ANIM_IDLE, ANIM_RUN};
use super::super::figures::{Class, Key};
use super::super::gestures::gestures_tests::{frame, world};
use super::super::walk::walk_tests::{DT, Trip, job, troop};
use super::super::walk::{BRISK, STROLL};
use super::ASIDE;
use crate::view::frame::Stage;

/// Kaum ein Zehntel Bildpunkt: So viel darf der Körper beim Rechnen zucken.
const STILL: f64 = 0.002;
/// Ein Bildpunkt über das Tempo hinaus sieht niemand.
const PIXEL: f64 = 1.0 / 45.3;

fn painted(f: impl FnOnce()) {
    with_profile("k2c", f);
}

/// Bauer in einer der drei Gangarten samt ihrem Tempo; der Feind geht mit.
fn walker(gait: &str) -> (Trip, f64) {
    let mut t = Trip::new(troop("peasant", 0.0));
    if gait == ANIM_RUN {
        t = t.foe(0.0, 1.0);
    }
    if gait != STROLL {
        t.w.troops[0].job = job("gather");
    }
    (t, if gait == STROLL { 1.5 } else { 3.0 })
}

#[test]
fn anhalten_geht_nie_rueckwaerts() {
    painted(|| {
        for gait in [STROLL, BRISK, ANIM_RUN] {
            for (lead_in, side) in (1..40).flat_map(|n| [(n, 1.0), (n, -1.0)]) {
                let (mut t, speed) = walker(gait);
                t.go(side * speed, lead_in);
                assert_eq!(t.anim(), gait);
                t.go(0.0, 20);
                assert_eq!(t.anim(), ANIM_IDLE, "{gait} nach {lead_in}");
                assert!(t.back < STILL, "{gait} nach {lead_in}: {} zurück", t.back);
                assert!(t.leap < PIXEL, "{gait} nach {lead_in}: Satz um {}", t.leap);
            }
        }
    });
}

/// In der Pause steht das Bild still, in jeder Lage des Schritts: unterwegs, im ersten Takt des Anhaltens und beim Umdrehen.
/// Danach geht es weiter, als wäre nichts gewesen.
#[test]
fn die_pause_haelt_mitten_im_schritt() {
    let look = |t: &Trip| {
        let (fg, x) = (t.fig(), t.w.troops[0].x);
        format!("{} {} {} {} {:?}", t.anim(), fg.left, fg.phase, fg.place(x), fg.walk)
    };
    painted(|| {
        for gait in [STROLL, BRISK, ANIM_RUN] {
            for (lead_in, next) in (1..40).flat_map(|n| [(n, 1.0), (n, 0.0), (n, -1.0)]) {
                let walk = |pause: usize| {
                    let (mut t, speed) = walker(gait);
                    t.go(speed, lead_in).go(next * speed, 1);
                    let before = look(&t);
                    for _ in 0..pause {
                        t.clock += DT;
                        let mut f = frame(t.clock, &t.w, &[]);
                        f.paused = true;
                        t.a.listen(&f);
                        t.a.run_out(t.clock);
                        assert_eq!(look(&t), before, "{gait} nach {lead_in}, dann {next}");
                    }
                    t.go(next * speed, 3);
                    (t.anim().to_string(), t.fig().phase)
                };
                assert_eq!(walk(5), walk(0), "{gait} nach {lead_in}, dann {next}: danach");
            }
        }
    });
}

#[test]
fn kein_wechsel_versetzt_den_koerper() {
    painted(|| {
        for lead_in in 1..30 {
            let (mut t, _) = walker(ANIM_RUN);
            for (speed, far) in [(3.0, 500.0), (3.0, 0.0), (3.0, 500.0), (1.5, 500.0), (3.0, 0.0)] {
                t.w.troops[0].job = if speed < 2.0 { None } else { job("gather") };
                t.w.enemies[0].x = t.w.troops[0].x + far;
                t.go(speed, lead_in);
            }
            t.go(0.0, 5).go(-3.0, lead_in).go(0.0, 3).go(3.0, lead_in);
            assert!(t.back < STILL, "Vorlauf {lead_in}: {} zurück", t.back);
            assert!(t.leap < PIXEL, "Vorlauf {lead_in}: Satz um {}", t.leap);
        }
    });
}

#[test]
fn langsam_am_feind_ist_kein_lauf() {
    painted(|| {
        // Der Gegner steht an der Mauer, die Gefahr ist vorbei: Der Bauer bummelt im Nachlauf zwischen 8 und 10 Units
        let mut t = Trip::new(troop("peasant", 0.0)).foe(-7.0, 1.0);
        assert_eq!(t.go(3.0, 5).anim(), ANIM_RUN, "Feind in Hörweite");
        t.w.troops[0].x = 2.0;
        assert_eq!(t.go(1.5, 12).anim(), STROLL, "Bummeln bleibt Gehen");
        t.w.troops[0].job = job("gather");
        assert_eq!(t.go(1.5, 6).anim(), BRISK, "mit Aufgabe");
        t.w.troops[0].x = 0.0;
        assert_eq!(t.go(3.0, 12).anim(), ANIM_RUN, "volles Tempo am Feind");
    });
}

#[test]
fn wer_getroffen_flieht_laeuft_bis_er_da_ist() {
    painted(|| {
        let mut t = Trip::new(troop("peasant", 0.0)).foe(-30.0, 1.0);
        t.w.troops[0].fleeing = true;
        assert_eq!(t.go(3.0, 5).anim(), ANIM_RUN, "der Feind blieb zurück");
        t.w.troops[0].fleeing = false;
        t.w.troops[0].shelter = 2;
        assert_eq!(t.go(3.0, 8).anim(), BRISK, "Schutzplatz ohne Feind");
    });
}

#[test]
fn alter_schutzplatz_zaehlt_nur_fuer_buerger() {
    painted(|| {
        let mut t = Trip::new(troop("warrior", 0.0));
        t.w.troops[0].shelter = 3;
        t.go(3.5, 4).go(1.5, 14);
        assert_eq!(t.anim(), STROLL, "folgt einem langsamen König");
    });
}

#[test]
fn nach_dem_anhalten_steht_er_fast_an_seinem_platz() {
    painted(|| {
        for lead_in in 1..40_u8 {
            let (mut t, speed) = walker(BRISK);
            t.w.troops[0].target_x = f64::from(lead_in) * speed * DT;
            t.go(speed, lead_in.into()).go(0.0, 20);
            assert_eq!(t.anim(), ANIM_ATTACK, "er arbeitet am Ziel");
            let x = t.w.troops[0].x;
            let aside = t.fig().place(x) - x;
            assert!((-STILL..=ASIDE + STILL).contains(&aside), "Vorlauf {lead_in}: {aside}");
        }
    });
}

#[test]
fn der_letzte_schritt_verblasst_ueber_dem_stand() {
    painted(|| {
        let (mut t, speed) = walker(STROLL);
        t.go(speed, 9);
        while t.anim() != ANIM_IDLE {
            t.go(0.0, 1);
        }
        assert!(t.fig().walk.fresh, "die Ruhe beginnt mit ihrem ersten Bild");
        let rest = |t: &mut Trip, late: f64| {
            t.a.run_out(t.clock + late);
            t.fig().walk.fade.map(|f| (f.anim, f.rest))
        };
        let (anim, first) = rest(&mut t, -DT).expect("altes Bild");
        assert_eq!((anim, first), (STROLL, 1.0), "zuerst deckt das alte Bild");
        let now = rest(&mut t, 0.0).expect("altes Bild").1;
        assert!(0.0 < now && now < 1.0, "{now}");
        assert_eq!(rest(&mut t, 0.2).expect("altes Bild").1, 0.0, "nach 0,12 s ist es weg");
        t.go(speed, 1);
        assert_eq!(
            t.fig().walk.fade.map(|f| f.anim),
            Some(ANIM_IDLE),
            "Losgehen aus der Ruhe"
        );
        t.go(-speed, 1).go(0.0, 1);
        assert!(!t.fig().walk.fresh);
    });
}

#[test]
fn auf_dem_turm_gibt_es_kein_auslaufen() {
    painted(|| {
        let mut t = Trip::new(troop("archer", 0.0));
        t.go(3.5, 7);
        let x = t.w.troops[0].x;
        t.w.sites.push(Site {
            id: 5,
            x,
            ..Site::default()
        });
        t.w.troops[0].tower_id = Some(5);
        t.go(0.0, 1);
        assert_eq!(t.anim(), ANIM_IDLE);
        let fg = t.fig();
        assert!((fg.place(x) - fg.side - x).abs() < STILL);
    });
}

#[test]
fn ein_feind_schreckt_nur_auf_seiner_stufe() {
    painted(|| {
        let mut t = Trip::new(troop("peasant", 0.0));
        let mut deep = world(0.0, &[(9, "greedling", false, 0.5)]);
        deep.enemies[0].hp = 1.0;
        deep.troops.push(troop("peasant", 0.0));
        for _ in 0..8 {
            t.clock += DT;
            for w in [&mut t.w, &mut deep] {
                w.troops[0].x += 3.0 * DT;
                w.time += DT;
            }
            deep.vals.clone_from(&t.w.vals);
            deep.weather_speed = 1.0;
            let mut f = frame(t.clock, &t.w, &[]);
            f.stages.push(Stage {
                index: 1,
                level: "forest".into(),
                world: Some(Rc::new(deep.clone())),
                ..Stage::default()
            });
            t.a.listen(&f);
        }
        assert_eq!(t.anim(), BRISK);
        let below = Key {
            stage: 1,
            class: Class::Troop,
            id: 1,
        };
        assert_eq!(t.a.figs[&below].pose.anim, ANIM_RUN);
    });
}

#[test]
fn ein_weiter_satz_ist_kein_schritt() {
    painted(|| {
        let (mut t, speed) = walker(BRISK);
        t.go(speed, 9);
        let phase = t.fig().phase;
        t.w.troops[0].x += 40.0;
        t.go(0.0, 1);
        assert_eq!(t.fig().phase, phase, "Stufenwechsel oder Laden");
        let x = t.w.troops[0].x;
        assert!((t.fig().place(x) - x).abs() < STILL);
    });
}
