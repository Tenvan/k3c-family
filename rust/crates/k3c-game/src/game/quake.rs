//! Beben beim Einschlag des Meteors und, kleiner, beim Flächenschlag: Die Kamera der nahen Zellen zittert kurz und kommt zur
//! Ruhe. Nur Darstellung; der Versatz ist eine Funktion der Uhr und wird nach jedem Bild zurückgenommen, damit die Kamera nicht
//! wegläuft.

use crate::art::spelltime::spell_time;
use crate::fx::slams::Watch;
use crate::view::cell::Cell;
use crate::view::frame::Frame;

/// Der Zauber, der die Erde beben lässt.
const HEAVY: &str = "meteor";
/// Ausschlag am Anfang in Units (11 Punkte des Vorbilds).
const REACH: f64 = 11.0 / 45.3;
/// Schwingungen je Sekunde.
const RATE: f64 = 9.0;
/// Ende des Stoßes und des Nachbebens in Sekunden.
const SHOCK: f64 = 0.7;
const REST: f64 = 1.4;
/// Bis zu dieser Entfernung (Units) bebt es voll, bei der doppelten gar nicht mehr.
const NEAR: f64 = 22.0;

/// Ausschlag eines Flächenschlags je Unit seines Halbmessers, als Anteil am Meteor (Endboss gut die Hälfte).
const SLAM: f64 = 0.11;

struct Hit {
    stage: i64,
    x: f64,
    /// Uhr des Einschlags
    at: f64,
    /// Stärke, 1 = Meteor
    k: f64,
}

#[derive(Default)]
pub struct Quake {
    hits: Vec<Hit>,
    watch: Watch,
    saved: Vec<f64>,
}

/// Ausschlag in Units, `t` Sekunden nach dem Einschlag.
fn swing(t: f64) -> f64 {
    if !(0.0..REST).contains(&t) {
        return 0.0;
    }
    let shock = (1.0 - t / SHOCK).max(0.0).powi(2);
    let after = 0.16 * (1.0 - t / REST);
    REACH * shock.max(after) * (std::f64::consts::TAU * RATE * t).sin()
}

impl Quake {
    /// Merkt sich neue Einschläge und vergisst alte.
    pub fn listen(&mut self, f: &Frame) {
        let now = f.clock;
        // Eine zurückgestellte Uhr heißt: anderes Spiel
        self.hits.retain(|h| now < h.at + REST && h.at < now + REST * 2.0);
        self.slams(f);
        for e in f.events.iter().filter(|e| e.type_() == "skillCast") {
            let text = |k: &str| e.data.get(k).and_then(|v| v.as_str());
            let x = e.data.get("x").and_then(serde_json::Value::as_f64);
            if let (Some(HEAVY), Some(x)) = (text("skill"), x) {
                let at = now + spell_time(HEAVY).hit;
                self.hits.push(Hit {
                    stage: e.stage,
                    x,
                    at,
                    k: 1.0,
                });
            }
        }
    }

    /// Flächenschläge von Bossen und Elite-Gegnern.
    fn slams(&mut self, f: &Frame) {
        for e in &f.events {
            let w = f.stage(e.stage).and_then(|s| s.world.as_deref());
            let Some(s) = w.and_then(|w| self.watch.slam(e, w, f.clock)) else {
                continue;
            };
            self.hits.push(Hit {
                stage: e.stage,
                x: s.x,
                at: f.clock,
                k: SLAM * s.r,
            });
        }
    }

    /// Verschiebt die Kameras für dieses Bild. Wer Blitze abschaltet, bekommt auch kein Beben.
    pub fn apply(&mut self, f: &mut Frame) {
        self.saved.clear();
        self.saved.extend(f.cells.iter().map(|c| c.camera.x));
        if self.hits.is_empty() || f.settings.flashes_off {
            return;
        }
        for i in 0..f.cells.len() {
            let add = self.offset(f, &f.cells[i]);
            f.cells[i].camera.x += add;
        }
    }

    fn offset(&self, f: &Frame, c: &Cell) -> f64 {
        let stage = f.seats.iter().find(|s| s.player == c.player).map_or(0, |s| s.stage);
        let own = self.hits.iter().filter(|h| h.stage == stage);
        own.map(|h| {
            let far = (h.x - c.camera.x).abs() / NEAR;
            h.k * swing(f.clock - h.at) * (2.0 - far).clamp(0.0, 1.0)
        })
        .sum::<f64>()
        .clamp(-REACH, REACH)
    }

    /// Nimmt die Verschiebung zurück.
    pub fn settle(&mut self, cells: &mut [Cell]) {
        for (c, x) in cells.iter_mut().zip(&self.saved) {
            c.camera.x = *x;
        }
    }
}

#[cfg(test)]
mod tests {
    use std::rc::Rc;

    use k3c_sim::state::{Enemy, World};
    use serde_json::json;

    use super::{Quake, REACH, REST, swing};
    use crate::view::cell::Cell;
    use crate::view::frame::{Event, Frame, Seat, Stage};

