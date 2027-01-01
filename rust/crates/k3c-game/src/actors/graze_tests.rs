//! B-1526: Grasen, Flimmern und Aufblitzen des stehenden Reittiers.

use super::*;
use crate::actors::painted::painted_gait;

fn at(graze_for: f64, stamina_used: f64) -> Player {
    Player {
        graze_for,
        stamina_used,
        ..Player::default()
    }
}

#[test]
fn kopf_senkt_sich_erst_nach_kurzem_halt() {
    assert!(!grazes(&at(0.0, 5.0)) && !grazes(&at(SETTLE - 0.1, 5.0)));
    assert!(grazes(&at(SETTLE, 5.0)), "auch ohne verbrauchte Ausdauer ruht das Tier");
    assert!(grazes(&at(SETTLE, 0.0)));
}

#[test]
fn losreiten_beendet_es_im_selben_takt() {
    let p = Player {
        vx: 3.0,
        ..at(9.0, 5.0)
    };
    assert!(!grazes(&p) && painted_gait(p.vx).anim != GRAZE);
    let mut r = Rest::default();
    r.follow(&at(4.0, 2.0), 1.0);
    assert!(r.aura() > 0.0);
    r.follow(&at(0.0, 2.0), 1.1);
    assert!(r.aura() <= 0.0 && r.flash(1.1) <= 0.0);
}

#[test]
fn volle_ausdauer_blitzt_genau_einmal() {
    let mut r = Rest::default();
    r.follow(&at(3.0, 0.4), 10.0);
    assert!(r.flash(10.0) <= 0.0, "noch nicht voll");
    r.follow(&at(3.1, 0.0), 10.1);
    assert!(r.flash(10.1 + RISE) > 0.99 && r.aura() <= 0.0);
    for i in 0..40 {
        r.follow(&at(3.2, 0.0), 10.2 + 0.1 * f64::from(i));
    }
    assert!(r.flash(10.11 + RISE + FALL) <= 0.0, "danach ist Ruhe");
    let mut fresh = Rest::default();
    fresh.follow(&at(3.0, 0.0), 1.0);
    assert!(fresh.flash(1.05) <= 0.0, "wer nichts verbraucht hat, blitzt nicht");
}

#[test]
fn schleife_hebt_den_kopf_nicht() {
    let c = Clip {
        tex: k3c_platform::TexId(0),
        glow: None,
        frames: 13,
        fps: 4.0,
        w: 1.0,
        h: 1.0,
        columns: 1,
        foot: (0.0, 0.0),
        density: 1.0,
        stride: 0.0,
    };
    let seen: Vec<i64> = (0..60).map(|i| graze_frame(&c, f64::from(i) * 0.25 + 0.01)).collect();
    assert_eq!(seen[..4], [0, 1, 2, 3]);
    assert!(seen[3..].iter().all(|i| (LOWERING..13).contains(i)), "{seen:?}");
    assert!(
        seen[13..].contains(&LOWERING) && seen[13..].contains(&12),
        "die Schleife läuft weiter"
    );
}

/// Beide Lichter liegen in jeder Ebene bereit, sonst bliebe die Erholung unsichtbar.
#[test]
fn licht_der_erholung_ist_immer_geladen() {
    for id in [SHINE, MOTE] {
        assert!(crate::art::effect_sheets::NEEDED.contains(&(id, ANIM_IDLE)), "{id}");
    }
}
