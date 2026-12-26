//! B-1445: Wann ein Startfehler ein Meldungsfenster bekommt und was darin steht.

use super::*;

fn strs(v: &[&str]) -> Vec<String> {
    v.iter().map(|s| (*s).to_string()).collect()
}

/// AC-01: Doppelklick ja; Konsole, Umleitung, Aufnahme, Messung, `sim` und die übrigen Läufe nie.
#[test]
fn fenster_nur_beim_spielen_ohne_ausgabe() {
    for args in [&[][..], &["play"], &["--players", "2"], &["--gibt-es-nicht"]] {
        assert!(by_window(&strs(args), false), "Doppelklick {args:?}");
        assert!(!by_window(&strs(args), true), "Konsole oder Umleitung {args:?}");
    }
    for args in [
        &["--shots", "ort"][..],
        &["-shots=ort", "--gibt-es-nicht"],
        &["play", "--measure", "3"],
        &["--measure=3"],
        &["--measure-load"],
        &["sim"],
        &["sim", "run"],
        &["replay", "x.gz"],
        &["licenses"],
    ] {
        assert!(!by_window(&strs(args), false), "Lauf ohne Zuschauer {args:?}");
    }
}

#[test]
fn text_nennt_ursache_und_logdatei() {
    let t = text(
        "Grafik: a fehlt\nb fehlt\nc fehlt",
        &Ok(PathBuf::from("saves/k3c-game.log")),
    );
    assert!(t.contains("Grafik: a fehlt\n(und 2 weitere Zeilen)"), "{t}");
    assert!(t.ends_with("saves/k3c-game.log"), "{t}");
    let t = text("kaputt", &Err("saves: Zugriff verweigert".into()));
    assert!(
        t.contains("kaputt") && t.contains("nicht schreiben:\nsaves: Zugriff verweigert"),
        "{t}"
    );
}
