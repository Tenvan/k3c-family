//! Die Anzeige: was wann zu sehen ist, ohne Sprung in der Deckkraft; sie hängt an keiner Ebene und keinem Blatt.

use super::*;
use crate::hud::Hud;
use crate::hud::testutil::{StubView, hud, painted_hud, set_world, two_players};
use crate::view::frame::Event;
use crate::view::frame::{Cue, CueKind};
use k3c_data::look::with_profile;
use k3c_sim::state::{ActiveEvent, Site};
use serde_json::json;

const DT: f64 = 1.0 / 30.0;

/// Spiel zum Fortschreiben: Welt, Frame und HUD.
struct Play {
    w: World,
    f: Frame,
    h: Hud,
}

impl Play {
    fn new() -> Play {
        let (mut w, f) = two_players(0);
        w.stock.wood = 100;
        Play { w, f, h: painted_hud() }
    }

    /// `seconds` Sekunden weiter; keine Deckkraft springt. Liefert die Zeilen des Tages, die dabei standen.
    fn run(&mut self, seconds: f64) -> Vec<String> {
        let mut lines: Vec<String> = Vec::new();
        set_world(&mut self.f, &self.w);
        for _ in 0..(seconds / DT).round() as usize {
            let before = alphas(&self.h.seats[0].lean);
            self.f.clock += DT;
            self.h.listen(&self.f);
            self.f.cues.clear();
            self.f.events.clear();
            let after = alphas(&self.h.seats[0].lean);
            for (i, (a, b)) in before.iter().zip(after).enumerate() {
                assert!(
                    (a - b).abs() <= 1.5 * DT / 0.4 + 1e-9,
                    "Element {i} springt: {a} auf {b}"
                );
            }
            let day = &self.h.seats[0].lean.day;
            if !day.text.is_empty() && lines.last() != Some(&day.text) {
                lines.push(day.text.clone());
            }
        }
        lines
    }

    fn lean(&self) -> &Lean {
        &self.h.seats[0].lean
    }

    fn event(&mut self, v: &serde_json::Value) {
        self.f.events.push(Event {
            stage: 0,
            tick: 0,
            data: v.as_object().cloned().unwrap_or_default(),
        });
    }

    fn phase(&mut self, phase: &str, day: i64) {
        self.w.cycle.phase = phase.to_string();
        self.w.cycle.day = day;
    }
}

fn alphas(l: &Lean) -> [f64; 9] {
    [
        l.day.fade,
        l.tonight.fade,
        l.notes.fade,
        l.stock,
        l.medals.fade,
        l.saved,
        l.tip.fade,
        l.travel.fade,
        l.boss.fade,
    ]
    .map(|f| f.alpha())
}

fn painted(f: impl FnOnce(&mut Play)) {
    with_profile("k2c", || f(&mut Play::new()));
}

/// Es gibt nur diese Anzeige: auch in einer Ebene ohne gemalte Blätter, auch ohne Grafik.
#[test]
fn gilt_in_jeder_ebene_und_ohne_grafik() {
    painted(|p| {
        p.f.stages[0].level = "mond".to_string();
        assert_eq!(p.run(7.5).last().map(String::as_str), Some("Tag 1"), "unbekannte Ebene");
        p.h = hud();
        assert_eq!(p.run(7.5).last().map(String::as_str), Some("Tag 1"), "ohne Bibliothek");
    });
}

/// Nach dem Einstieg steht außer dem Beutel nichts mehr im Bild.
#[test]
fn ruhe_zeigt_nur_den_beutel() {
    painted(|p| {
        assert_eq!(p.run(7.5), ["Wald", "Tag 1"]);
        assert_eq!(alphas(p.lean()), [0.0; 9]);
        assert!(p.lean().eyes.fade.gone());
        assert_eq!(p.lean().coins.flying().count(), 0);
        assert!(p.run(20.0).is_empty(), "und es bleibt still");
    });
}

#[test]
fn tageswechsel_und_welle_je_eine_zeile() {
    painted(|p| {
        p.run(8.0);
        p.phase("dusk", 1);
        assert_eq!(p.run(6.0), ["Dämmerung"]);
        p.phase("night", 1);
        p.w.wave = 1;
        assert_eq!(p.run(10.0), ["Nacht", "Welle 1"]);
        p.phase("dawn", 2);
        assert_eq!(p.run(6.0), ["Tag 2"]);
        p.phase("day", 2);
        assert!(p.run(6.0).is_empty(), "Morgen und Tag sind eins");
    });
}

