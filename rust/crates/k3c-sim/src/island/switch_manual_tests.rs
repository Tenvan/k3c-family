//! B-1381: Mit den nativen Regeln legt das Schiff nur mit bestätigtem Ziel ab (2 Spieler).

use super::switch_testutil::*;
use super::testutil::*;
use super::{Island, choose_island};
use crate::state::World;

fn manual(data: &k3c_data::Data) -> (Island, f64) {
    let (w, _) = test_islands(data);
    let mut isl = gate_island(data, &w, 2);
    set_native(&mut isl, true);
    let x = isl.stages[0].players[0].x;
    open_gate(&mut isl, data);
    (isl, x)
}

fn target(isl: &Island) -> String {
    target_ids(isl).remove(0)
}

fn switch_of(w: &World) -> &crate::state::shared::SwitchState {
    w.island_switch.as_ref().expect("Wechselzustand")
}

#[test]
fn ohne_wahl_legt_das_schiff_nie_ab() {
    let data = test_data();
    let (mut isl, _) = manual(&data);
    step_seconds(&mut isl, &data, 3.0 * data.hub.travel.seconds);
    assert!(
        !isl.switch_ready && isl.switch_progress == 0.0,
        "nur ein Ziel, keine Wahl"
    );
    let s = switch_of(&isl.stages[0]);
    assert!(s.manual && s.choice.is_empty() && !s.missing);
}

#[test]
fn mit_wahl_nach_der_wartezeit_sobald_alle_am_steg_stehen() {
    let data = test_data();
    let secs = data.hub.travel.seconds;
    let (mut isl, x) = manual(&data);
    isl.stages[0].players[1].x = x + 20.0;
    let id = target(&isl);
    choose_island(&mut isl, 0, 0, &id).expect("Wahl");
    step_seconds(&mut isl, &data, secs + 0.5);
    let s = switch_of(&isl.stages[0]);
    assert!(!isl.switch_ready && s.missing && s.choice == id, "einer fehlt");
    isl.stages[0].players[1].x = x;
    step_seconds(&mut isl, &data, 0.5 * secs);
    assert!(!isl.switch_ready && !switch_of(&isl.stages[0]).missing);
    step_seconds(&mut isl, &data, 0.75 * secs);
    assert!(isl.switch_ready, "nach der Wartezeit bereit");
}

#[test]
fn wahl_verfaellt_beim_schliessen_weggehen_und_kronenverlust() {
    let data = test_data();
    type Change = fn(&mut Island);
    let cases: [(&str, Change); 4] = [
        ("Schließen", |i| choose_island(i, 0, 0, "").expect("zurücknehmen")),
        ("Steg verlassen", |i| i.stages[0].players[0].x += 20.0),
        ("Krone verloren", |i| {
            fell(&mut i.stages[0], 0);
            if let Some(c) = i.stages[0].players[0].crown.as_mut() {
                c.x += 40.0; // sonst hebt er sie sofort wieder auf
            }
        }),
        ("Gerät weg", |i| i.stages[0].players[0].free = true),
    ];
    for (name, change) in cases {
        let (mut isl, x) = manual(&data);
        let id = target(&isl);
        choose_island(&mut isl, 0, 0, &id).expect("Wahl");
        step_seconds(&mut isl, &data, 0.5);
        change(&mut isl);
        step_seconds(&mut isl, &data, DT);
        isl.stages[0].players[0].x = x;
        step_seconds(&mut isl, &data, 2.0 * data.hub.travel.seconds);
        assert!(!isl.switch_ready, "{name}: trotzdem abgelegt");
        assert!(switch_of(&isl.stages[0]).choice.is_empty(), "{name}: Wahl bleibt");
    }
}

/// Die letzte Bestätigung gilt; nur der Wählende nimmt sie zurück, im selben Takt gewinnt der höhere Spieler-Index.
#[test]
fn die_letzte_bestaetigung_gilt() {
    let data = test_data();
    let (mut isl, _) = manual(&data);
    let id = target(&isl);
    choose_island(&mut isl, 0, 1, &id).expect("Spieler 1");
    step_seconds(&mut isl, &data, DT);
    choose_island(&mut isl, 0, 0, &id).expect("Spieler 0");
    step_seconds(&mut isl, &data, DT);
    choose_island(&mut isl, 0, 1, "").expect("fremde Rücknahme ist wirkungslos");
    step_seconds(&mut isl, &data, DT);
    assert_eq!(isl.chooser, Some(0));
    choose_island(&mut isl, 0, 0, &id).expect("Spieler 0");
    choose_island(&mut isl, 0, 1, &id).expect("Spieler 1");
    step_seconds(&mut isl, &data, DT);
    assert_eq!(isl.chooser, Some(1));
}

/// Die Bestätigung steht nicht im Spielstand: Nach dem Laden wird neu gewählt.
#[test]
fn nach_dem_laden_neu_bestaetigen() {
    let data = test_data();
    let (mut isl, _) = manual(&data);
    let id = target(&isl);
    choose_island(&mut isl, 0, 0, &id).expect("Wahl");
    step_seconds(&mut isl, &data, DT);
    assert_eq!(isl.chooser, Some(0));
    let mut loaded = isl.clone();
    loaded.chooser = None; // wie nach dem Laden
    step_seconds(&mut loaded, &data, 2.0 * data.hub.travel.seconds);
    assert!(!loaded.switch_ready && loaded.chosen.is_empty());
}
