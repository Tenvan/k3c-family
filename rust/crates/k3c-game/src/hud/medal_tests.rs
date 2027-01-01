//! Medaillons: Zeiger läuft von voll nach leer, blitzt einmal, verschwindet; unbenutzte Plätze bleiben leer.

use super::*;

const DT: f64 = 1.0 / 30.0;

fn slots(cooldowns: [f64; 4]) -> [SlotView; SLOTS] {
    let skills = ["taunt", "heal", "", "meteor"];
    std::array::from_fn(|i| SlotView {
        skill: skills.get(i).unwrap_or(&"").to_string(),
        cooldown: cooldowns.get(i).copied().unwrap_or_default(),
    })
}

#[test]
fn zeiger_laeuft_und_blitzt() {
    let mut m = Medals::default();
    m.step(&slots([0.0; 4]), DT);
    assert!(m.count() == 0 && m.fade.gone(), "bereit: nichts zu sehen");
    let mut last = 1.0;
    for i in 0..60 {
        m.step(&slots([2.0 - f64::from(i) * DT, 0.0, 9.0, 0.0]), DT);
        let s = m.list[0].share(0.0);
        assert!(s <= last && last - s < 0.02, "{last} auf {s}");
        last = s;
    }
    assert_eq!(m.count(), 1, "nur der benutzte Skill, der leere Platz zählt nicht");
    assert!(m.list[0].flash() == 0.0 && m.fade.alpha() > 0.99);
    m.step(&slots([0.0; 4]), DT);
    assert!(m.list[0].flash() > 0.9 && m.list[0].share(0.0) == 0.0);
    for _ in 0..60 {
        m.step(&slots([0.0; 4]), DT);
    }
    assert!(m.count() == 0 && m.fade.gone());
}

#[test]
fn erneute_benutzung_beginnt_voll() {
    let mut m = Medals::default();
    m.step(&slots([10.0, 0.0, 0.0, 0.0]), DT);
    m.step(&slots([4.0, 0.0, 0.0, 0.0]), DT);
    assert!((m.list[0].share(0.0) - 0.4).abs() < 1e-9);
    assert!(m.list[0].share(-DT) > 0.4, "zwischen den Takten läuft er mit");
    m.step(&slots([8.0, 0.0, 0.0, 0.0]), DT);
    assert_eq!(m.list[0].share(0.0), 1.0);
}
