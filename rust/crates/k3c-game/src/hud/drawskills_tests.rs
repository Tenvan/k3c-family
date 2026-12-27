//! Skill-Seite: gilt auch, wenn ein Kranz fehlt, steht für zwei Spieler zugleich, schweigt in der Pause und blendet weich ein.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::{NullCanvas, TexId};

use crate::art::{Clip, Config, Library, Painted};
use crate::hud::Hud;
use crate::hud::skillmenu::MenuState;
use crate::hud::testutil::{StubView, painted_hud, two_players};
use crate::view::cell::{Cell, rect};
use crate::view::frame::Frame;

fn sheet(t: u32) -> Clip {
    Clip {
        tex: TexId(t),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 10.0,
        h: 10.0,
        columns: 1,
        foot: (5.0, 5.0),
        density: 1.0,
        stride: 0.0,
    }
}

fn hud_with_rims() -> Hud {
    hud_without("")
}

/// Wie `hud_with_rims`, ohne das Blatt `gone`.
fn hud_without(gone: &str) -> Hud {
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Dateien");
    let m = "anzeige/medaillon";
    let all = ["kranz", "kranz-silber", "kranz-dunkel", "wahl", "taunt"];
    let mut t = 0;
    lib.painted = Some(Rc::new(Painted::of(all.map(|s| {
        t += 1;
        (m, if s == gone { "fehlt" } else { s }, sheet(t))
    }))));
    Hud::new(Some(Rc::new(RefCell::new(lib))), Box::new(StubView))
}

/// Beide Spieler öffnen das Menü; zurück kommt der Stand nach `ticks` Takten.
fn open(h: &mut Hud, ticks: usize) -> Frame {
    let (_, mut f) = two_players(2);
    h.cells = 2;
    f.clock = 1.0;
    h.listen(&f);
    for st in &mut h.seats[..2] {
        st.menu = MenuState {
            open: true,
            cursor: 3,
            ..MenuState::default()
        };
    }
    for _ in 0..ticks {
        f.clock += 1.0 / 30.0;
        h.listen(&f);
    }
    f
}

fn draw(h: &mut Hud, player: i64) -> NullCanvas {
    let mut c = NullCanvas::default();
    let top = 540 * player;
    let cell = Cell {
        player,
        index: player,
        rect: rect(0, top, 1920, top + 540),
        ..Cell::default()
    };
    h.draw_cell(&mut c, &cell);
    c
}

#[test]
fn beide_spieler_sehen_ihre_seite() {
    with_profile("k2c", || {
        let mut h = hud_with_rims();
        open(&mut h, 15);
        for p in 0..2 {
            let skills = h.seats[p].entries.iter().filter(|e| e.id != "respec").count() as u64;
            let c = draw(&mut h, p as i64);
            // Je Medaillon Email und Kranz, dazu der dunkle Verlauf in Streifen
            assert!(c.sprites >= 2 * skills && c.rects > 100, "{} {}", c.sprites, c.rects);
            assert!(!h.seats[p].page.text.is_empty());
        }
    });
}

/// Fehlt ein einzelner Kranz oder jedes Blatt, steht die Seite trotzdem: Verlauf und Medaillons ohne diesen Kranz.
#[test]
fn ohne_einzelnen_kranz_bleibt_die_seite() {
    let mut whole = hud_with_rims();
    open(&mut whole, 15);
    let all = draw(&mut whole, 0);
    for gone in ["kranz", "kranz-silber", "kranz-dunkel", "wahl"] {
        let mut h = hud_without(gone);
        open(&mut h, 15);
        let c = draw(&mut h, 0);
        assert_eq!(c.rects, all.rects, "ohne {gone}: Verlauf und Zeilen");
        assert!(
            c.sprites > all.sprites / 2,
            "ohne {gone}: {} von {}",
            c.sprites,
            all.sprites
        );
    }
    let mut h = painted_hud();
    open(&mut h, 15);
    assert!(draw(&mut h, 0).rects > 100, "ganz ohne Blätter");
}

#[test]
fn pause_und_einblenden() {
    with_profile("k2c", || {
        let mut h = hud_with_rims();
        let mut f = open(&mut h, 1);
        let first = h.seats[0].lean.skills.alpha();
        assert!(first > 0.0 && first < 0.1, "blendet ein: {first}");
        f.paused = true;
        h.listen(&f);
        let c = draw(&mut h, 0);
        assert_eq!((c.sprites, c.rects), (0, 0), "die Pause hat den Schirm");
        f.paused = false;
        h.seats[0].menu.open = false;
        f.clock += 1.0 / 30.0;
        h.listen(&f);
        assert!(h.seats[0].lean.skills.gone(), "öffnet beim nächsten Mal wieder weich");
    });
}
