//! AC-24: Löschen und das Verlassen des Spiels warten auf einen Stand, der noch unterwegs ist.

use super::*;

#[test]
fn loeschen_und_verlassen_warten_auf_den_wartenden_stand() {
    let dir = TempDir::new();
    let file = dir.path().join("spiel-1.json");
    let mut s = slow_game(&dir);
    std::fs::write(dir.path().join("alt.json"), "{}").expect("alter Stand");
    s.delete("alt").expect("löschen");
    assert!(file.exists(), "Löschen hat nicht gewartet");
    let _ = std::fs::remove_file(&file);
    s.with_room(|r, env| r.save(env));
    assert!(!file.exists(), "der Takt hat gewartet");
    s.close().expect("Spiel verlassen");
    assert!(file.exists(), "Verlassen hat nicht gewartet");
}