#[test]
fn vorrat_kurz_nach_einer_aenderung() {
    painted(|p| {
        p.run(5.0);
        p.w.stock.wood -= 40;
        p.run(1.0);
        assert!(p.lean().stock.alpha() > 0.99, "nach dem Ausgeben da");
        p.run(2.5);
        assert!(p.lean().stock.gone(), "nach 3 s und der Blende weg");
        p.w.stock.wood += 1;
        p.run(1.0);
        assert!(p.lean().stock.gone(), "Zuwachs meldet sich nicht dauernd");
        p.run(30.0);
        p.w.stock.wood += 1;
        p.run(1.0);
        assert!(p.lean().stock.alpha() > 0.99, "nach einer Weile wieder");
    });
}

#[test]
fn vorrat_steht_am_bauplatz() {
    painted(|p| {
        p.w.sites.push(Site {
            kind: "bowyer".to_string(),
            state: "built".to_string(),
            x: 30.0,
            ..Site::default()
        });
        p.run(5.0);
        assert!(p.lean().stock.gone(), "weit weg");
        p.w.players[0].x = 28.0;
        p.run(40.0);
        assert!(p.lean().stock.alpha() > 0.99, "solange er dort steht");
        assert!(p.h.seats[1].lean.stock.gone(), "nur in seiner Hälfte");
        p.w.players[0].x = 0.0;
        p.run(1.0);
        assert!(
            p.lean().stock.alpha() > 0.99,
            "auf dem Ritt zum nächsten Platz bleibt er stehen"
        );
        p.run(1.0);
        assert!(p.lean().stock.gone());
    });
}

#[test]
fn abklingzeit_nur_nach_benutzung() {
    painted(|p| {
        p.w.players[0].slots = vec!["shieldBash".to_string(), "warCry".to_string()];
        p.w.players[0].cooldowns = vec![0.0, 0.0];
        p.run(5.0);
        assert!(p.lean().medals.fade.gone(), "bereit: nichts zu sehen");
        p.w.players[0].cooldowns[0] = 4.2;
        p.run(1.0);
        assert_eq!(p.lean().medals.count(), 1, "nur der benutzte Skill");
        assert!(p.lean().medals.fade.alpha() > 0.99);
        p.w.players[0].cooldowns[0] = 0.0;
        p.run(0.2);
        assert!(p.lean().medals.list[0].flash() > 0.5, "blitzt bei „bereit“");
        p.run(2.0);
        assert!(p.lean().medals.fade.gone());
        assert!(p.h.seats[1].lean.medals.fade.gone(), "Spieler 2 sieht davon nichts");
    });
}

#[test]
fn nacht_events_einmal_zu_beginn_der_daemmerung() {
    painted(|p| {
        p.run(4.0);
        p.phase("dusk", 1);
        let moon = ActiveEvent {
            id: "bloodMoon".to_string(),
            seconds_left: 100.0,
        };
        p.w.dusk_events = vec![moon.clone()];
        p.run(1.0);
        assert_eq!(p.lean().tonight.text, "Heute Nacht: Blutmond");
        p.run(5.0);
        assert!(p.lean().tonight.fade.gone(), "danach wieder Ruhe");
        p.phase("night", 1);
        p.w.dusk_events.clear();
        p.w.night_events = vec![moon];
        p.run(1.0);
        assert!(p.lean().tonight.fade.gone(), "angekündigt ist angekündigt");
    });
}

#[test]
fn meldungen_nur_was_man_nicht_sieht() {
    painted(|p| {
        p.run(1.0);
        p.event(&json!({"type": "chest", "player": 0, "gold": 5}));
        p.event(&json!({"type": "dusk"}));
        p.run(1.0);
        assert!(p.lean().notes.fade.gone(), "Truhe und Dämmerung sieht man");
        p.event(&json!({"type": "destroyed", "kind": "wall"}));
        p.f.cues = vec![Cue {
            kind: CueKind::Denied,
            player: 1,
            text: "Zu wenig Gold".to_string(),
            ..Cue::default()
        }];
        p.run(1.0);
        assert_eq!(p.lean().notes.text, "Mauer zerstört!");
        assert_eq!(
            p.h.seats[1].lean.notes.text, "Zu wenig Gold",
            "Ablehnung nur beim Betroffenen"
        );
        p.run(3.0);
        assert!(p.lean().notes.fade.gone());
    });
}

#[test]
fn gesichert_blendet_kurz_ein() {
    painted(|p| {
        p.run(1.0);
        p.f.cues = vec![Cue {
            kind: CueKind::Saved,
            player: -1,
            ..Cue::default()
        }];
        p.run(1.0);
        assert!(p.lean().saved.alpha() > 0.99);
        p.run(2.0);
        assert!(p.lean().saved.gone());
    });
}

