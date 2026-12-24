//! Zeilen der Pause-Seite „Lage der Insel“.

use super::*;
use crate::hud::testutil::{StubView, set_world, two_players};
use k3c_sim::state::{Merchant, Troop};

/// Wirtschaft mit laufendem Ausbau, sonst wie `StubView`.
struct Hub;

impl SimView for Hub {
    fn economy_of(&self, _w: &World) -> crate::props::pending::Economy {
        crate::props::pending::Economy {
            stock_max: 1500,
            hub_level: 1,
            hub_step: 1,
            hub_upgrade: Some(crate::props::pending::HubUpgrade {
                gold: 4,
                paid: 1,
                steps: 3,
                material: k3c_data::hub::Stock {
                    stone: 25,
                    ..Default::default()
                },
                ..Default::default()
            }),
            fighters: 10,
            troop_limit: 10,
            ..Default::default()
        }
    }
    fn site_gold_left(&self, w: &World, s: &k3c_sim::state::Site) -> (i64, bool) {
        StubView.site_gold_left(w, s)
    }
    fn site_payable(&self, w: &World, s: &k3c_sim::state::Site) -> bool {
        StubView.site_payable(w, s)
    }
    fn site_needs_clearing(&self, w: &World, s: &k3c_sim::state::Site) -> bool {
        StubView.site_needs_clearing(w, s)
    }
    fn shield_rack(&self, w: &World) -> (f64, i64, bool) {
        StubView.shield_rack(w)
    }
    fn combat_spots(&self, w: &World) -> Vec<crate::props::pending::CombatSpot> {
        StubView.combat_spots(w)
    }
    fn at_lair(&self, w: &World, p: &Player) -> bool {
        StubView.at_lair(w, p)
    }
    fn spot_near(&self, w: &World, s: &crate::props::pending::CombatSpot, p: &Player) -> bool {
        StubView.spot_near(w, s, p)
    }
    fn spot_state(
        &self,
        w: &World,
        s: &crate::props::pending::CombatSpot,
        p: &Player,
    ) -> crate::props::pending::SpotState {
        StubView.spot_state(w, s, p)
    }
}

fn island() -> Frame {
    let (mut w, mut f) = two_players(0);
    (w.stock.wood, w.players[0].gold) = (100, 14);
    w.merchant = Some(Merchant {
        resource: "iron".to_string(),
        leaves: 5,
        ..Default::default()
    });
    for job in ["miner", "miner", "builder"] {
        w.troops.push(Troop {
            profession: job.to_string(),
            ..Default::default()
        });
    }
    set_world(&mut f, &w);
    f.campaign.grade = "hard".to_string();
    f
}

fn text(rows: &[IslandRow]) -> Vec<String> {
    rows.iter().map(|r| format!("{}: {}", r.label, r.value)).collect()
}

#[test]
fn zeilen_auf_deutsch() {
    let rows = rows_with(&island(), 0, "de", &Hub);
    let max = crate::hud::data::purse_max_gold();
    assert_eq!(
        text(&rows),
        [
            "Zeit: Tag 1  ·  Dämmerung in 1:40".to_string(),
            "Ort: Oberwelt (Wald)".to_string(),
            "Grad: Hart".to_string(),
            "Burg: Hub-Stufe 1, Ausbau 1 von 3: 1/4 Gold, 25 Stein".to_string(),
            "Kämpfer: 10 von 10, Limit erreicht".to_string(),
            "Händler: Eisen, bis Tag 5".to_string(),
            "Berufe: Bergmann 2, Baumeister 1".to_string(),
            format!("Gold: 14/{max}"),
            "Vorrat: Holz 100/1500".to_string(),
            "Skill-Punkte: 0".to_string(),
        ]
    );
    assert_eq!(rows[2].icon, "icons/siegel-hard");
    assert_eq!(rows[8].icon, "icons/icon-holz");
}

#[test]
fn zeilen_auf_englisch_ohne_deutschen_rest() {
    let rows = text(&rows_with(&island(), 1, "en", &Hub));
    assert_eq!(rows[0], "Time: Day 1  ·  Dusk in 1:40");
    assert_eq!(rows[3], "Castle: Hub level 1, step 1 of 3: 1/4 gold, 25 Stone");
    assert!(
        rows.iter()
            .all(|r| !r.contains("isle.") && !r.contains(['ä', 'ö', 'ü'])),
        "{rows:?}"
    );
}

/// Unter Tage kommt die Aggression dazu, mehrere Stufen stehen als Insel in einer Zeile.
#[test]
fn aggression_und_mehrere_stufen() {
    let mut f = island();
    let mut w = (**f.stages[0].world.as_ref().expect("Welt")).clone();
    w.aggression = Some(12.7);
    set_world(&mut f, &w);
    let mut deep = f.stages[0].clone();
    (deep.index, deep.level) = (1, "cave".to_string());
    f.stages.push(deep);
    let rows = text(&rows_with(&f, 0, "de", &Hub));
    assert_eq!(rows[0], "Zeit: Tag 1  ·  Dämmerung in 1:40");
    assert_eq!(rows[1], "Aggression: 12 %");
    assert_eq!(rows[3], "Insel: Oberwelt (Wald) · Tiefe 1 (Höhle)");
}

