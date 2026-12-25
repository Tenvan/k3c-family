//! Start mit der gemalten Grafik: Er kommt ohne Papier und Rig aus, und fehlt etwas Gemaltes, gibt es eine Meldung mit Stück
//! und Abhilfe statt eines halben Bilds.

use std::collections::BTreeSet;

use k3c_data::painted::PAINTED_LEVELS;
use k3c_platform::NullCanvas;

use super::*;
use crate::art::asked;
use crate::local::testutil::with_repo_worlds;
use crate::view::session::NewGame;

/// Der Grafikordner des Repos; `None` ohne gemalte Bilder, mit `K3C_PAINTED_REQUIRE` (CI) ein Fehler.
pub(in crate::game) fn painted_grafik() -> Option<std::path::PathBuf> {
    let grafik = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik");
    if complete::files(&grafik).is_ok() {
        return Some(grafik);
    }
    const MISSING: &str = "gemalte Grafik fehlt (task gen:gemalt)";
    assert!(std::env::var_os("K3C_PAINTED_REQUIRE").is_none(), "{MISSING}");
    eprintln!("übersprungen: {MISSING}");
    None
}

/// Wie `load_libs`, die Pfade ab der Wurzel des Repos.
pub(in crate::game) fn libs(grafik: &Path, c: &mut dyn Canvas) -> Libs {
    let mut cfg = art_config(&Args::default());
    let root = grafik.join("../..");
    cfg.grafik_dir = grafik.into();
    for p in [&mut cfg.font_path, &mut cfg.title_path] {
        *p = root.join(&*p);
    }
    open_libs(cfg, c).unwrap()
}

/// Beginnt ein Spiel in dieser Tiefe und lädt wie im Fenster, Bild für Bild: Solange die Ebene fehlt, sind beide Hälften dunkel,
/// danach werden sie hell. Liefert die Ebene.
fn enter(g: &mut Game, c: &mut NullCanvas, world: &str, depth: i64) -> String {
    let game = NewGame {
        name: format!("{world}-{depth}"),
        world: world.to_string(),
        depth,
        devices: TWO_DEVICES.to_vec(),
        ..NewGame::default()
    };
    if let Err(e) = g.sim.new_game(game) {
        panic!("{world}, Tiefe {depth} beginnt nicht: {e}");
    }
    let raw = InputState::new();
    for _ in 0..100_000 {
        g.advance_on(&raw, None);
        assert_eq!(g.fault(), None, "{world}, Tiefe {depth}");
        let st = &g.frame.stages[0];
        assert_eq!((st.depth, g.frame.seats.len()), (depth, 2), "{world}");
        let (level, missing) = (st.level.clone(), g.on_the_way(&st.level));
        let dark = [g.held(0), g.held(1)];
        assert!(!missing || dark == [true; 2], "{world}, {level} fehlt noch: {dark:?}");
        g.draw_frame(c, 0.0);
        if !missing && dark == [false; 2] {
            return level;
        }
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    panic!("{world}, Tiefe {depth} wird nie hell");
}

/// NW14 AC-02: Der Start und jede Ebene der ersten Insel jeder Welt laden gemalte Pakete, kein Papierblatt und kein Rig, und
/// die Hälften sind danach hell.
#[test]
fn start_und_alle_ebenen_ohne_papier_und_rig() {
    let Some(grafik) = painted_grafik() else { return };
    let dir = TempDir::new();
    let a = args_in(&dir, &["--seed", "k3c", "--players", "2"]);
    asked::take();
    let c = &mut NullCanvas::painting();
    let libs = libs(&grafik, c);
    let mut g = build_game(&a, with_repo_worlds(open_session(&a)), &libs).unwrap();
    let mut seen = BTreeSet::new();
    let worlds = g.sim.world_list();
    assert!(worlds.len() > 1, "{worlds:?}");
    for world in worlds.iter().map(|w| &w.id) {
        seen.insert(enter(&mut g, c, world, 0));
        let here = &g.frame.campaign.island;
        let island = g.frame.route.iter().find(|r| r.id == *here);
        let stages = island.map_or(0, |r| r.stages);
        assert!(stages > 1, "{world}: Stufen der Insel {here}");
        for depth in 1..stages {
            seen.insert(enter(&mut g, c, world, depth));
        }
    }
    assert_eq!(seen, PAINTED_LEVELS.map(String::from).into());
    let shared = libs.shared.as_ref().unwrap().borrow();
    for lib in [libs.world.as_deref().unwrap(), &*shared] {
        assert_eq!((lib.sheet_count(), lib.levels()), (0, Vec::new()), "Papier");
        assert!(lib.rig_assets().is_none(), "Rig");
    }
    let mut old = asked::take();
    old.retain(|what, _| !what.starts_with("Form ")); // Formen prüft `old_art_tests.rs`
    assert!(old.is_empty(), "alte Grafik angefragt: {old:#?}");
}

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
    let Some(grafik) = painted_grafik() else { return };
    let mut c = NullCanvas::default();
    let e = load_painted(&grafik, &mut c).err();
    assert_eq!(
        (e.as_deref(), c.textures),
        (Some("Diese Grafikkarte kann die gemalte Welt nicht zeichnen."), 0)
    );
}
