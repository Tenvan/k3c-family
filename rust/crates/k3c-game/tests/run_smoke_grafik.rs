//! Smoke-Test des ganzen Programms (`Launch`) mit der gemalten Grafik aus `public/grafik` (RU48.3). Eigene Datei, weil der
//! Test das Arbeitsverzeichnis auf die Repo-Wurzel setzt (Schrift und Rigs liegen relativ dazu) und das keine parallelen
//! Tests stören darf.

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)] // Testcode: Fehlschlag ist der Befund

use k3c_game::game::launch::parse;
use k3c_platform::{InputScript, NullCanvas, ScriptEntry, run_headless_on};

/// Eingabe: je Taste ein Druck von 3 Takten, alle 12 Takte einer (Menüs nehmen nur die Flanke).
fn presses(keys: &[k3c_platform::Key]) -> InputScript {
    let entries = keys
        .iter()
        .enumerate()
        .flat_map(|(i, &key)| {
            let step = 12 * (i as u64 + 1);
            [
                ScriptEntry {
                    step,
                    keys: vec![key],
                    pads: Vec::new(),
                },
                ScriptEntry {
                    step: step + 3,
                    keys: Vec::new(),
                    pads: Vec::new(),
                },
            ]
        })
        .collect();
    InputScript::new(entries)
}

/// Das ganze Programm (`Launch`) mit der Grafik aus `public/grafik`, auf einer Fläche, die nur zählt, aber gemalte Szenen
/// annimmt: Grafik laden, Menü, Neues Spiel mit einem Spieler, laufen und zeichnen. Ohne `task gen:gemalt` (und bis zum Ende
/// des Papierschnitts `task gen:paper`) übersprungen (`K3C_PAINTED_REQUIRE=1`: Fehler).
#[test]
fn launch_mit_grafik_menue_und_spiel() {
    use k3c_platform::Key::{ArrowDown, Enter};
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let grafik = root.join("public/grafik");
    let da = |group: &str| {
        std::fs::read_dir(grafik.join(group))
            .is_ok_and(|d| d.flatten().any(|e| e.path().join("manifest.json").is_file()))
    };
    if !da("gemalt/landschaft") || !da("hintergruende") {
        const MISSING: &str = "Grafik fehlt (task gen:gemalt, task gen:paper)";
        assert!(std::env::var_os("K3C_PAINTED_REQUIRE").is_none(), "{MISSING}");
        eprintln!("übersprungen: {MISSING}");
        return;
    }
    let dir = format!("{}/run-smoke-launch", env!("CARGO_TARGET_TMPDIR"));
    let _ = std::fs::remove_dir_all(&dir);
    let args = parse(&[
        "--saves".into(),
        dir,
        "--grafik".into(),
        grafik.to_string_lossy().into_owned(),
        "--film".into(), // sonst nimmt der Vorspann die ersten Tasten
        "aus".into(),
    ])
    .expect("Schalter");
    let mut app = k3c_game::game::launch::Launch::new(&args);
    let keys = [
        Enter, Enter, ArrowDown, ArrowDown, ArrowDown, ArrowDown, ArrowDown, Enter,
    ];
    // die Rigs und die Schrift liegen relativ zur Repo-Wurzel
    std::env::set_current_dir(&root).expect("Repo-Wurzel");
    // K3C_SMOKE_TICKS=17000 lässt das Spiel mit Grafik bis in die Nacht laufen (Standard: 900 Takte, schnell)
    let ticks = std::env::var("K3C_SMOKE_TICKS")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(900);
    let mut c = NullCanvas::painting();
    k3c_data::look::with_profile("k2c", || {
        run_headless_on(&mut app, &mut c, ticks, Some(&presses(&keys)));
    });
    assert_eq!(app.fault(), None, "kein Fehler beim Start oder im Takt");
    let g = app.game().expect("Spiel gebaut");
    assert_eq!(g.mode(), k3c_game::game::Mode::Play);
    assert!(c.textures > 50, "Grafik geladen: {} Texturen", c.textures);
    assert!(c.sprites > 0, "Sprites gezeichnet");
    assert!(c.painted > 0, "gemalte Welt gezeichnet");
}