#[test]
fn ohne_platz_keine_zeilen_und_keine_marken() {
    let f = island();
    assert!(island_rows(&f, 3, "de").is_empty() && island_marks(&f, 3).is_empty());
    assert!(island_rows(&Frame::default(), 0, "de").is_empty());
    assert!(!island_rows(&f, 0, "de").is_empty() && island_marks(&f, 0).len() >= 3);
}

/// Nacht mit allem, was die volle Anzeige nennt: Welle, zwei Ereignisse, Überfall, beide Monarchen, Gegner.
fn night() -> (Frame, crate::hud::Hud) {
    let mut f = island();
    let mut w = (**f.stages[0].world.as_ref().expect("Welt")).clone();
    (w.width_units, w.castle.x, w.wave) = (200.0, 100.0, 3);
    w.portals = vec![5.0, 195.0];
    w.cycle.phase = "night".to_string();
    w.enemies = vec![Default::default(); 4];
    w.spawn_queue = vec![Default::default(); 2];
    let event = |id: &str, seconds_left| k3c_sim::state::ActiveEvent {
        id: id.to_string(),
        seconds_left,
    };
    w.night_events = vec![event("bloodMoon", 80.0)];
    w.dusk_events = vec![event("fog", 30.0)];
    if let Some(m) = &mut w.merchant {
        m.raid = true;
    }
    set_world(&mut f, &w);
    let mut h = crate::hud::testutil::hud();
    h.listen(&f);
    (f, h)
}

/// Werte der Zeilen mit dem Schlüssel `key`.
fn of(rows: &[IslandRow], key: &str) -> Vec<String> {
    rows.iter().filter(|r| r.key == key).map(|r| r.value.clone()).collect()
}

#[test]
fn entfallen_uhr_und_ort() {
    let (f, h) = night();
    let rows = island_rows(&f, 0, "de");
    assert_eq!(of(&rows, "time"), [h.seats[0].clock_s.as_str()]);
    assert!(h.seats[0].place_s.contains(&of(&rows, "place")[0]));
    assert_eq!(of(&rows, "grade"), ["Hart"], "das Siegel an der Biome-Zeile");
}

#[test]
fn entfallen_welle_mit_restgegnern() {
    let (f, h) = night();
    assert_eq!(h.seats[0].fight_s, "Welle 3: 6 Gegner");
    assert_eq!(of(&island_rows(&f, 0, "de"), "wave"), ["3, noch 6 Gegner"]);
    assert_eq!(of(&island_rows(&f, 0, "en"), "wave"), ["3, 6 foes left"]);
}

/// Jede Zeile des Bandes der vollen Anzeige steht mit ihrer Restzeit auf der Seite.
#[test]
fn entfallen_ereignisse_mit_restzeit_und_ueberfall() {
    let (f, h) = night();
    let rows = island_rows(&f, 0, "de");
    let mut have = of(&rows, "event");
    have.extend(of(&rows, "raid"));
    assert_eq!(have, h.seats[0].ev_s.lines().collect::<Vec<_>>());
    assert_eq!(have.len(), 3);
    assert!(have[0].starts_with("Blutmond") && have[0].ends_with("1:20"), "{have:?}");
}

/// Umbenannte Gegner nennt die volle Anzeige in der Dämmerung; dieselben Namen stehen hier.
#[test]
fn entfallen_gegner_der_nacht() {
    let (mut w, mut f) = crate::hud::foes_tests::dusk_forest();
    crate::hud::foes_tests::rename(&mut w, &[("wolf", "Schatten"), ("goblin", "Räuber")]);
    set_world(&mut f, &w);
    assert_eq!(of(&island_rows(&f, 0, "de"), "foes"), ["Räuber, Schatten"]);
}

#[test]
fn entfallen_gold_vorrat_und_burg() {
    let (f, h) = night();
    let rows = island_rows(&f, 0, "de");
    assert_eq!(of(&rows, "gold"), [h.seats[0].gold_s.as_str()]);
    assert!(of(&rows, "stock")[0].contains("100") && h.seats[0].shared_s.contains("100"));
    assert!(!of(&rows, "fighters").is_empty() && !of(&rows, "merchant").is_empty() && !of(&rows, "jobs").is_empty());
}

/// Das Radar: dieselben Marken am selben Ort, für jeden Spieler mit sich selbst als eigenem König.
#[test]
fn entfallen_radar() {
    let (f, h) = night();
    for p in 0..2 {
        let marks = island_marks(&f, p);
        assert_eq!(marks, h.seats[p].radar);
        use super::super::radar::RadarKind::{Castle, Enemy, Player, Portal};
        let count = |k| marks.iter().filter(|m| m.kind == k).count();
        assert_eq!([Castle, Portal, Enemy, Player].map(count), [1, 2, 4, 2]);
    }
}
