//! Zwei Spieler in getrennten Ebenen: Jede Hälfte zeigt Boss, Radar und Ansagen ihrer eigenen Ebene. Lädt die Ebene eines
//! Spielers noch, wartet ihre Ansage auf das fertige Paket.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::Frame as Batch;
use k3c_sim::state::{Enemy, World};
use serde_json::json;

use super::Hud;
use super::radar::RadarKind;
use super::story::StoryEntry;
use super::testutil::{StubView, set_world, two_players};
use crate::art::packs::{Pack, Packs};
use crate::art::packs_testutil::{Shelfmark, grafik, need};
use crate::art::{Config, Library};
use crate::view::frame::{Cue, CueKind, Event, Frame, Stage};

const DT: f64 = 1.0 / 30.0;

/// Spieler 1 im geladenen Wald, Spieler 2 in der Höhle, deren Paket erst mit `finish` fertig wird.
struct Apart {
    f: Frame,
    h: Hud,
    lib: Rc<RefCell<Library>>,
    c: Batch,
}

impl Apart {
    fn new(name: &str, forest: impl FnOnce(&mut World)) -> Apart {
        let mut c = Batch::new();
        let mut lib = Library::new(Config {
            grafik_dir: grafik(name),
            font_path: "gibt-es-nicht.ttf".into(),
            ..Config::default()
        })
        .unwrap();
        let dir = lib.config().grafik_dir.clone();
        let mut packs = Packs::open(&dir, Box::new(Shelfmark::default()), need("forest"), &mut c)
            .unwrap()
            .unwrap();
        packs.want(&[need("forest"), need("cave")], &[]);
        assert_eq!(packs.state("cave"), Pack::Loading);
        lib.shelf = Some(packs.shelf());
        lib.packs = Some(packs);
        let lib = Rc::new(RefCell::new(lib));
        let (mut w, mut f) = two_players(0);
        let mut cave = w.clone();
        (cave.biome.id, cave.biome.name, cave.biome.depth) = ("cave".into(), "Höhle".into(), 1);
        forest(&mut w);
        set_world(&mut f, &w);
        f.stages[0].level = "forest".into();
        f.stages.push(Stage {
            index: 1,
            level: "cave".into(),
            depth: 1,
            world: Some(Rc::new(cave)),
        });
        f.seats[1].stage = 1;
        let h = Hud::new(Some(Rc::clone(&lib)), Box::new(StubView));
        Apart { f, h, lib, c }
    }

    /// Lädt das Paket der Höhle fertig.
    fn finish(&mut self) {
        let mut lib = self.lib.borrow_mut();
        let packs = lib.packs.as_mut().unwrap();
        packs.run(&mut self.c, None);
        assert_eq!(packs.state("cave"), Pack::Ready);
    }

    /// Läuft `seconds` Sekunden; liefert die Ansagen von Spieler `p` mit der Zahl ihrer Takte.
    fn run(&mut self, p: usize, seconds: f64) -> Vec<(String, u32)> {
        let mut lines: Vec<(String, u32)> = Vec::new();
        for _ in 0..(seconds / DT).round() as usize {
            self.f.clock += DT;
            self.h.listen(&self.f);
            self.f.events.clear();
            let text = &self.h.seats[p].lean.day.text;
            match lines.last_mut() {
                Some((t, n)) if t == text => *n += 1,
                _ if text.is_empty() => {}
                _ => lines.push((text.clone(), 1)),
            }
        }
        lines
    }
}

/// Der Boss steht im Wald: Balken und Radarpunkt gibt es nur in der Hälfte des Spielers, der dort ist.
#[test]
fn boss_und_radar_nur_in_der_eigenen_haelfte() {
    with_profile("k2c", || {
        let mut a = Apart::new("hud-apart-boss", |w| {
            w.enemies = vec![Enemy {
                id: 7,
                kind: "goblinLeader".into(),
                boss: true,
                hp: 5.0,
                max_hp: 10.0,
                x: 12.0,
                ..Enemy::default()
            }];
        });
        a.finish();
        a.run(0, 1.0);
        let boss = [0, 1].map(|p| a.h.seats[p].boss.ok);
        assert_eq!(boss, [true, false], "Balken");
        let foes = [0, 1].map(|p| {
            let all = a.h.seats[p].radar.iter();
            all.filter(|m| m.kind == RadarKind::Boss).count()
        });
        assert_eq!(foes, [1, 0], "Radar");
        let players = [0, 1].map(|p| a.h.seats[p].stage);
        assert_eq!(players, [0, 1]);
    });
}

