//! Anzeige unter Tage (B-1353): Name der Ebene beim Betreten, Abend und Nacht nur in Wald und Höhle, die Augen der
//! Aggression und „Sie kommen“; jeder Spieler sieht seine eigene Ebene.

use super::*;
use crate::hud::state::SeatState;
use crate::hud::testutil::{StubView, two_players};
use crate::hud::texts::{has, tr};
use crate::view::frame::RouteIsland;
use k3c_sim::state::ActiveEvent;

const DT: f64 = 1.0 / 30.0;
const LEVELS: [&str; 5] = ["forest", "cave", "mine", "ironhold", "crystal"];

/// Ein Spieler im knappen Modus, frei von Stufe zu Stufe.
struct Ride {
    f: Frame,
    seat: SeatState,
    stage: Stage,
    w: World,
}

impl Ride {
    fn new(depth: usize) -> Ride {
        let (w, mut f) = two_players(0);
        f.campaign.run = 1;
        let mut r = Ride {
            f,
            seat: SeatState::default(),
            stage: Stage::default(),
            w,
        };
        r.seat.sheets = true;
        r.enter(depth);
        r
    }

    /// Betritt die Stufe in der Tiefe `depth`; unter Tage ruht die Aggression zuerst.
    fn enter(&mut self, depth: usize) {
        let id = LEVELS[depth];
        (self.stage.index, self.stage.depth, self.stage.level) = (depth as i64, depth as i64, id.to_string());
        self.w.biome.id = id.to_string();
        self.w.biome.name = id.to_string();
        self.w.biome.cycle.r#type = if depth == 0 { "dayNight" } else { "aggressionPool" }.to_string();
        self.w.aggression = (depth > 0).then_some(0.0);
    }

    /// `seconds` weiter; liefert die großen Zeilen und die der Nacht. Die Augen springen nicht.
    fn run(&mut self, seconds: f64) -> (Vec<String>, Vec<String>) {
        let (mut day, mut night) = (Vec::new(), Vec::new());
        for _ in 0..(seconds / DT).round() as usize {
            self.f.clock += DT;
            let before = self.seat.lean.eyes;
            let m = self.w.players[0].clone();
            let at = (&self.stage, &self.w);
            self.seat.lean_step("de", &self.f, at, &m, false, &StubView);
            let l = &self.seat.lean;
            assert!((l.eyes.fade.alpha() - before.fade.alpha()).abs() <= 1.5 * DT / 0.4 + 1e-9);
            assert!(
                before.fade.gone() || (l.eyes.lid(0) - before.lid(0)).abs() < 0.2,
                "Lid springt"
            );
            for (line, out) in [(&l.day, &mut day), (&l.tonight, &mut night)] {
                if !line.text.is_empty() && out.last() != Some(&line.text) {
                    out.push(line.text.clone());
                }
            }
        }
        (day, night)
    }

    fn phase(&mut self, phase: &str, day: i64) {
        self.w.cycle.phase = phase.to_string();
        self.w.cycle.day = day;
    }

    fn eyes(&self) -> Eyes {
        self.seat.lean.eyes
    }
}

/// AC-02: alle fünf Ebenen haben in jeder Sprache einen Namen, für die große Zeile und für „Lage der Insel“.
#[test]
fn jede_ebene_hat_einen_namen() {
    for id in LEVELS {
        for key in [format!("lean.level.{id}"), format!("biome.{id}")] {
            assert!(has(&key), "{key} fehlt");
            for lang in ["de", "en"] {
                assert!(!tr(lang, &key).is_empty() && tr(lang, &key) != key, "{lang} {key}");
            }
        }
    }
    assert_eq!(name_of("de", "lean.level", "ironhold", ""), "Eisenstollen");
    assert_eq!(name_of("de", "biome", "crystal", ""), "Tiefe 4 (Kristallhöhle)");
}

