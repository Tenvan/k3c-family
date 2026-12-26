//! Tests von `mouse.rs`: ein Klick gilt genau einen Takt, ohne Zeiger keiner; Umrechnung je Seitenverhältnis.

use super::to_logical;
use crate::{Frame, InputState};

#[test]
fn klick_gilt_genau_einen_takt() {
    let mut i = InputState::new();
    i.mouse.move_to(10.0, 20.0);
    assert_eq!(i.mouse.clicked, None, "Bewegen ist kein Klick");
    i.mouse.click();
    i.mouse.move_to(30.0, 40.0);
    assert_eq!(i.mouse.clicked, Some((10.0, 20.0)), "Stelle beim Drücken");
    i.end_step();
    assert_eq!((i.mouse.at, i.mouse.clicked), (Some((30.0, 40.0)), None));
}

#[test]
fn ohne_zeiger_kein_klick() {
    let mut i = InputState::new();
    i.mouse.click();
    assert_eq!(i.mouse.clicked, None, "Zeiger nie gesehen");
    i.mouse.move_to(1.0, 2.0);
    i.mouse.click();
    i.mouse.leave();
    i.mouse.click();
    assert_eq!(i.mouse.clicked, Some((1.0, 2.0)), "der Klick davor bleibt bis zum Takt");
    i.end_step();
    i.mouse.click();
    assert_eq!(i.mouse.clicked, None, "Zeiger draußen");
}

/// Die Mitte des Fensters ist die Mitte der Zeichenfläche: 16:9, 21:9 und 4:3; die Ecke rechts unten ihr Ende.
#[test]
fn umrechnung_je_seitenverhaeltnis() {
    for (size, width) in [((1280, 720), 1920.0), ((3440, 1440), 2580.0), ((1024, 768), 1440.0)] {
        let mut f = Frame::new();
        f.set_window(size.0, size.1);
        assert_eq!(f.width(), width, "{size:?}");
        let (w, h) = (f64::from(size.0), f64::from(size.1));
        let at = |x: f64, y: f64| to_logical((x, y), size, f.width());
        assert_eq!(at(w / 2.0, h / 2.0), Some((width / 2.0, 540.0)), "{size:?}");
        assert_eq!(at(w, h), Some((width, 1080.0)), "{size:?}");
    }
    assert_eq!(to_logical((5.0, 5.0), (0, 0), 1200.0), None, "minimiert");
}
