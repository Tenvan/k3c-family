//! Zuordnung und Lage der gemalten Lade- und Weltbilder (B-1383).

use k3c_platform::{Rect, TexId};

use super::worldview::crop;
use super::{Clip, LAYERS, WorldViews, place, shift};

/// Die hintere Lage, wie das Manifest sie nennt: 2024 × 1142 Punkte, Fußpunkt in der Bildmitte.
fn back() -> Clip {
    Clip {
        tex: TexId(1),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 2024.0,
        h: 1142.0,
        columns: 1,
        foot: (1012.0, 571.0),
        density: 45.3,
        stride: 0.0,
    }
}

/// Jede Welt und jede Tiefe hat ein gemaltes Bild; an der Oberfläche gilt das der Welt, ersatzweise `standard`.
#[test]
fn jedes_ladebild_ist_gemalt() {
    let v = WorldViews::shared();
    for w in ["standard", "sengoku", "nil", "britannien"] {
        let view = v.of(w).expect("Welt");
        assert_eq!(v.loading("forest", w), format!("weltbilder/{w}"));
        assert_eq!(view.card, format!("weltbilder/{w}-karte"));
        assert_eq!(view.trophy, format!("weltbilder/trophaee-{w}"));
        for deep in ["cave", "mine", "ironhold", "crystal"] {
            assert_eq!(v.loading(deep, w), format!("weltbilder/{deep}"), "Abstieg");
        }
    }
    assert_eq!(v.loading("forest", "eigene"), "weltbilder/standard");
    assert_eq!(WorldViews::default().loading("forest", "nil"), "");
}

/// 1:1 bei 1080p, sonst deckend: keine Ränder bei 16:9, 16:10, im halben Bild und klein, auch bei vollem Versatz.
#[test]
fn bild_deckt_jede_flaeche() {
    let full = place(&back(), Rect::new(0.0, 0.0, 1920.0, 1080.0), 0.0);
    assert_eq!((full.x, full.y, full.w, full.h), (-52.0, -31.0, 2024.0, 1142.0), "1:1");
    let areas = [
        Rect::new(0.0, 0.0, 1920.0, 1080.0),
        Rect::new(0.0, 0.0, 1920.0, 1200.0),
        Rect::new(960.0, 0.0, 960.0, 1080.0),
        Rect::new(0.0, 540.0, 1920.0, 540.0),
        Rect::new(0.0, 0.0, 1280.0, 720.0),
    ];
    for a in areas {
        for dx in [-LAYERS[0].1, 0.0, LAYERS[0].1] {
            let r = place(&back(), a, dx);
            assert!(r.x <= a.x && r.y <= a.y, "{a:?}: {r:?}");
            assert!(r.x + r.w >= a.x + a.w && r.y + r.h >= a.y + a.h, "{a:?}: {r:?}");
        }
    }
    let half = place(&back(), areas[2], 0.0);
    assert!((half.x + half.w / 2.0 - 1440.0).abs() < 1e-3, "mittlerer Ausschnitt");
}

/// Ein halbes Bild bekommt nur den mittleren Ausschnitt, nichts ragt in die andere Hälfte.
#[test]
fn halbes_bild_wird_beschnitten() {
    let area = Rect::new(960.0, 0.0, 960.0, 1080.0);
    let (src, to) = crop(back().src(0), place(&back(), area, 0.0), area).expect("sichtbar");
    assert_eq!(to, area);
    assert_eq!(
        (src.x, src.y, src.w, src.h),
        (532.0, 31.0, 960.0, 1080.0),
        "mittlerer Ausschnitt"
    );
    assert!(crop(src, Rect::new(0.0, 0.0, 10.0, 10.0), area).is_none());
}

/// Hinten ±8, mitte ±16, vorn ±32 Punkte, langsam.
#[test]
fn lagen_schwanken_begrenzt() {
    assert_eq!(LAYERS.map(|l| l.1), [8.0, 16.0, 32.0]);
    assert!((shift(6.0, 32.0) - 32.0).abs() < 1e-3);
    assert!((shift(18.0, 32.0) + 32.0).abs() < 1e-3);
    assert!(shift(1.0 / 60.0, 32.0).abs() < 0.2, "kaum je Bild");
}
