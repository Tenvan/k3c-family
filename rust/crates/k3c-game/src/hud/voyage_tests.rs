//! Schiffsfahrt beim Inselwechsel (B-977, Port von `native/k3c-game/hud/voyage_test.go`): Karte der Fahrt, Fahrt nicht
//! zeichenbar, keine Eingabe. Lage und Kurs des Schiffs prüfen `seachart_layout_tests.rs` und `seachart_tests.rs`.

use k3c_platform::NullCanvas;

use super::seekarte::SeaKind;
use super::testutil::{HudSession, hud, input, painted_hud, two_players};
use super::voyage::*;
use crate::view::frame::{Frame, RouteIsland};
use crate::view::input::Action::{Back, Menu};
use crate::view::layer::Drawer;
use crate::view::roles::Overlay;
use crate::view::voyage::{Voyage, VoyageDrawer};

/// Karte der Aufnahme: jede Welt-Miniatur, alle Zustände, drei Reihen in der mittleren Etappe (Go: `shotRoute`).
fn shot_route() -> Vec<RouteIsland> {
    let isl = |id: &str, name: &str, etappe, world: &str, stages, chunks| RouteIsland {
        id: id.to_string(),
        name: name.to_string(),
        etappe,
        world: world.to_string(),
        stages,
        chunks,
        ..RouteIsland::default()
    };
    vec![
        isl("gruenhain", "Grünhain", 1, "standard", 2, 24),
        isl("kyoto", "Kyoto", 2, "sengoku", 3, 40),
        isl("theben", "Theben", 2, "nil", 5, 100),
        isl("avalon", "Avalon", 2, "britannien", 1, 16),
        isl("nebelkap", "Nebelkap", 3, "standard", 4, 64),
        isl("edo", "Edo", 3, "sengoku", 2, 0),
    ]
}

/// voyage_of ist die Fahrt von Grünhain nach Theben über die Karte der Aufnahme.
fn voyage_of() -> Voyage {
    Voyage {
        from: "gruenhain".to_string(),
        to: "theben".to_string(),
        done: vec!["gruenhain".to_string()],
        open: ["kyoto", "theben", "avalon"].map(String::from).to_vec(),
        duration: 3.0,
        ..Voyage::default()
    }
}

/// `var _ view.VoyageDrawer = (*hud)(nil)`: Der Drawer des HUD ist ein `VoyageDrawer`.
#[test]
fn hud_drawer_is_voyage_drawer() {
    let d = super::new_pending(None);
    let _: &dyn VoyageDrawer = &d;
    let _: &dyn Drawer = &d;
}

/// Die Karte der Fahrt: Start und Ziel an ihrem Platz, Start abgeschlossen und ohne Schiff am Liegeplatz, Ziel gewählt,
/// die übrigen Ziele bleiben Ziele, kein Cursor. Ein zweiter Aufruf mit derselben Fahrt baut nicht neu.
#[test]
fn voyage_view_builds_map() {
    let (mut y, route, v) = (VoyageView::default(), shot_route(), voyage_of());
    assert!(y.build("de", &route, &v), "Karte der Fahrt nicht gebaut");
    assert_eq!(y.from, SeaSpot { col: 0, lane: 0 }, "Start");
    assert_eq!(y.to, SeaSpot { col: 1, lane: 1 }, "Ziel");
    check_voyage_nodes(&y);
    y.sea.rows.clear(); // ein Neubau füllte sie wieder
    assert!(
        y.build("de", &route, &v) && y.sea.rows.is_empty(),
        "unveränderte Fahrt baut neu"
    );
    assert!(
        y.build("en", &route, &v) && !y.sea.rows.is_empty(),
        "Sprachwechsel baut nicht neu"
    );
}

