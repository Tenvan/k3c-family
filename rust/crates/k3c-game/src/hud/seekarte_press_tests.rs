//! B-1434: Nimmt das Schiff Münzen (Laderaum), öffnet Tippen die Seekarte und Halten zahlt.

use super::Hud;
use super::hints::{HintKind, hint_text};
use super::seekarte_input::HOLD_TICKS;
use super::testutil::{HudSession, ShipView, hud, open_switch, pay_input, sea_world, set_world};
use crate::view::frame::{CueKind, Frame};
use crate::view::input::Action::{self, Confirm, Home, SkillMenu};
use crate::view::roles::{Overlay, OverlayStep};
use k3c_sim::state::{Crown, World};

/// Beide Monarchen am Schiff, offener Wechselpunkt, der Laderaum ist zu bezahlen.
struct Pier {
    w: World,
    f: Frame,
    h: Hud,
    s: HudSession,
}

fn pier(h: Hud) -> Pier {
    let (mut w, f) = sea_world();
    let mut sw = open_switch("");
    sw.manual = true;
    w.island_switch = Some(sw);
    let mut p = Pier {
        w,
        f,
        h,
        s: HudSession::default(),
    };
    p.show();
    p
}

fn paying() -> Pier {
    pier(Hud::new(None, Box::new(ShipView)))
}

impl Pier {
    fn show(&mut self) {
        set_world(&mut self.f, &self.w);
        self.h.listen(&self.f);
    }
    fn step(&mut self, pay: [bool; 2], a: &[Action], b: &[Action]) -> OverlayStep {
        self.h.update(&pay_input(pay[0], pay[1], a, b), &self.f, &mut self.s)
    }
    /// Ein Takt nur für Spieler `p`: Taste gehalten, Flanken `acts`.
    fn one(&mut self, p: usize, pay: bool, acts: &[Action]) -> OverlayStep {
        let mut held = [false; 2];
        held[p] = pay;
        if p == 0 {
            self.step(held, acts, &[])
        } else {
            self.step(held, &[], acts)
        }
    }
    fn open(&self) -> [bool; 2] {
        [self.h.seats[0].sea.open, self.h.seats[1].sea.open]
    }
}

/// AC-01: Tippen öffnet beim Loslassen. Bis dahin ist jeder Takt verbraucht, es erreicht also kein `pay` die Simulation.
#[test]
fn tippen_oeffnet_beim_loslassen() {
    for p in 0..2 {
        let mut t = paying();
        let st = t.one(p, true, &[Confirm]);
        assert!(st.consumed[p] && st.cues.is_empty() && !t.open()[p], "Druck {p}");
        for _ in 1..HOLD_TICKS {
            assert!(t.one(p, true, &[]).consumed[p], "keine Münze beim Tippen {p}");
        }
        let st = t.one(p, false, &[]);
        assert!(st.consumed[p] && t.open()[p] && !t.open()[1 - p], "offen {p}");
        let said: Vec<_> = st.cues.iter().map(|c| (c.kind, c.player)).collect();
        assert_eq!(said, [(CueKind::ChartOpened, p as i64)]);
        assert!(t.s.picks.is_empty(), "Öffnen wählt nicht");
    }
}

/// AC-01: Halten gibt die Eingabe nach der Schwelle frei, die Karte bleibt auch beim Loslassen zu.
#[test]
fn halten_zahlt_und_oeffnet_nicht() {
    for p in 0..2 {
        let mut t = paying();
        t.one(p, true, &[Confirm]);
        for _ in 1..HOLD_TICKS {
            t.one(p, true, &[]);
        }
        for _ in 0..20 {
            assert!(!t.one(p, true, &[]).consumed[p], "zahlt {p}");
        }
        assert!(!t.one(p, false, &[]).consumed[p] && t.open() == [false; 2], "zu {p}");
        t.one(p, true, &[Confirm]);
        t.one(p, false, &[]);
        assert!(t.open()[p], "danach öffnet Tippen wieder");
    }
}

