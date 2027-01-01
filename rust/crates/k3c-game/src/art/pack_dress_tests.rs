//! B-1417: Je Welt liegt ihr eigenes Bild oder das gemeinsame, nie beide; beim Weltwechsel ist das alte frei.

use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use k3c_platform::{Canvas, Frame};

use crate::art::packs::{Need, Pack, Packs};
use crate::art::packs_testutil::{SHEET, SIDE, Shelfmark, grafik, need, piece, png};
use crate::art::painted_files::Files;

/// Burg mit eigenem Bild in Sengoku und Ägypten, Mauer nur gemeinsam, Feuer nie ersetzt.
fn town(name: &str) -> PathBuf {
    let root = grafik(name);
    for id in [
        "gebaeude-paper/burg",
        "gebaeude-paper/mauer",
        "gebaeude-paper/feuer",
        "gebaeude-sengoku/burg",
        "gebaeude-nil/burg",
        "gebaeude-nil/mauer",
    ] {
        piece(&root, id);
    }
    // Woran man die eigenen erkennt: doppelt so breit
    for id in ["gebaeude-sengoku/burg", "gebaeude-nil/burg", "gebaeude-nil/mauer"] {
        let row = format!(
            r#"{{"datei":"ruhe.png","rahmen":[0,0,2,2],"frameW":{},"frameH":{SIDE}}}"#,
            SIDE * 2
        );
        let dir = root.join("gemalt").join(id);
        std::fs::write(
            dir.join("manifest.json"),
            format!(r#"{{"animationen":{{"ruhe":{row}}}}}"#),
        )
        .unwrap();
        png(&dir.join("ruhe.png"), SIDE * 2, SIDE);
    }
    root
}

fn in_world(level: &str, world: &str) -> Need {
    Need {
        world: Some(world.into()),
        ..need(level)
    }
}

fn visit(p: &mut Packs, c: &mut Frame, n: &Need) {
    p.want(std::slice::from_ref(n), &[]);
    p.run(c, None);
    assert_eq!(p.state(&n.level), Pack::Ready);
    assert!(!p.run(c, None), "lädt immer wieder");
}

/// Breite von Burg und Mauer unter dem gemeinsamen Namen: 2 = das eigene Bild der Welt.
fn wide(p: &Packs) -> [Option<f32>; 2] {
    let art = p.art();
    #[allow(clippy::cast_precision_loss)]
    ["gebaeude-paper/burg", "gebaeude-paper/mauer"].map(|id| art.clip(id, "ruhe").map(|c| c.w / SIDE as f32))
}

fn open(root: &Path, first: Need, c: &mut Frame) -> Packs {
    let p = Packs::open(root, Box::new(Shelfmark::default()), first, c);
    p.unwrap().expect("Ordner da")
}

/// AC-01 und AC-02: eigenes Bild, sonst das gemeinsame; der Wechsel hinterlässt nichts im Speicher.
#[test]
fn weltwechsel_tauscht_die_bilder_und_gibt_die_alten_frei() {
    let c = &mut Frame::new();
    let mut p = open(&town("kleid-wechsel"), need("forest"), c);
    let plain = c.memory();
    assert_eq!(wide(&p), [Some(1.0), Some(1.0)], "ohne Welt das gemeinsame");
    for (world, looks, more) in [
        ("sengoku", [Some(2.0), Some(1.0)], 1),
        ("standard", [Some(1.0), Some(1.0)], 0),
        ("nil", [Some(2.0), Some(2.0)], 2),
        ("sengoku", [Some(2.0), Some(1.0)], 1),
    ] {
        p.forget(&[]);
        visit(&mut p, c, &in_world("cave", world));
        visit(&mut p, c, &in_world("forest", world));
        assert_eq!(wide(&p), looks, "{world}");
        assert!(p.art().clip("gebaeude-sengoku/burg", "ruhe").is_none(), "nur ein Name");
        p.forget(&[in_world("forest", world)]);
        p.run(c, None);
        // Reittier der Welt (`Shelfmark`), dann je eigenes Bild ein Blatt mehr als das gemeinsame
        let own = c.memory() - plain - SHEET;
        assert!(own.abs_diff(more * SHEET) < SHEET / 8, "{world}: {own}");
        assert!(p.art().clip("gebaeude-paper/feuer", "ruhe").is_some(), "{world}");
    }
}

/// AC-01: Ein kaputtes eigenes Bild weicht in jeder geladenen Ebene dem gemeinsamen.
#[test]
fn kaputtes_eigenes_bild_weicht_dem_gemeinsamen() {
    let (root, c) = (town("kleid-kaputt"), &mut Frame::new());
    std::fs::write(root.join("gemalt/gebaeude-nil/burg/ruhe.png"), "kein Bild").unwrap();
    let mut p = open(&root, in_world("forest", "nil"), c);
    assert_eq!(wide(&p), [Some(1.0), Some(2.0)]);
    visit(&mut p, c, &in_world("cave", "nil"));
    assert_eq!(wide(&p), [Some(1.0), Some(2.0)]);
}

#[test]
fn gemeinsam_bleibt_was_keine_welt_ersetzt() {
    let files = Files::scan(&town("kleid-namen")).unwrap().unwrap();
    let names = |l: &[&str]| l.iter().map(|s| (*s).to_string()).collect::<BTreeSet<_>>();
    assert_eq!(files.dressed(), names(&["gebaeude-paper/burg", "gebaeude-paper/mauer"]));
    let shared = crate::art::packs::shared(&files);
    assert!(shared.contains("gebaeude-paper/feuer") && shared.is_disjoint(&files.dressed()));
    let ids = names(&["gebaeude-paper/burg", "gebaeude-paper/mauer", "gebaeude-paper/feuer"]);
    let own = files.dress(&ids, Some("sengoku"), &names(&["gebaeude-paper/mauer"]));
    assert_eq!(own, names(&["gebaeude-sengoku/burg", "gebaeude-paper/feuer"]));
    assert_eq!(files.dress(&ids, Some("standard"), &BTreeSet::new()), ids);
}

/// B-1574: Das Haus der Priesterin ist in Ägypten der eigene Schrein, in Sengoku der gemeinsame; fehlt das eigene Blatt,
/// steht auch in Ägypten der gemeinsame.
#[test]
fn schrein_der_priesterin_hat_in_aegypten_ein_eigenes_bild() {
    const OWN: &str = "gebaeude-nil/schrein";
    const COMMON: &str = "gebaeude-paper/schrein";
    let root = grafik("kleid-schrein");
    let look = |world: &str| {
        let files = Files::scan(&root).unwrap().expect("Ordner da");
        let ids = files.dress(&BTreeSet::from([COMMON.to_string()]), Some(world), &BTreeSet::new());
        ids.into_iter().collect::<Vec<_>>()
    };
    piece(&root, COMMON);
    assert_eq!(look("nil"), [COMMON], "ohne Blatt das bisherige");
    piece(&root, OWN);
    assert_eq!(look("nil"), [OWN]);
    assert_eq!(look("sengoku"), [COMMON]);
}

/// Ein eigenes Bild ohne gemeinsames Gegenstück lädt mit seiner Welt unter dem gemeinsamen Namen, anderswo fehlt es.
#[test]
fn eigenes_bild_ohne_gemeinsames_laedt_nur_mit_seiner_welt() {
    let (root, c) = (grafik("kleid-allein"), &mut Frame::new());
    piece(&root, "objekte/riss-pagode-1");
    let mut p = open(&root, in_world("cave", "sengoku"), c);
    let there = |p: &Packs| p.art().clip("objekte/riss-turm-1", "ruhe").is_some();
    assert!(there(&p), "Sengoku");
    for (world, own) in [("standard", false), ("nil", false), ("sengoku", true)] {
        p.forget(&[]);
        visit(&mut p, c, &in_world("cave", world));
        assert_eq!(there(&p), own, "{world}");
    }
}

/// Ersetzbare Landschaft kommt nur mit der Ebene, die sie zeichnet, nicht mit jeder.
#[test]
fn ersetzbare_landschaft_laedt_nicht_in_fremden_ebenen() {
    let (root, c) = (grafik("kleid-landschaft"), &mut Frame::new());
    for id in [
        "landschaft/burg",
        "landschaft-sengoku/burg",
        "landschaft/jungbaum-1",
        "landschaft-sengoku/jungbaum-1",
    ] {
        piece(&root, id);
    }
    let mut p = open(&root, in_world("cave", "standard"), c);
    for world in ["standard", "sengoku"] {
        p.forget(&[]);
        visit(&mut p, c, &in_world("cave", world));
        let art = p.art();
        assert!(
            art.clip("landschaft/burg", "ruhe").is_none(),
            "{world}: die Höhle zeichnet keine Burg"
        );
        assert!(
            art.clip("landschaft/jungbaum-1", "ruhe").is_some(),
            "{world}: Jungbäume überall"
        );
    }
}

/// Mit jeder Ebene kommt genau, was ohne Kleider gemeinsam wäre, dazu eigene Bilder ohne Gegenstück.
#[test]
fn mit_jeder_ebene_kommt_nur_was_sonst_gemeinsam_waere() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik");
    let scan = || Files::scan(&dir).unwrap().filter(|f| f.ids().next().is_some());
    let (Some(files), Some(mut plain)) = (scan(), scan()) else {
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return;
    };
    plain.homes.dress.clear();
    let shared = crate::art::packs::shared(&plain);
    let bases: BTreeSet<String> = files.ids().filter_map(|id| files.stands_for(id)).collect();
    let there: BTreeSet<String> = files
        .dressed()
        .into_iter()
        .filter(|id| files.jobs(id).is_ok())
        .collect();
    assert_eq!(there, bases.intersection(&shared).cloned().collect());
}