/// In der Pause steht die Zeit der Blenden, und ein neues Spiel fängt von vorn an.
#[test]
fn pause_und_neues_spiel() {
    painted(|p| {
        p.run(1.0);
        p.f.paused = true;
        p.run(10.0);
        assert!(p.lean().quiet && p.lean().day.fade.alpha() > 0.99);
        p.f.paused = false;
        p.run(6.0);
        assert!(!p.lean().quiet && p.lean().day.fade.gone());
        p.f.campaign.run += 1;
        p.h.listen(&p.f);
        assert_eq!(p.lean().day.fade.alpha(), 0.0);
        assert_eq!(p.run(1.0), ["Wald"]);
    });
}

/// Der Hub-Ausbau an der Burg zählt als Bauplatz, solange die Burg Münzen nimmt.
#[test]
fn burg_ist_bauplatz_beim_ausbau() {
    let mut w = World::default();
    w.castle.x = 50.0;
    assert!(at_building_site(&w, 52.0, true, &StubView));
    assert!(!at_building_site(&w, 52.0, false, &StubView) && !at_building_site(&w, 60.0, true, &StubView));
}

/// Aufgesammeltes fliegt nur zum Beutel dessen, der es bekommt; die Zahl holt den Stand der Simulation ein.
#[test]
fn muenzen_je_spieler() {
    painted(|p| {
        p.w.players[0].gold = 14;
        p.w.players[1].gold = 7;
        p.run(4.0);
        p.w.players[0].gold = 20;
        p.run(0.2);
        assert!(p.lean().coins.flying().count() > 0 && p.lean().coins.text == "14");
        assert_eq!(p.h.seats[1].lean.coins.flying().count(), 0);
        p.w.players[1].gold = 3;
        p.run(3.0);
        let shown = [0, 1].map(|i| p.h.seats[i].lean.coins.text.clone());
        assert_eq!(shown, ["20", "3"]);
    });
}

/// Zwischen zwei Takten steht das Bild höchstens einen Takt zurück.
#[test]
fn bild_zwischen_den_takten() {
    painted(|p| {
        p.run(1.0);
        let (l, now) = (p.lean(), p.f.clock);
        assert_eq!((l.lag(None), l.lag(Some(now)), l.lag(Some(now + 1.0))), (0.0, 0.0, 0.0));
        assert!((l.lag(Some(now - DT / 2.0)) + DT / 2.0).abs() < 1e-9);
        assert!((l.share(l.lag(Some(now - DT / 2.0))) - 0.5).abs() < 1e-6);
        assert!((l.lag(Some(0.0)) + DT).abs() < 1e-9, "nie weiter als ein Takt");
    });
}

#[test]
fn zuwachs_huepft_ausgeben_nicht() {
    painted(|p| {
        p.run(5.0);
        p.w.stock.wood += 1;
        p.run(0.4);
        assert!(p.lean().hop(0, 0.0) > 0.1 && p.lean().hop(1, 0.0) == 0.0);
        p.run(1.0);
        assert_eq!(p.lean().hop(0, 0.0), 0.0, "nur kurz");
        p.w.stock.wood -= 5;
        p.run(0.4);
        assert_eq!(p.lean().hop(0, 0.0), 0.0);
    });
}

#[test]
fn boss_verlust_laeuft_nach() {
    let mut l = Lean::default();
    let mut step = |share: f64, n: usize| {
        for _ in 0..n {
            l.bars("", ("Goblinkönig", Some(share)), DT);
        }
        (l.boss_share, l.boss_trail.share())
    };
    assert_eq!(step(0.8, 20), (0.8, 0.8), "beginnt ohne Verlust");
    let (share, trail) = step(0.5, 5);
    assert!(share == 0.5 && trail > 0.79, "erst steht der Verlust");
    assert_eq!(step(0.5, 60), (0.5, 0.5), "dann ist er eingeholt");
}

/// B-1516: In der Stadt geht der Vorrat auf, wenn ein Bau auf Material wartet; draußen nicht.
#[test]
fn material_fehlt_in_der_stadt() {
    use crate::hud::city::short_in_city;
    use k3c_sim::state::{Site, World};
    let mut w = World {
        hub_x: 100.0,
        sites: vec![Site {
            state: "waitingMaterial".into(),
            x: 110.0,
            ..Default::default()
        }],
        ..Default::default()
    };
    assert!(short_in_city(&w, 105.0) && !short_in_city(&w, 200.0));
    w.sites[0].state = "built".into();
    assert!(!short_in_city(&w, 105.0));
}
