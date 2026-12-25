//! Kaputte Ebenen im laufenden Spiel: Vorgeladen stehen sie nur im Log, betreten zeigt das Spiel den Grund, statt schwarz zu
//! bleiben. Baut auf den Hilfen von `loading_beside_tests.rs` auf.

use super::*;
use crate::art::pngio::Image;
use crate::art::testutil::temp_dir;
use crate::game::shots::Shooter;
use crate::game::shots_run::{Surface, broken, record};
use crate::game::voyage_testutil::{switched, voy_game_painted};

const TREE: &str = "gemalt/wald/baum-1/ruhe.png";
const TEXT: &str = "Gemalte Ebene Oberwelt (Wald) ist kaputt: wald/baum-1 fehlt. \
    `task gen:gemalt` ausführen oder das Paket neu entpacken.";

/// Der Ordner zu [`grafik`], in dem die Landschaft des Walds kaputt ist.
fn torn(name: &str) -> std::path::PathBuf {
    let root = grafik(name);
    std::fs::write(root.join(TREE), "kein Bild").unwrap();
    root
}

/// Läuft, bis der Wald als kaputt gilt.
fn until_broken(g: &mut Game, c: &mut Batch) {
    for _ in 0..100_000 {
        run(g, c, 1);
        if state(g, "forest") == Pack::Broken {
            return;
        }
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    panic!("der Wald gilt nie als kaputt");
}

#[test]
fn kaputte_nachbarebene_meldet_sich_erst_beim_betreten() {
    let c = &mut Batch::new();
    let mut g = cave_from(torn("broken-nachbar"), c, &[116.0]);
    until_broken(&mut g, c);
    run(&mut g, c, 2 * LOOK);
    assert_eq!(g.fault(), None, "an der Treppe läuft das Spiel weiter");
    assert!(!g.held(0) && !g.loading());
    assert_eq!(broken(&g), None);
    split(&mut g, "cave", "forest");
    assert_eq!(g.fault(), Some(TEXT));
    assert_eq!(broken(&g).as_deref(), Some(TEXT));
    assert_eq!([g.held(0), g.held(1)], [false, true], "seine Hälfte bleibt dunkel");
}

/// Die Landschaft hinter dem Menü lädt nach einem Spiel neu. Ohne Meldung bliebe das Bild schwarz.
#[test]
fn kaputtes_menuebild_ist_eine_meldung() {
    let c = &mut Batch::new();
    let mut g = game_from(torn("broken-menue"), "cave", c);
    assert!(g.frame.stages.is_empty(), "im Menü");
    until_broken(&mut g, c);
    assert!(g.film_set_missing());
    g.sync_levels();
    assert_eq!(g.fault(), Some(TEXT));
}

/// Die Fläche, auf der das Spiel geladen hat, als Zeichenfläche der Aufnahme.
struct Reel<'a>(&'a mut Batch);

impl Surface for Reel<'_> {
    fn canvas(&mut self) -> &mut dyn Canvas {
        self.0
    }

    fn next_image(&mut self) -> Result<Image, String> {
        Ok(Image {
            width: 1,
            height: 1,
            pix: vec![0; 4],
        })
    }
}

/// Nimmt mit `g` ein Bild auf; liefert das Ergebnis und die geschriebenen Dateien.
fn shoot(g: &mut Game, c: &mut Batch, name: &str) -> (Result<(), String>, Vec<String>) {
    let dir = temp_dir(name);
    (g.args.shots, g.args.count) = (dir.display().to_string(), 1);
    g.shots = Some(Shooter::new(&g.args).unwrap());
    assert_eq!(g.fault(), None, "geladen ist noch nichts");
    let res = record(g, &mut Reel(c));
    let found = std::fs::read_dir(&dir).unwrap().flatten();
    let mut names: Vec<_> = found.map(|e| e.file_name().into_string().unwrap()).collect();
    names.sort();
    (res, names)
}

/// `--shots` mit einer kaputten Ebene im Bild: Die Aufnahme endet mit dem Grund und schreibt kein Bild. Mit heiler Grafik
/// schreibt derselbe Lauf Bild und Streifen.
#[test]
fn aufnahme_mit_kaputter_ebene_schreibt_kein_bild() {
    let whole: &[&str] = &["shot-01.png", "strip.png"];
    for (root, want, files) in [
        (grafik("broken-aufnahme-heil"), Ok(()), whole),
        (torn("broken-aufnahme"), Err(TEXT.to_string()), &[]),
    ] {
        let c = &mut Batch::new();
        let mut g = game_from(root, "cave", c);
        split(&mut g, "cave", "forest");
        let (res, names) = shoot(&mut g, c, "broken-aufnahme-bilder");
        assert_eq!(res, want);
        assert_eq!(names, files);
    }
}

/// Dasselbe mit Vorlauf (`--tick`): Er lädt schon im ersten Takt, die kaputte Ebene beendet die Aufnahme ohne Bild (B-1439).
#[test]
fn kaputte_ebene_im_vorlauf_schreibt_kein_bild() {
    let root = grafik("broken-vorlauf");
    std::fs::write(root.join("gemalt/mine/stollen/ruhe.png"), "kein Bild").unwrap();
    let c = &mut Batch::new();
    let (mut g, probe, _) = voy_game_painted(None, vec![switched("b")], (root, c), |_| ());
    g.args.scene.tick = 5;
    let (res, names) = shoot(&mut g, c, "broken-vorlauf-bilder");
    let why = res.unwrap_err();
    assert!(why.contains("mine/stollen fehlt"), "{why}");
    assert!(names.is_empty(), "{names:?}");
    assert!(probe.steps.get() < 5, "nach der Meldung rechnet nichts weiter");
}