/// B-977/R5: Ohne Route, mit unbekannter Insel, ohne abgeschlossenen Start oder ohne Schrift ist die Fahrt nicht zu
/// zeichnen (game zeigt den Ladebildschirm).
#[test]
fn voyage_not_ready() {
    type Edit = fn(&mut Voyage);
    let cases: [(&str, bool, Edit); 6] = [
        ("ohne Route", false, |_| {}),
        ("Ziel unbekannt", true, |v| v.to = "atlantis".to_string()),
        ("Start unbekannt", true, |v| {
            v.from = "atlantis".to_string();
            v.done = vec!["atlantis".to_string()];
        }),
        ("Start nicht abgelegt", true, |v| v.done.clear()),
        ("Start gleich Ziel", true, |v| v.to = v.from.clone()),
        ("ohne Ziel", true, |v| v.to.clear()),
    ];
    for (name, with_route, edit) in cases {
        let (mut y, mut v) = (VoyageView::default(), voyage_of());
        edit(&mut v);
        let route = if with_route { shot_route() } else { Vec::new() };
        assert!(!y.build("de", &route, &v), "{name}: Karte gebaut");
    }
    let d = super::new_pending(None);
    let f = Frame {
        route: shot_route(),
        ..Frame::default()
    };
    let mut c = NullCanvas::default();
    assert!(
        !d.voyage_ready(&f, &voyage_of()) && !d.draw_voyage(&mut c, &f, &voyage_of()),
        "ohne Schrift: Fahrt bereit oder gezeichnet"
    );
    assert_eq!(
        (c.rects, c.sprites, c.texts),
        (0, 0, 0),
        "nichts gezeichnet, wenn nicht bereit"
    );
}

/// checkVoyageNodes prüft die Inseln der Karte der Fahrt von Grünhain nach Theben.
fn check_voyage_nodes(y: &VoyageView) {
    let at = |s: SeaSpot| &y.sea.rows[s.col].nodes[s.lane];
    let (from, to) = (at(y.from), at(y.to));
    assert!(
        from.kind == SeaKind::Done && !from.current && to.chosen && to.kind == SeaKind::Target,
        "Start {from:?}, Ziel {to:?}"
    );
    for n in y.sea.rows.iter().flat_map(|r| &r.nodes) {
        assert!(
            !n.cursor && !n.current,
            "{}: Cursor {}, Schiff {}",
            n.id,
            n.cursor,
            n.current
        );
        let want = ["kyoto", "theben", "avalon"].contains(&n.id.as_str());
        assert_eq!(n.kind == SeaKind::Target, want, "{}: Zustand {:?}", n.id, n.kind);
    }
}

/// B und Esc: In der Fahrt (Vollbild) gibt es keine Eingabe. `Back` und `Menu` gehen an game (Pause) und werden vom HUD
/// nicht verbraucht, auch wenn die Fahrt gerade bereit ist.
#[test]
fn voyage_consumes_no_input() {
    let (_, f) = two_players(2);
    let mut h = hud();
    let mut s = HudSession::default();
    let route = shot_route();
    assert!(h.voy.build("de", &route, &voyage_of()), "Fahrt bereit");
    for acts in [&[Back][..], &[Menu][..], &[Back, Menu][..]] {
        let st = h.update(&input(acts, acts), &f, &mut s);
        assert!(!st.consumed[0] && !st.consumed[1], "{acts:?}: Eingabe verbraucht");
    }
    assert!(s.sent.is_empty() && s.picks.is_empty(), "nichts an die Session");
}

/// Die Fahrt ist bereit und steht zu jeder Zeit im Bild, auch wenn die Blätter der Karte fehlen.
#[test]
fn voyage_draws_at_any_time() {
    let mut h = painted_hud();
    let f = Frame {
        route: shot_route(),
        ..Frame::default()
    };
    assert!(h.voyage_ready(&f, &voyage_of()), "Fahrt nicht bereit");
    for t in [0.0, 1.5, 3.0, 9.0] {
        let mut c = NullCanvas::default();
        let at = Voyage {
            elapsed: t,
            ..voyage_of()
        };
        assert!(h.draw_voyage(&mut c, &f, &at), "t={t}: nicht gezeichnet");
        assert!(c.rects > 0, "t={t}: leeres Bild");
    }
}
