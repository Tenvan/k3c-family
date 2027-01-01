//! Port von `native/k3c-game/hud/story_test.go`, Teil Wendepunkte (B-974, B-1102): Ereignisse und Spielstand der Kampagne
//! reihen die Zeilen von `k3c_sim::story` ein, bei zwei Spielern in verschiedenen Stufen gleich.

use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_sim::island::{IslandDef, WorldDef};
use k3c_sim::story::{IslandStory, WorldStory};
use serde_json::json;

use super::Hud;
use super::data::end_boss_phases;
use super::story::StoryEntry;
use super::story_tests::{LINE_ARR_A, LINE_BOSS_A, LINE_START1, LINE_START2, entry, told};
use super::testutil::{hud, two_players};
use crate::view::frame::{Event, Frame, Outcome};
use crate::view::story::Campaign;

const LINE_DONE_A: &str = "MASKE nu, KRONE oru sen.";
const LINE_ETAP1: &str = "Sen no MEER, oru KRONE kamae.";
const LINE_ARR_B: &str = "Sen oru HAFEN, nu SEE.";
const LINE_DONE_B: &str = "Nu sen RUHE, oru BERG.";
const LINE_END: &str = "Shiro no FRIEDE, kamae KRONE sen.";

fn some(v: &[&str]) -> Option<Vec<String>> {
    Some(v.iter().map(|s| (*s).to_string()).collect())
}

/// Testwelt: Inseln a (Etappe 1) und b (Etappe 2, letzte Insel der Welt).
fn story_world() -> WorldDef {
    let island = |id: &str, etappe, story| IslandDef {
        id: id.to_string(),
        etappe,
        story,
        ..IslandDef::default()
    };
    WorldDef {
        id: "test".to_string(),
        story: WorldStory {
            start: some(&[LINE_START1, LINE_START2]),
            etappen: BTreeMap::from([("1".to_string(), vec![LINE_ETAP1.to_string()])]),
            end: some(&[LINE_END]),
            ..WorldStory::default()
        },
        islands: vec![
            island(
                "a",
                1,
                IslandStory {
                    arrival: some(&[LINE_ARR_A]),
                    boss: some(&[LINE_BOSS_A]),
                    done: some(&[LINE_DONE_A]),
                },
            ),
            island(
                "b",
                2,
                IslandStory {
                    arrival: some(&[LINE_ARR_B]),
                    boss: None,
                    done: some(&[LINE_DONE_B]),
                },
            ),
        ],
        ..WorldDef::default()
    }
}

/// Zwei Spieler in verschiedenen Stufen einer Insel, Kampagne der Testwelt auf Insel a, Spiel Nummer 1.
fn story_frame() -> Frame {
    let (_, mut f) = two_players(0);
    let mut deep = f.stages[0].clone();
    deep.index = 1;
    f.stages.push(deep);
    f.seats[1].stage = 1;
    f.campaign = Campaign {
        run: 1,
        world: Some(Rc::new(story_world())),
        island: "a".to_string(),
        ..Campaign::default()
    };
    f
}

fn event(stage: i64, v: &serde_json::Value) -> Event {
    Event {
        stage,
        data: v.as_object().cloned().expect("Objekt"),
        ..Event::default()
    }
}

fn boss(stage: i64, kind: &str) -> Event {
    let id = end_boss_phases().keys().next().expect("bosses.json ohne Endboss");
    event(stage, &json!({"type": kind, "boss": id}))
}

fn on_last_island(f: &mut Frame) {
    f.campaign.island = "b".to_string();
    f.campaign.completed = vec!["a".to_string()];
}

/// Meldet einem neuen HUD genau diesen Frame; beide Spieler müssen dieselben Einträge haben.
fn check(name: &str, set: impl FnOnce(&mut Frame), want: &[StoryEntry]) {
    let mut f = story_frame();
    set(&mut f);
    let mut h = hud();
    h.listen(&f);
    assert!(
        h.seats[0].active && h.seats[1].active && h.seats[0].stage != h.seats[1].stage,
        "{name}: zwei Spieler in verschiedenen Stufen erwartet"
    );
    for p in 0..2 {
        assert_eq!(told(&h, p), want, "{name}, Spieler {}", p + 1);
    }
}

/// AC-01: Neue Kampagne, Ankunft, Endboss ausgelöst und besiegt, Sieg der Insel.
#[test]
fn story_turning_points() {
    let end = [entry(LINE_DONE_B, ""), entry(LINE_END, "")];
    check(
        "neue Kampagne",
        |f| f.campaign.fresh = true,
        &[entry(LINE_START1, LINE_START2), entry(LINE_ARR_A, "")],
    );
    check(
        "Ankunft",
        |f| {
            on_last_island(f);
            f.events = vec![event(0, &json!({"type": "islandSwitch", "island": 1, "target": "b"}))];
        },
        &[entry(LINE_ARR_B, "")],
    );
    check(
        "Endboss in der Tiefe ausgelöst",
        |f| f.events = vec![boss(1, "bossSpawned")],
        &[entry(LINE_BOSS_A, "")],
    );
    check(
        "Endboss besiegt, Etappe abgeschlossen",
        |f| f.events = vec![boss(1, "bossDefeated")],
        &[entry(LINE_DONE_A, ""), entry(LINE_ETAP1, "")],
    );
    check(
        "Endboss der letzten Insel besiegt und Sieg",
        |f| {
            on_last_island(f);
            f.events = vec![boss(0, "bossDefeated")];
            f.outcome = Outcome::Won;
        },
        &end,
    );
    check(
        "Sieg ohne Endboss auf der letzten Insel",
        |f| {
            on_last_island(f);
            f.outcome = Outcome::Won;
        },
        &end,
    );
}