/// Nur oben steht genau, was `data/hub.json` als `topOnly` führt, dazu Baumschule und Hafen mit Schiff (nur in Tiefe 0).
#[test]
fn nur_oben_stehende_bauten_folgen_den_regeln() {
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data");
    let read = |p: &Path| -> serde_json::Value { serde_json::from_slice(&std::fs::read(p).unwrap()).unwrap() };
    let hub = read(&data.join("hub.json"));
    let top = hub["sites"].as_array().unwrap().iter().filter(|s| s["topOnly"] == true);
    let hub_top: Vec<String> = top.map(|s| s["kind"].as_str().unwrap().to_string()).collect();
    let look = |kind: &str| {
        let mut all = crate::props::buildings::HUB_BUILDINGS.iter();
        all.find(|(k, _)| *k == kind).unwrap().1
    };
    let mut want: BTreeSet<&str> = hub_top.iter().map(|k| look(k)).collect();
    want.extend([look("nursery"), "gebaeude-paper/hafen", "gebaeude-paper/schiff"]);
    let homes = crate::art::pack_homes::Homes::load();
    let own: BTreeSet<&String> = homes.worlds.values().flatten().collect();
    let listed = homes.levels["forest"]
        .iter()
        .filter(|id| id.starts_with("gebaeude-paper/") && !own.contains(id));
    assert_eq!(want, listed.map(String::as_str).collect());
    for w in std::fs::read_dir(data.join("worlds")).unwrap() {
        let path = w.unwrap().path();
        for island in read(&path)["islands"].as_array().unwrap() {
            for (depth, chunks) in island["plannedChunks"].as_object().into_iter().flatten() {
                // Auch eine geplante Ruine stünde sonst ohne Bild da
                let text = chunks.to_string();
                let mut kinds = hub_top.iter().map(String::as_str).chain(["harbor", "nursery"]);
                let free = kinds.all(|k| !text.contains(k));
                assert!(depth == "0" || free, "{}: Tiefe {depth}", path.display());
            }
        }
    }
    assert!(homes.lives_in("gebaeude-paper/burg", "cave") && !homes.lives_in("gebaeude-paper/schiff", "cave"));
}
