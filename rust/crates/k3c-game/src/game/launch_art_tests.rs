//! Start ohne vollständige gemalte Grafik: eine Meldung mit Stück und Abhilfe statt eines halben Bilds.

use super::*;

/// Ohne Grafik zeigt das Programm eine Meldung mit dem Befehl `task gen:gemalt`, es stürzt nicht ab.
#[test]
fn fehlende_grafik_ist_eine_meldung() {
    let a = args(&["--grafik", "gibt-es-nicht"]);
    let mut app = Launch::new(&a);
    run_headless(&mut app, 3, None);
    let msg = app.fault().unwrap_or_default().to_string();
    assert!(
        msg.starts_with("Grafik fehlt: ") && msg.contains("`task gen:gemalt`"),
        "Meldung: {msg}"
    );
    assert_eq!(app.fault.as_ref().map(|f| f.lines()[0].as_str()), Some("Grafik fehlt"));
    assert!(app.game().is_none());
}

/// Ein halbes oder leeres Blatt startet kein Spiel, sondern steht mit seinem Grund in der Meldung; geladen ist nichts.
#[test]
fn kaputte_gemalte_grafik_ist_eine_meldung() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../target/launch-test/gemalt-kaputt");
    let dir = root.join("gemalt/anzeige/auge"); // das erste Stück der Liste
    std::fs::create_dir_all(&dir).unwrap();
    for (manifest, why) in [
        ("{\"animationen\":{\"ruhe\":", "manifest.json: EOF"),
        ("{\"animationen\":{}}", "keine Bewegung"),
    ] {
        std::fs::write(dir.join("manifest.json"), manifest).unwrap();
        let c = &mut k3c_platform::Frame::new();
        let e = load_painted(&root, c).err().unwrap_or_default();
        assert!(e.contains("erstes gemalt/anzeige/auge (") && e.contains(why), "{e}");
        assert_eq!(c.memory(), 0, "{manifest}");
    }
}

/// Eine Fläche ohne gemalte Szenen zeigt nichts halb, sie sagt es. Ohne Bilder im Repo übersprungen, mit
/// `K3C_PAINTED_REQUIRE` (CI) ein Fehler.
#[test]
fn flaeche_ohne_gemaltes_ist_eine_meldung() {
    let grafik = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik");
    if complete::files(&grafik).is_err() {
        assert!(
            std::env::var_os("K3C_PAINTED_REQUIRE").is_none(),
            "gemalte Grafik fehlt (task gen:gemalt)"
        );
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return;
    }
    let mut c = k3c_platform::NullCanvas::default();
    let e = load_painted(&grafik, &mut c).err();
    assert_eq!(
        (e.as_deref(), c.textures),
        (Some("Diese Grafikkarte kann die gemalte Welt nicht zeichnen."), 0)
    );
}