    /// Größter Ausschlag der Kamera nach dem Ereignis `data`; `calm` = Blitze aus.
    fn shake(data: serde_json::Value, calm: bool) -> f64 {
        let e = Enemy {
            id: 7,
            kind: "trollKing".into(),
            boss: true,
            aoe_in: 4.0,
            ..Enemy::default()
        };
        let world = World {
            enemies: vec![e],
            ..World::default()
        };
        let mut f = Frame {
            stages: vec![Stage {
                world: Some(Rc::new(world)),
                ..Stage::default()
            }],
            seats: vec![Seat::default()],
            cells: vec![Cell::default()],
            events: vec![Event {
                data: data.as_object().cloned().unwrap_or_default(),
                ..Event::default()
            }],
            ..Frame::default()
        };
        f.settings.flashes_off = calm;
        let (mut q, mut most) = (Quake::default(), 0.0_f64);
        q.listen(&f);
        q.listen(&f);
        assert!(q.hits.len() < 2 || data["type"] == "skillCast", "ein Schlag, ein Beben");
        f.events.clear();
        for i in 0..120 {
            f.clock = f64::from(i) / 60.0;
            q.apply(&mut f);
            most = most.max(f.cells[0].camera.x.abs());
            let mut cells = std::mem::take(&mut f.cells);
            q.settle(&mut cells);
            f.cells = cells;
            assert!(f.cells[0].camera.x.abs() < 1e-12, "zurückgenommen");
        }
        most
    }

    /// Ein Flächenschlag bebt spürbar, aber deutlich schwächer als der Meteor; „Blitze aus“ schaltet auch ihn ab.
    #[test]
    fn flaechenschlag_bebt_kleiner() {
        let blow = json!({"type": "strike", "from": 7, "x": 0.0});
        let most = shake(blow.clone(), false);
        assert!(most > REACH * 0.15 && most < REACH * 0.5, "{most}");
        assert!(shake(blow, true) < 1e-12);
        assert!(shake(json!({"type": "strike", "from": 7, "x": 0.0, "hit": true}), false) < 1e-12);
    }

    /// Zahl der gemerkten Einschläge: je Ebene eine Welt mit dem Gegner 7 der Art `kind`, dazu die Ereignisse (Ebene, Daten).
    fn hits(kind: &str, (aoe_in, phase): (f64, i64), events: &[(i64, serde_json::Value)]) -> usize {
        let e = Enemy {
            id: 7,
            kind: kind.into(),
            boss: true,
            aoe_in,
            phase,
            ..Enemy::default()
        };
        let world = Rc::new(World {
            enemies: vec![e],
            ..World::default()
        });
        let stage = |index| Stage {
            index,
            world: Some(world.clone()),
            ..Stage::default()
        };
        let event = |(stage, d): &(i64, serde_json::Value)| Event {
            stage: *stage,
            data: d.as_object().cloned().unwrap_or_default(),
            ..Event::default()
        };
        let f = Frame {
            stages: vec![stage(1), stage(4)],
            events: events.iter().map(event).collect(),
            ..Frame::default()
        };
        let mut q = Quake::default();
        q.listen(&f);
        q.hits.len()
    }

    /// Kennungen zählt jede Ebene für sich: Gleich benannte Gegner zweier Ebenen beben jeder für sich.
    #[test]
    fn jede_ebene_bebt_fuer_sich() {
        let blow = json!({"type": "strike", "from": 7, "x": 0.0});
        let both = [(1, blow.clone()), (4, blow.clone()), (4, blow)];
        assert_eq!(hits("trollKing", (4.0, 0), &both), 2);
    }

    /// Der Phasenwechsel stellt die Wartezeit auf voll, ohne dass der Boss auf die Fläche schlug.
    #[test]
    fn hieb_nach_dem_phasenwechsel_bebt_nicht() {
        let turn = (
            4,
            json!({"type": "bossPhase", "boss": "crystalHeartWarden", "phase": 2}),
        );
        let blow = json!({"type": "strike", "from": 7, "x": 0.0});
        let soon = (6.0 - 1.0 / 30.0, 2);
        assert_eq!(hits("crystalHeartWarden", soon, &[turn.clone(), (4, blow.clone())]), 0);
        assert_eq!(hits("crystalHeartWarden", soon, &[turn, (1, blow)]), 1, "andere Ebene");
    }

    /// Das Beben beginnt mit dem Einschlag, bleibt im Rahmen, klingt ab und endet.
    #[test]
    fn beben_klingt_ab() {
        let peak = |a: f64, b: f64| {
            let steps = (0..200).map(|i| swing(a + (b - a) * f64::from(i) / 200.0).abs());
            steps.fold(0.0, f64::max)
        };
        assert!(swing(-0.01).abs() < 1e-9 && swing(REST).abs() < 1e-9);
        let (first, later, last) = (peak(0.0, 0.2), peak(0.4, 0.6), peak(1.2, 1.4));
        assert!(first <= REACH && first > REACH * 0.6, "{first}");
        assert!(first > later * 3.0 && later > last, "{first} {later} {last}");
    }
}
