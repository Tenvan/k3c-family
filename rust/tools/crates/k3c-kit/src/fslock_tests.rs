use std::io;

use super::{ERROR_ACCESS_DENIED, TRIES, is_locked, is_locked_text, retry};
use crate::logger::Logger;

fn locked() -> io::Error {
    io::Error::from_raw_os_error(ERROR_ACCESS_DENIED)
}

/// Eine kurz gehaltene Datei wird wiederholt; unter anderen Systemen gilt kein Fehler als Sperre.
#[test]
fn retry_wiederholt_gesperrte_datei() {
    let mut n = 0;
    let result = retry("a", &Logger::discard(), || {
        n += 1;
        if n < 3 { Err(locked()) } else { Ok(n) }
    });
    if cfg!(windows) {
        assert_eq!(result.unwrap(), 3);
    } else {
        assert!(result.is_err());
        assert_eq!(n, 1);
    }
}

/// Jeder andere Fehler schlägt sofort durch, ohne Wiederholung.
#[test]
fn retry_ignoriert_andere_fehler() {
    let mut n = 0;
    let result: io::Result<()> = retry("a", &Logger::discard(), || {
        n += 1;
        Err(io::Error::from(io::ErrorKind::NotFound))
    });
    assert!(result.is_err());
    assert_eq!(n, 1);
}

/// Eine dauerhaft gesperrte Datei gibt nach höchstens `TRIES` Versuchen auf und meldet den letzten Fehler.
#[test]
fn retry_gibt_nach_den_versuchen_auf() {
    let mut n = 0;
    let result: io::Result<()> = retry("a", &Logger::discard(), || {
        n += 1;
        Err(locked())
    });
    assert!(result.is_err());
    assert_eq!(n, if cfg!(windows) { TRIES } else { 1 });
}

#[test]
fn sperre_im_text_und_im_fehler_erkannt() {
    assert!(is_locked_text("error: unable to write: Permission denied"));
    assert!(is_locked_text("Zugriff verweigert. (os error 5)"));
    assert!(!is_locked_text("fatal: not a git repository"));
    assert_eq!(is_locked(&locked()), cfg!(windows));
    assert!(!is_locked(&io::Error::from(io::ErrorKind::NotFound)));
}

/// `run` gibt den Ausgang eines Programms unverändert zurück: Erfolg wie Fehler ohne Sperre (kein Wiederholen).
#[test]
fn run_wiederholt_nur_sperren() {
    let mut ok = std::process::Command::new("git");
    ok.arg("--version");
    assert!(super::run(&mut ok).unwrap().status.success());
    let mut bad = std::process::Command::new("git");
    bad.args(["-C", ".", "no-such-subcommand"]);
    let out = super::run(&mut bad).unwrap();
    assert!(!out.status.success());
}
