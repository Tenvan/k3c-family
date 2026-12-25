//! Tests zu den Profilen (Port von `engine/balance/profiles_test.go`, BAL3, BAL6, B-300). Die langen (Go `-short` überspringt sie) sind `ignore = "lang"`.

use k3c_data::balance_targets::Target;

use crate::run::{Matrix, run};
use crate::scope::validate_target;

fn matrix(bot: &str, players: i64) -> Matrix {
    Matrix {
        seeds: vec!["1".into()],
        players: vec![players],
        bots: vec![bot.into()],
        depths: vec![0],
        days: 1,
        ..Matrix::default()
    }
}

/// BAL3/AC-01: Jedes neue Profil liefert mit gleichem Seed und gleichen Daten byte-gleiche, gültige Kennzahlen.
#[test]
#[ignore = "lang"]
fn neue_profile_gleiche_bytes() {
    for (bot, players) in [
        ("walls", 2),
        ("economy", 2),
        ("wirtschaft", 2),
        ("coop2", 2),
        ("coop4", 4),
    ] {
        let m = matrix(bot, players);
        let r = run(&m).expect("Lauf");
        assert!(r.results[0].valid, "{bot} ungültig: {}", r.results[0].error);
        let a = r.json().expect("JSON");
        let b = run(&m).expect("Lauf").json().expect("JSON");
        assert_eq!(a, b, "{bot}: zwei Läufe mit gleichem Seed liefern verschiedenes JSON");
    }
}

/// Mauern zuerst baut an Tag 1 eine Mauer; Wirtschaft zuerst wirbt an Tag 1 an und baut keine Mauer.
#[test]
fn mauern_und_wirtschaft_zuerst() {
    let mut m = matrix("walls", 2);
    m.bots = vec!["walls".into(), "economy".into()];
    let r = run(&m).expect("Lauf");
    let (walls, eco) = (
        r.results[0].metrics.as_ref().expect("walls"),
        r.results[1].metrics.as_ref().expect("economy"),
    );
    assert!(walls.first_wall_tick.is_some(), "walls: keine Mauer an Tag 1");
    if let (Some(wall), Some(dusk)) = (eco.first_wall_tick, eco.days[0].dusk_tick) {
        assert!(wall > dusk, "economy: Mauer an Tag 1 (Tick {wall})");
    }
    assert!(
        eco.days[0].expense != 0,
        "economy: an Tag 1 nichts bezahlt (kein Anwerben)"
    );
}

/// B-158 › Ausnahmefälle: Ein Profil mit mehr Spielern als das Szenario ist ein Fehler beim Start.
#[test]
fn profil_zu_wenige_spieler() {
    for (bot, players) in [("coop2", 1), ("coop4", 2), ("coop4", 3)] {
        let err = run(&matrix(bot, players)).expect_err("Fehler beim Start");
        assert!(
            err.to_string().contains("braucht"),
            "{bot} mit {players} Spielern: {err}"
        );
        let g = Target {
            measure: "castleHeld".into(),
            name: "x".into(),
            rule: "x".into(),
            kind: "share".into(),
            players,
            bot: bot.into(),
            days: 1,
            lower: Some(0.0),
            ..Target::default()
        };
        let err = validate_target(&g).expect_err("Ziel mit zu wenigen Spielern");
        assert!(
            err.to_string().contains("braucht"),
            "Ziel {bot} mit {players} Spielern: {err}"
        );
    }
}

/// BAL6/AC-02 (B-300/AC-01): „Mauern zuerst“ spielt messbar anders als „sparsam“: Es baut an Tag 1 einen Turm, „sparsam“ nie.
#[test]
fn mauern_zuerst_anders_als_sparsam() {
    let mut m = matrix("walls", 2);
    m.bots = vec!["walls".into(), "saver".into()];
    let r = run(&m).expect("Lauf");
    let (walls, saver) = (
        r.results[0].metrics.as_ref().expect("walls"),
        r.results[1].metrics.as_ref().expect("saver"),
    );
    assert!(walls.first_tower_tick.is_some(), "walls: kein Turm an Tag 1");
    assert!(
        saver.first_tower_tick.is_none(),
        "saver: Turm bei Tick {:?}",
        saver.first_tower_tick
    );
}