#[test]
fn beide_gleichzeitig_einer_tippt_einer_haelt() {
    let mut t = paying();
    t.step([true; 2], &[Confirm], &[Confirm]);
    let st = t.step([false, true], &[], &[]);
    assert!(st.consumed[0] && st.consumed[1] && t.open() == [true, false]);
    for _ in 2..HOLD_TICKS {
        t.step([false, true], &[], &[]);
    }
    let st = t.step([false, true], &[], &[]);
    assert!(st.consumed[0] && !st.consumed[1], "die Karte links, die Zahlung rechts");
}

/// AC-02: Ohne Laderaum, mit Enter (kein `pay`) oder außerhalb der Zahl-Reichweite öffnet der Druck im selben Takt.
#[test]
fn sonst_oeffnet_der_druck_sofort() {
    let mut t = pier(hud());
    t.one(0, true, &[Confirm]);
    assert!(t.open()[0], "nichts zu bezahlen");
    let mut t = paying();
    t.one(0, false, &[Confirm]);
    assert!(t.open()[0], "Enter zahlt nicht");
    let mut t = paying();
    t.w.players[0].x = 52.5; // Steg 3 Units, Zahl-Reichweite 2
    t.show();
    t.one(0, true, &[Confirm]);
    assert!(t.open()[0], "am Steg, aber zu weit zum Zahlen");
}

#[test]
fn schon_gehaltene_taste_zaehlt_als_halten() {
    let mut t = paying();
    for _ in 0..2 * HOLD_TICKS {
        assert!(!t.one(0, true, &[]).consumed[0]);
    }
    t.one(0, false, &[]);
    assert_eq!(t.open(), [false; 2]);
}

/// Der Mitspieler bezahlt fertig, während die Taste noch gemessen wird: Es gibt nur noch die Karte.
#[test]
fn mitspieler_zahlt_fertig() {
    let mut t = paying();
    t.one(0, true, &[Confirm]);
    t.w.sites.iter_mut().for_each(|s| s.upgrade = "waitingWorker".into());
    t.show();
    assert!(t.one(0, true, &[]).consumed[0] && t.open()[0]);
}

#[test]
fn abbruch_verwirft_den_druck() {
    for name in ["Steg", "Krone", "Gerät", "Wechselpunkt", "Skill-Menü", "Pause"] {
        let mut t = paying();
        t.w.skill_points = 1;
        t.show();
        t.one(0, true, &[Confirm]);
        assert_eq!(t.h.seats[0].sea.press, 1, "{name}");
        let mut acts: &[Action] = &[];
        match name {
            "Steg" => t.w.players[0].x = 80.0,
            "Krone" => t.w.players[0].crown = Some(Crown::default()),
            "Gerät" => t.f.seats[0].lost = true,
            "Wechselpunkt" => t.w.island_switch = None,
            "Skill-Menü" => acts = &[SkillMenu],
            _ => acts = &[Home],
        }
        t.show();
        let st = t.one(0, true, acts);
        assert_eq!(t.h.seats[0].sea.press, 0, "{name}");
        assert_eq!(st.consumed[0], name == "Skill-Menü", "{name}");
        t.one(0, false, &[]);
        assert!(!t.open()[0], "{name}: öffnet nicht nachträglich");
    }
}

/// AC-03: Der Hinweis nennt beide Wege, solange der Laderaum zu bezahlen ist.
#[test]
fn hinweis_nennt_tippen_und_halten() {
    let mut t = paying();
    let kinds = |t: &Pier| [t.h.seats[0].hint_kind, t.h.seats[1].hint_kind];
    assert_eq!(kinds(&t), [HintKind::SeaChartHold; 2]);
    assert!(HintKind::SeaChartHold.acts(), "mit Taste davor");
    for (lang, want) in [
        ("de", "Seekarte · halten: Laderaum"),
        ("en", "Sea chart · hold: cargo hold"),
    ] {
        let k = super::hints::action_hint(lang, &t.w, &t.w.players[0], &ShipView);
        assert_eq!(hint_text(&k), want);
    }
    t.w.players[1].x = 52.5;
    t.show();
    assert_eq!(
        kinds(&t),
        [HintKind::SeaChartHold, HintKind::SeaChart],
        "zu weit zum Zahlen"
    );
    t.w.sites.iter_mut().for_each(|s| s.upgrade = "waitingWorker".into());
    t.show();
    assert_eq!(kinds(&t), [HintKind::SeaChart; 2], "bezahlt");
}