#[test]
fn betreten_nennt_die_ebene() {
    let mut r = Ride::new(0);
    assert_eq!(r.run(8.0).0, ["Wald", "Tag 1"]);
    let signs = [Sign::Cave, Sign::Mine, Sign::Iron, Sign::Crystal];
    for (i, name) in ["Höhle", "Mine", "Eisenstollen", "Kristallhöhle"].iter().enumerate() {
        r.enter(i + 1);
        assert_eq!(r.run(1.0).0, [*name]);
        assert_eq!(r.seat.lean.day.sign, signs[i]);
        assert_eq!(r.run(20.0).0, [*name], "danach Ruhe, kein „Tag 1“");
    }
    r.f.campaign.island = "island1".to_string();
    r.f.route = vec![RouteIsland {
        id: "island1".to_string(),
        name: "Alpenquelle".to_string(),
        ..RouteIsland::default()
    }];
    r.enter(0);
    assert_eq!(r.run(8.0).0, ["Alpenquelle"], "oben heißt es wie die Insel");
    r.enter(2);
    assert_eq!(r.run(8.0).0, ["Mine"], "unten nicht");
}

/// Wer beim Abstieg noch „Dämmerung“ vor sich hat, liest unten nur noch den Namen der Ebene.
#[test]
fn neue_ebene_verdraengt_die_alte_zeile() {
    let mut r = Ride::new(0);
    r.run(8.0);
    r.phase("dusk", 1);
    r.run(1.0);
    r.enter(3);
    assert_eq!(r.run(12.0).0, ["Dämmerung", "Eisenstollen"]);
}

/// AC-01: Abend und Nacht nur in Wald und Höhle; oben holt die Zeile nach, was man unten verpasst hat.
#[test]
fn tageszeiten_nur_wo_man_den_himmel_sieht() {
    let blutmond = || ActiveEvent {
        id: "bloodMoon".to_string(),
        seconds_left: 100.0,
    };
    for (depth, name) in LEVELS.into_iter().enumerate() {
        let mut r = Ride::new(depth);
        r.run(8.0);
        r.phase("dusk", 1);
        r.w.dusk_events = vec![blutmond()];
        let (dusk, events) = r.run(8.0);
        r.phase("night", 1);
        let night = r.run(8.0).0;
        if depth < 2 {
            assert_eq!(
                (dusk, night),
                (vec!["Dämmerung".to_string()], vec!["Nacht".to_string()])
            );
            assert_eq!(events, ["Heute Nacht: Blutmond"]);
        } else {
            assert!(dusk.is_empty() && night.is_empty() && events.is_empty(), "{name}");
            r.enter(0);
            assert_eq!(r.run(8.0).0, ["Wald", "Nacht"]);
        }
    }
}

/// AC-01: Unter 60 % ist nichts zu sehen, dann öffnen sich die Augen nacheinander, ab 85 % sind alle offen.
#[test]
fn augen_oeffnen_sich_mit_der_aggression() {
    let mut r = Ride::new(2);
    let mut lids = |percent: f64| {
        r.w.aggression = Some(percent);
        r.run(3.0);
        assert!((r.eyes().fade.gone()) == (percent < EYES_FROM), "bei {percent} %");
        [0, 1, 2].map(|i| (r.eyes().lid(i) * 10.0).round() / 10.0)
    };
    assert_eq!(lids(59.0), [0.0; 3]);
    let first = lids(60.0);
    assert!(first[0] > 0.5 && first[1] == 0.0, "{first:?}");
    let second = lids(72.0);
    assert!(second[0] == 1.0 && second[1] > 0.5 && second[2] == 0.0, "{second:?}");
    assert_eq!(lids(85.0), [1.0; 3]);
}