/// Der Name der Ebene läuft nicht hinter der Blende ab: Er kommt mit dem fertigen Paket und steht dann volle Zeit. Im Wald
/// läuft die Anzeige derweil weiter.
#[test]
fn name_der_ebene_wartet_auf_das_paket() {
    with_profile("k2c", || {
        let mut a = Apart::new("hud-apart-name", |_| {});
        assert!(a.run(1, 2.0).is_empty(), "nichts, solange die Hälfte dunkel ist");
        assert_eq!(a.h.seats[0].lean.day.text, "Wald");
        a.finish();
        let lines = a.run(1, 4.0);
        let (name, ticks) = &lines[0];
        assert_eq!(name, "Höhle");
        assert!(f64::from(*ticks) * DT >= 2.8, "nur {ticks} Takte zu sehen");
    });
}

/// Das Paket liegt schon, aber die Hälfte ist noch zu (Papier oder Reiter fehlen): Auch dann läuft nichts ab.
#[test]
fn anzeige_wartet_bis_die_haelfte_wirklich_aufgeht() {
    with_profile("k2c", || {
        let mut a = Apart::new("hud-apart-zu", |_| {});
        a.finish();
        a.f.dark = [false, true];
        assert!(a.run(1, 2.0).is_empty(), "nichts hinter der Blende");
        assert_eq!(a.h.seats[0].lean.day.text, "Wald");
        a.f.dark = [false; 2];
        let (name, ticks) = &a.run(1, 4.0)[0];
        assert_eq!(name, "Höhle");
        assert!(f64::from(*ticks) * DT >= 2.8, "nur {ticks} Takte zu sehen");
    });
}

/// Lässt den König von Spieler 2 seine Krone verlieren, vor oder nach dem fertigen Paket; liefert die Meldung danach.
fn note_after_crown_loss(name: &str, loaded: bool) -> String {
    let mut a = Apart::new(name, |_| {});
    if loaded {
        a.finish();
    }
    a.run(1, 0.5);
    let v = json!({"type": "crownFallen", "player": 1, "x": 10.0});
    a.f.events = vec![Event {
        stage: 1,
        tick: 0,
        data: v.as_object().cloned().unwrap(),
    }];
    a.run(1, 0.5);
    a.finish();
    a.run(1, 0.5);
    a.h.seats[1].lean.notes.text.clone()
}

/// Verliert der König hinter der Blende seine Krone, muss die Meldung nach dem Aufgehen noch kommen.
#[test]
fn meldung_hinter_der_blende_geht_nicht_verloren() {
    with_profile("k2c", || {
        let seen = note_after_crown_loss("hud-apart-offen", true);
        assert_ne!(seen, "", "Gegenprobe: in der offenen Hälfte steht sie");
        assert_eq!(
            note_after_crown_loss("hud-apart-dunkel", false),
            seen,
            "hinter der Blende"
        );
    });
}

/// Ablehnungen kommen als Zeichen an den Spieler, nicht als Ereignis der Ebene: Auch sie warten auf das Aufgehen.
#[test]
fn ablehnung_hinter_der_blende_wartet() {
    with_profile("k2c", || {
        let mut a = Apart::new("hud-apart-nein", |_| {});
        a.run(1, 0.5);
        a.f.cues = vec![Cue {
            kind: CueKind::Denied,
            player: 1,
            text: "Zu wenig Gold".into(),
            ..Cue::default()
        }];
        a.run(1, DT);
        a.f.cues.clear();
        a.run(1, 8.0);
        a.finish();
        a.run(1, 0.5);
        assert_eq!(a.h.seats[1].lean.notes.text, "Zu wenig Gold");
        a.f.campaign.run += 1;
        a.run(1, 0.5);
        assert_eq!(a.h.seats[1].lean.notes.text, "", "ein neues Spiel nimmt nichts mit");
    });
}

