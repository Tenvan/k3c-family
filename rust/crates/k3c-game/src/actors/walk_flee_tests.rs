//! Laufen im Bild und Fluchttempo der Simulation (B-1420/AC-05): Beide wechseln mit derselben Angabe `Troop::near_foe`.

use std::sync::Arc;

use k3c_data::look::with_profile;
use k3c_sim::unit::step_troops;

use super::walk_tests::{DT, SLIP, Trip, job, troop};
use super::*;

/// Bauer auf dem Weg zum Schutzplatz, mit nativen Regeln und einem Feind im Abstand `foe`.
fn seeker(foe: f64) -> Trip {
    let mut t = Trip::new(troop("peasant", 0.0)).foe(foe, 1.0);
    if let Some(v) = t.w.vals.as_mut() {
        let v = Arc::make_mut(v);
        v.native_rules = true;
        if let Some(p) = v.troops.get_mut("peasant") {
            p.flee_speed_factor = 1.25;
        }
    }
    t.w.troops[0].shelter = 3;
    t
}

#[test]
fn die_simulation_sagt_wann_ein_buerger_laeuft() {
    with_profile("k2c", || {
        let mut t = seeker(5.0);
        assert_eq!(t.go(3.0, 6).anim(), BRISK, "sie rechnet noch mit dem normalen Tempo");
        t.w.troops[0].near_foe = true;
        assert_eq!(t.go(3.75, 5).anim(), ANIM_RUN);
        t.w.enemies[0].x = t.w.troops[0].x + 30.0;
        assert_eq!(t.go(3.75, 5).anim(), ANIM_RUN, "solange sie den Feind für nah hält");
        t.w.troops[0].near_foe = false;
        assert_eq!(t.go(3.0, 5).anim(), BRISK);
        assert!(t.worst < SLIP && t.back < 1e-9, "{} {}", t.worst, t.back);
    });
}

#[test]
fn aus_dem_bummeln_sofort_auf_der_flucht() {
    with_profile("k2c", || {
        for lead_in in 3..20 {
            let mut t = seeker(50.0);
            t.w.troops[0].shelter = 0;
            assert_eq!(t.go(1.5, lead_in).anim(), STROLL);
            t.w.troops[0].fleeing = true;
            assert_eq!(t.go(3.75, 4).anim(), ANIM_RUN, "Vorlauf {lead_in}");
            assert!(t.worst < SLIP, "{}", t.worst);
        }
    });
}

/// Der echte Takt: Am Rand der Hörweite wechseln Tempo und Bild zusammen, die Figur rutscht nicht. Das gilt auch für den, der
/// seine Last in die Burg rettet.
#[test]
fn bild_und_tempo_wechseln_zusammen() {
    with_profile("k2c", || {
        for load in [None, job("carry")] {
            let mut t = seeker(-40.0);
            (t.w.hub_x, t.w.cycle.phase) = (100.0, "night".into());
            let who = if load.is_some() { "Träger" } else { "ohne Last" };
            t.w.troops[0].job = load;
            let v = t.w.vals.clone().expect("Wertesatz");
            let (mut apart, mut fast) = (0, 0);
            for tick in 0..240 {
                let x = t.w.troops[0].x;
                // Der Feind holt auf, bleibt dann zurück
                t.w.enemies[0].x = x - if tick < 120 {
                    20.0 - 0.12 * f64::from(tick)
                } else {
                    0.05 * f64::from(tick)
                };
                step_troops(&mut t.w, &v, None, DT);
                let speed = (t.w.troops[0].x - x) / DT;
                t.w.troops[0].x = x; // `go` geht denselben Weg
                let runs = t.go(speed, 1).anim() == ANIM_RUN;
                fast += i32::from(runs);
                apart = if runs == (speed > 3.5) { 0 } else { apart + 1 };
                assert!(apart <= 4, "{who}, Takt {tick}: Tempo {speed}, läuft {runs}");
            }
            assert!(fast > 60, "{who} läuft {fast} Takte");
            assert!(t.worst < SLIP, "{who}: {}", t.worst);
        }
    });
}