/// Kein Wendepunkt: gescheiterter Wechsel, Miniboss, geladener Spielstand, Welt ohne Geschichte, keine lesbare Welt.
#[test]
fn story_silent_without_turning_point() {
    check(
        "Wechsel gescheitert",
        |f| f.events = vec![event(0, &json!({"type": "islandSwitch", "target": "b"}))],
        &[],
    );
    check(
        "Miniboss",
        |f| {
            f.events = ["bossSpawned", "bossDefeated"]
                .map(|t| event(0, &json!({"type": t, "boss": "kein-endboss"})))
                .to_vec();
        },
        &[],
    );
    check("Spielstand geladen", |_| {}, &[]);
    check(
        "Welt ohne Geschichte",
        |f| {
            let mut w = story_world();
            w.story = WorldStory::default();
            for i in &mut w.islands {
                i.story = IslandStory::default();
            }
            f.campaign.world = Some(Rc::new(w));
            f.campaign.fresh = true;
            f.events = vec![boss(0, "bossSpawned"), boss(0, "bossDefeated")];
            f.outcome = Outcome::Won;
        },
        &[],
    );
    check(
        "Welt nicht lesbar",
        |f| {
            f.campaign.world = None;
            f.campaign.fresh = true;
            f.events = vec![boss(0, "bossSpawned")];
        },
        &[],
    );
}

/// AC-02: Ein Wendepunkt während der Einblendung wird angehängt, nichts erscheint doppelt (auch nicht, wenn beide Stufen
/// ihn melden).
#[test]
fn story_events_during_run() {
    let mut f = story_frame();
    f.campaign.fresh = true;
    f.clock = 100.0;
    let mut h = hud();
    h.listen(&f);
    f.campaign.fresh = false;
    let at = |h: &mut Hud, f: &mut Frame, clock: f64, want: &str, alpha: f64| {
        f.clock = clock;
        h.listen(f);
        for (p, st) in h.seats.iter().take(2).enumerate() {
            let q = &st.story;
            assert!(
                q.showing.a == want && (q.alpha() - alpha).abs() < 1e-9,
                "Uhr {clock}, Spieler {}: {:?} Deckkraft {}, erwartet {want:?} {alpha}",
                p + 1,
                q.showing.a,
                q.alpha()
            );
        }
    };
    at(&mut h, &mut f, 100.5, LINE_START1, 1.0);
    at(&mut h, &mut f, 104.75, LINE_START1, 0.5);
    f.events = vec![boss(0, "bossSpawned"), boss(1, "bossSpawned")];
    at(&mut h, &mut f, 105.0, LINE_ARR_A, 0.0); // der zweite Eintrag folgt, die Boss-Zeile hängt dahinter, einmal
    f.events.clear();
    for (p, seat) in h.seats[..2].iter().enumerate() {
        assert_eq!(seat.story.queue, [entry(LINE_BOSS_A, "")], "Spieler {}", p + 1);
    }
    at(&mut h, &mut f, 110.0, LINE_BOSS_A, 0.0);
    at(&mut h, &mut f, 112.5, LINE_BOSS_A, 1.0);
    at(&mut h, &mut f, 115.0, "", 0.0);
    assert!(told(&h, 0).is_empty() && told(&h, 1).is_empty(), "noch Einträge");
}

/// Anderes Spiel verwirft die Einträge, die neue Kampagne reiht neu ein; wer später dazukommt, sieht erst den nächsten
/// Wendepunkt.
#[test]
fn story_new_run_discards() {
    let mut f = story_frame();
    f.campaign.fresh = true;
    let both = f.seats.clone();
    f.seats.truncate(1);
    let mut h = hud();
    h.listen(&f);
    f.campaign.fresh = false;
    f.seats = both;
    h.listen(&f);
    assert!(told(&h, 0).len() == 2 && told(&h, 1).is_empty(), "Beitritt");
    f.campaign.run = 2; // Spielstand geladen, ohne Frame im Menü dazwischen
    h.listen(&f);
    assert!(told(&h, 0).is_empty(), "anderes Spiel: {:?} bleibt stehen", told(&h, 0));
    f.campaign.run = 3;
    f.campaign.fresh = true;
    h.listen(&f);
    for p in 0..2 {
        let want = [entry(LINE_START1, LINE_START2), entry(LINE_ARR_A, "")];
        assert_eq!(told(&h, p), want, "neue Kampagne, Spieler {}", p + 1);
    }
    h.listen(&Frame::default());
    assert!(
        told(&h, 0).is_empty() && told(&h, 1).is_empty(),
        "ohne Spiel bleiben Einträge stehen"
    );
}