/// Eine Zeile der Geschichte steht in der dunklen Hälfte still und läuft in der offenen weiter.
#[test]
fn geschichte_wartet_in_der_dunklen_haelfte() {
    with_profile("k2c", || {
        let mut a = Apart::new("hud-apart-sage", |_| {});
        a.run(1, DT);
        let line = StoryEntry {
            a: "Es war einmal".into(),
            ..StoryEntry::default()
        };
        a.h.seats.iter_mut().take(2).for_each(|s| s.story.add(&line));
        a.run(1, 1.5);
        let age = |a: &Apart| [0, 1].map(|p| a.h.seats[p].story.age);
        let [open, dark] = age(&a);
        assert!(open > 1.3 && dark == 0.0, "{open} {dark}");
        a.finish();
        a.run(1, 1.0);
        assert!(age(&a)[1] > 0.8, "nach dem Aufgehen läuft sie");
    });
}

/// Die Burg im Wald fällt (B-1435): Jeder liest es in seiner Hälfte, auch in der Höhle, und jeder nur seinen Verlust.
#[test]
fn burgfall_steht_in_jeder_haelfte() {
    with_profile("k2c", || {
        let mut a = Apart::new("hud-apart-burg", |_| {});
        a.finish();
        a.run(0, 0.5);
        let fallen = |stage: i64| {
            let v = json!({"type": "castleFallen", "depth": 0, "biome": "forest", "name": "Wald", "gold": [0],
                "stock": true, "hub": true, "far": stage == 1});
            Event {
                stage,
                tick: 0,
                data: v.as_object().cloned().unwrap(),
            }
        };
        a.f.events = vec![fallen(0), fallen(1)];
        a.run(0, 0.5);
        let lines = [0, 1].map(|p| a.h.seats[p].lean.notes.text.clone());
        let fell = "Die Burg im Wald ist gefallen: Gebäude, Truppen,";
        assert_eq!(
            lines,
            [
                format!("{fell} halbes Gold, halber Vorrat"),
                format!("{fell} halber Vorrat")
            ]
        );
    });
}

/// Der Kronenraub beendet die Partie für beide (B-1435): Auch der König in der anderen Ebene liest ihn, und ein Burgfall im
/// selben Takt nennt dort kein Weiterspielen mehr.
#[test]
fn kronenraub_steht_in_jeder_haelfte() {
    with_profile("k2c", || {
        let mut a = Apart::new("hud-apart-raub", |_| {});
        a.finish();
        a.run(0, 0.5);
        let event = |stage: i64, v: serde_json::Value| Event {
            stage,
            tick: 0,
            data: v.as_object().cloned().unwrap(),
        };
        let stolen = |stage: i64| event(stage, json!({"type": "crownStolen", "player": 0, "far": stage == 1}));
        let fallen = |stage: i64| {
            let v = json!({"type": "castleFallen", "depth": 0, "biome": "forest", "name": "Wald", "gold": [0],
                "stock": true, "hub": true, "far": stage == 1});
            event(stage, v)
        };
        let over = event(0, json!({"type": "gameOver", "cause": "crown"}));
        let lost = super::texts::tr("de", "ev.castleFallenLost");
        a.f.events = vec![stolen(0), over, fallen(0), stolen(1), fallen(1)];
        for (stage, monarch) in [(0, 0), (1, 1)] {
            let st = &a.f.stages[stage];
            let w = st.world.as_deref().unwrap();
            let texts: Vec<String> =
                a.f.events_of(st.index)
                    .filter(|e| e.type_() != "gameOver")
                    .map(|e| super::state::note_text("de", &a.f, (st, w), e, monarch))
                    .collect();
            assert!(texts[0].starts_with("Kronenraub! Die Krone von P1"), "{texts:?}");
            assert_eq!(texts[1], lost, "Hälfte {stage}");
        }
        a.run(0, 0.5);
        for p in [0, 1] {
            let line = &a.h.seats[p].lean.notes.text;
            assert!(line.starts_with("Kronenraub!"), "Hälfte {p}: {line}");
        }
    });
}