/// Der Puls bleibt unter 3 Hz, auch kurz vor der Welle; mit „Blitze aus“ glimmen die Augen ruhig.
#[test]
fn puls_ist_langsam_und_abschaltbar() {
    for calm in [false, true] {
        let mut r = Ride::new(4);
        r.f.settings.flashes_off = calm;
        r.w.aggression = Some(99.0);
        r.run(3.0);
        let mut heat = Vec::new();
        for _ in 0..300 {
            r.run(DT);
            heat.push(r.eyes().heat(0.0));
        }
        let (low, high) = heat.iter().fold((1.0_f64, 0.0_f64), |(l, h), v| (l.min(*v), h.max(*v)));
        let mid = (low + high) / 2.0;
        let beats = heat.windows(2).filter(|p| p[0] < mid && p[1] >= mid).count();
        if calm {
            assert!(high - low < 1e-9, "ruhig");
        } else {
            assert!((10..30).contains(&beats) && high - low > 0.3, "{beats} Schläge in 10 s");
        }
    }
}

/// AC-01: Die Welle unter Tage heißt „Sie kommen“, die Augen reißen auf und gehen; im Wald zählt weiter die Welle.
#[test]
fn welle_unter_tage() {
    let mut r = Ride::new(3);
    r.w.aggression = Some(99.0);
    r.run(8.0);
    (r.w.aggression, r.w.wave) = (Some(0.0), 1);
    let (lines, _) = r.run(1.0);
    assert_eq!(lines, ["Sie kommen"]);
    assert_eq!(r.seat.lean.day.sign, Sign::Eyes);
    assert!(r.eyes().fade.alpha() > 0.99 && r.eyes().swell(0.0) > 0.5);
    r.run(6.0);
    assert!(r.eyes().fade.gone() && r.seat.lean.day.fade.gone());
    r.enter(0);
    r.run(8.0);
    r.w.wave = 2;
    assert_eq!(r.run(6.0).0, ["Welle 2"]);
    assert!(r.eyes().fade.gone());
}

/// Zwei Spieler in verschiedenen Ebenen: jeder liest seine eigene und sieht nur die Augen seiner Stufe.
#[test]
fn jeder_sieht_seine_ebene() {
    let (mut a, mut b) = (Ride::new(1), Ride::new(4));
    b.w.aggression = Some(80.0);
    assert_eq!(
        (a.run(2.0).0, b.run(2.0).0),
        (vec!["Höhle".to_string()], vec!["Kristallhöhle".to_string()])
    );
    assert!(a.eyes().fade.gone() && b.eyes().fade.alpha() > 0.99);
}

/// Im Frieden kommen keine Wellen, also warnt auch nichts.
#[test]
fn frieden_laesst_die_augen_zu() {
    let mut r = Ride::new(2);
    (r.w.peace, r.w.aggression) = (true, Some(95.0));
    r.run(5.0);
    assert!(r.eyes().fade.gone());
}

/// Zu zweit räumt eine Zeile in der Mitte erst den Platz, dann kommt der Bossbalken; sie steht danach neben ihm. Nie sind
/// beide zugleich in der Mitte.
#[test]
fn bossbalken_wartet_auf_die_zeile() {
    let mut r = Ride::new(2);
    r.run(1.0);
    assert!(!r.seat.lean.aside && r.seat.lean.day.fade.alpha() > 0.99);
    (r.seat.boss.ok, r.seat.boss_s) = (true, "Ratten-Königin".to_string());
    let mut again = false;
    for _ in 0..90 {
        r.run(DT);
        let l = &r.seat.lean;
        assert!(l.aside || l.day.fade.gone() || l.boss.fade.gone(), "beide in der Mitte");
        again |= l.aside && l.day.text == "Mine" && l.day.fade.alpha() > 0.99;
    }
    assert!(
        again && r.seat.lean.boss.fade.alpha() > 0.99,
        "der Name steht neben dem Balken"
    );
    r.seat.boss.ok = false;
    r.run(1.0);
    r.enter(3);
    r.run(1.5);
    assert!(!r.seat.lean.aside, "ohne Boss wieder in der Mitte");
    // Allein ist unter dem Balken Platz: nichts weicht aus
    r.f.seats.truncate(1);
    r.seat.boss.ok = true;
    r.run(0.5);
    assert!(!r.seat.lean.aside && r.seat.lean.day.fade.alpha() > 0.99 && !r.seat.lean.boss.fade.gone());
}
