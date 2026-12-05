//! Tests von `run.rs` (RU30.6): Exit-Code und Meldungen wie `fatal` in `main.go`, ungültige Schalter vor jedem Fenster.

use super::*;

fn strs(v: &[&str]) -> Vec<String> {
    v.iter().map(|s| (*s).to_string()).collect()
}

#[test]
fn fehler_ist_exit_1_ende_ist_exit_0() {
    assert_eq!(finish(Ok(()), false), 0);
    assert_eq!(finish(Ok(()), true), 0);
    assert_eq!(finish(Err("kaputt".to_string()), false), 1);
}

#[test]
fn ungueltige_schalter_enden_vor_dem_fenster() {
    let (res, quiet) = start(&strs(&["--gibt-es-nicht"]));
    let msg = res.err().unwrap_or_default();
    assert!(msg.starts_with("🚫 ungültige Schalter"), "Meldung: {msg}");
    assert!(!quiet);
}

#[test]
fn assets_endet_ohne_fenster_und_ohne_endmeldung() {
    let (res, quiet) = start(&strs(&["--assets"]));
    assert!(res.is_ok(), "{res:?}");
    assert!(quiet, "--assets meldet das Ende nicht (Go: return vor der Meldung)");
}

/// Eigener Ordner unter `.work/` im Repo (kein Temp).
fn work(name: &str) -> String {
    format!(
        "{}/../../../.work/{name}-{}",
        env!("CARGO_MANIFEST_DIR"),
        std::process::id()
    )
}

fn options() -> Options {
    Options {
        dir: PathBuf::from(work("run-playtest")),
        jank_ms: 25.0,
    }
}

#[test]
fn spieltest_gilt_auch_beim_messen() {
    // B-1221/AC-03: beide Läufe vergleichbar, nur mit `--assets` und `--shots` bleibt `--playtest` ohne Wirkung
    let parse = |v: &[&str]| launch::parse(&strs(v)).unwrap();
    assert!(playtest_for(&parse(&["--measure", "5"]), Some(options())).is_some());
    assert!(playtest_for(&parse(&[]), Some(options())).is_some());
    assert!(playtest_for(&parse(&["--assets"]), Some(options())).is_none());
    assert!(playtest_for(&parse(&["--shots", "x", "--seed", "a"]), Some(options())).is_none());
    assert!(playtest_for(&parse(&["--measure", "5"]), None).is_none());
}

#[test]
fn messung_mit_spieltest_arbeitet_im_wegwerf_ordner() {
    let saves = work("run-scratch");
    let args = launch::parse(&strs(&["--saves", &saves, "--measure", "1"])).unwrap();
    let mut seen = String::new();
    let res = in_scratch(&args, |a| {
        seen.clone_from(&a.saves);
        Err("kaputt".to_string())
    });
    assert_eq!(res, Err("kaputt".to_string()));
    assert!(seen != saves && seen.starts_with(&saves), "{seen}");
    assert!(!PathBuf::from(&seen).exists(), "auch nach einem Fehler entfernt");
    let args = launch::parse(&strs(&["--saves", &saves])).unwrap();
    in_scratch(&args, |a| {
        assert_eq!(a.saves, saves, "ohne Messung die echten Spielstände");
        Ok(())
    })
    .unwrap();
    let _ = std::fs::remove_dir_all(&saves);
}

#[test]
fn beim_messen_erzwingt_der_spieltest_kein_vollbild() {
    // B-1221/AC-03: gleicher Fenstermodus mit und ohne `--playtest`, sonst vergleicht die Messung nichts
    let measure = launch::parse(&strs(&["--measure", "5"])).unwrap();
    let plain = launch::parse(&strs(&[])).unwrap();
    assert!(!playtest_window(&measure).fullscreen);
    assert!(playtest_window(&plain).fullscreen, "die Aufnahme zeigt den Monitor");
    for wish in [None, Some(false), Some(true)] {
        assert_eq!(playtest_fullscreen(true, wish), wish, "wie ohne Spieltest");
    }
    assert_eq!(playtest_fullscreen(false, Some(false)), Some(true));
    assert_eq!(playtest_fullscreen(false, None), None);
}

#[test]
fn messung_endet_ohne_fragebogen() {
    // niemand füllt beim Messen den Fragebogen aus, sonst endet der Lauf nie
    for (flags, survey) in [(vec!["--measure", "5"], false), (vec![], true)] {
        let args = launch::parse(&strs(&flags)).unwrap();
        let mut pt = playtest_of(&args, &options());
        let mut f = crate::view::frame::Frame::default();
        f.seats.push(crate::view::frame::Seat::default());
        pt.step(&InputState::new(), Some(&f), 1_000);
        pt.survey_begin(2_000);
        assert_eq!(pt.survey().is_some(), survey, "{flags:?}");
    }
    let _ = std::fs::remove_dir_all(options().dir);
}

#[test]
fn wegwerf_ordner_der_messung_liegt_neben_den_spielstaenden() {
    let saves = format!(
        "{}/../../../.work/run-measure-{}",
        env!("CARGO_MANIFEST_DIR"),
        std::process::id()
    );
    let args = launch::parse(&strs(&[
        "--saves",
        &saves,
        "--measure",
        "1",
        "--grafik",
        "gibt-es-nicht",
    ]))
    .unwrap();
    // Die Grafik fehlt: das Fenster würde die Meldung zeigen, `launch::run` öffnet es hier nicht, darum prüft der Test
    // nur die Ordner-Logik von `shot_saves` und `remove_temp`.
    let tmp = shot_saves(&args).unwrap();
    assert!(tmp.starts_with(&saves) && tmp.is_dir(), "{tmp:?}");
    remove_temp(&tmp);
    assert!(!tmp.exists(), "Wegwerf-Ordner entfernt");
    let _ = std::fs::remove_dir_all(&saves);
}
