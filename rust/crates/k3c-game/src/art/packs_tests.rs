//! Pakete der gemalten Ebenen: höchstens zwei, Frist, Vorrang, Bytes je Bild, kaputte Ebenen.

use k3c_platform::{Frame, NullCanvas};

use super::*;
use crate::art::ArtError;
use crate::art::packs_testutil::{SHEET, SIDE, Shelfmark, grafik, need, piece, piece_from, png};
use crate::art::painted_files::Files;
use crate::art::testutil::temp_dir;

fn open(root: &Path, first: &str, c: &mut Frame) -> Packs {
    let packs = Packs::open(root, Box::new(Shelfmark::default()), need(first), c);
    packs.unwrap().expect("Ordner da")
}

fn sheets(c: &Frame) -> u64 {
    assert_eq!(c.memory() % SHEET, 0, "nur ganze Blätter");
    c.memory() / SHEET
}

/// Meldet `ticks` Takte lang dasselbe und lädt dabei in einem Zug.
fn ticks(p: &mut Packs, c: &mut Frame, n: u32, here: &[&str], near: &[&str]) {
    let list = |l: &[&str]| l.iter().map(|x| need(x)).collect::<Vec<_>>();
    for _ in 0..n {
        p.want(&list(here), &list(near));
        p.run(c, None);
        assert!(p.levels.len() <= LEVELS, "höchstens zwei Ebenen");
    }
}

fn names(p: &Packs) -> Vec<&str> {
    let mut out: Vec<&str> = p.levels().collect();
    out.sort_unstable();
    out
}

/// AC-07: Das verlassene Paket liegt genau die Frist, dann ist sein Speicher frei; geteilte Stücke bleiben.
#[test]
fn verlassene_ebene_ist_nach_der_frist_frei() {
    let c = &mut Frame::new();
    let mut p = open(&grafik("packs-frist"), "forest", c);
    assert_eq!(sheets(c), 4, "Gemeinsames, zwei Bäume, Licht");
    ticks(&mut p, c, 1, &["forest", "cave"], &[]);
    assert_eq!(sheets(c), 5, "Das Licht liegt einmal");
    ticks(&mut p, c, IDLE - 1, &["cave"], &[]);
    assert_eq!(p.state("forest"), Pack::Ready, "Frist läuft noch");
    ticks(&mut p, c, 1, &["cave"], &[]);
    assert_eq!((names(&p), sheets(c)), (vec!["cave"], 3));
    assert!(p.art().clip("licht/schein", "ruhe").is_some(), "geteiltes Stück bleibt");
    assert!(p.art().clip("wald/baum-1", "ruhe").is_none());
}

/// AC-07: Eine dritte Ebene verdrängt die verlassene sofort, ein Inselwechsel alle ohne Spieler.
#[test]
fn dritte_ebene_und_inselwechsel_geben_sofort_frei() {
    let c = &mut Frame::new();
    let mut p = open(&grafik("packs-dritte"), "forest", c);
    ticks(&mut p, c, 1, &["cave"], &[]);
    assert_eq!(names(&p), ["cave", "forest"]);
    ticks(&mut p, c, 1, &["cave"], &["mine"]);
    assert_eq!(names(&p), ["cave", "mine"], "Vorladen verdrängt die verlassene");
    ticks(&mut p, c, 1, &["cave", "mine"], &["forest"]);
    assert_eq!(names(&p), ["cave", "mine"], "zwei Spieler: kein Platz zum Vorladen");
    p.forget(&[need("mine")]);
    p.run(c, None);
    assert_eq!((names(&p), sheets(c)), (vec!["mine"], 2));
}

/// Quellgruppen aus `data/painted-packs.json`: Objekte des Walds nur dort, die der Tiefen einmal für alle, bis die letzte geht.
#[test]
fn quellgruppen_liegen_nur_bei_ihren_ebenen() {
    let (root, c) = (grafik("packs-quelle"), &mut Frame::new());
    piece_from(&root, "objekte/gatter", "forest-things");
    piece_from(&root, "objekte/ader", "depths");
    piece_from(&root, "objekte/truhe", "things");
    let mut p = open(&root, "forest", c);
    let has = |p: &Packs, id: &str| p.art().clip(&format!("objekte/{id}"), "ruhe").is_some();
    let all = |p: &Packs| ["gatter", "ader", "truhe"].map(|id| has(p, id));
    assert_eq!(all(&p), [true, false, true]);
    ticks(&mut p, c, 1, &["cave"], &["mine"]);
    assert_eq!(all(&p), [false, true, true], "der Wald ist verdrängt");
    assert_eq!(sheets(c), 6, "Ader einmal für beide Tiefen");
    ticks(&mut p, c, IDLE, &["mine"], &[]);
    assert_eq!((names(&p), all(&p)), (vec!["mine"], [false, true, true]));
    ticks(&mut p, c, IDLE, &["forest"], &[]);
    assert_eq!(all(&p), [true, false, true], "mit der letzten Tiefe frei");
}

/// Zwischen zwei Reisepunkten bleibt, was schon liegt; sonst lüde jeder Schritt um.
#[test]
fn vorladen_springt_nicht_hin_und_her() {
    let c = &mut Frame::new();
    let mut p = open(&grafik("packs-treppen"), "cave", c);
    ticks(&mut p, c, 1, &["cave"], &["forest", "mine"]);
    assert_eq!(names(&p), ["cave", "forest"]);
    ticks(&mut p, c, IDLE + 5, &["cave"], &["mine", "forest"]);
    assert_eq!(names(&p), ["cave", "forest"]);
    ticks(&mut p, c, 1, &["cave"], &["mine"]);
    assert_eq!(names(&p), ["cave", "mine"]);
}

/// AC-08: Kein Bild lädt mehr als sein Budget hoch, große Blätter kommen in Streifen, und bereit ist die Ebene erst mit dem
/// letzten Streifen.
#[test]
fn hochladen_haelt_das_budget_je_bild() {
    let c = &mut Frame::new();
    let mut p = open(&grafik("packs-bytes"), "forest", c);
    c.take_strips();
    let room = u64::from(SIDE) * 4 * 10; // zehn Zeilen eines Blatts
    let (mut sent, mut frames) = (0, 0);
    while p.state("cave") != Pack::Ready {
        p.want(&[need("forest"), need("cave")], &[]);
        p.run(c, Some(&mut room.clone()));
        let bytes: u64 = c.take_strips().map(|(_, s)| s.bytes()).sum();
        assert!(bytes <= room, "{bytes} Byte in einem Bild");
        assert_eq!(p.art().covers("cave"), p.state("cave") == Pack::Ready);
        (sent, frames) = (sent + bytes, frames + 1);
        assert!(frames < 100_000, "wird nie fertig");
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    assert_eq!(sent, SHEET, "nur der Fels fehlte");
    assert!(sent.div_ceil(room) > 5, "das Blatt brauchte mehrere Bilder");
    const { assert!(ROOM <= 8 << 20) };
}

/// Alle Stufen, Normalen und Glut kommen vollständig an, auch über Streifen.
#[test]
fn streifen_decken_jede_stufe_ab() {
    let c = &mut Frame::new();
    open(&grafik("packs-stufen"), "forest", c);
    let mut rows: BTreeMap<(u32, u32), u32> = BTreeMap::new();
    for (t, s) in c.take_strips() {
        *rows.entry((t.0, s.level)).or_default() += s.rows.end - s.rows.start;
    }
    assert_eq!(rows.len(), 4 * 3);
    assert!(rows.iter().all(|((_, level), n)| *n == SIDE >> level));
}

/// Ein Spieler kommt an, während eine andere Ebene vorlädt: Seine geht vor, das halbe Laden gibt alles frei.
#[test]
fn ebene_mit_spieler_geht_vor() {
    let c = &mut Frame::new();
    let mut p = open(&grafik("packs-vorrang"), "forest", c);
    p.want(&[need("forest")], &[need("cave")]);
    while p.load.as_ref().is_none_or(|_| c.memory() == 4 * SHEET) {
        p.run(c, Some(&mut 64));
    }
    p.want(&[need("forest"), need("mine")], &[]);
    p.run(c, None);
    assert_eq!((names(&p), sheets(c)), (vec!["forest", "mine"], 5));
}

/// Der Endboss kommt und geht mit der Insel, ohne den Wald neu zu laden.
#[test]
fn endboss_nur_mit_bau() {
    let c = &mut Frame::new();
    let mut p = open(&grafik("packs-bau"), "forest", c);
    let epoch = p.art().epoch("forest");
    let lair = Need {
        lair: Lair::Boss("x".into()),
        ..need("forest")
    };
    p.want(std::slice::from_ref(&lair), &[]);
    assert_eq!(p.state("forest"), Pack::Loading);
    p.run(c, None);
    assert!(p.art().clip("bosse/haeuptling", "ruhe").is_some() && p.art().epoch("forest") > epoch);
    let epoch = p.art().epoch("forest");
    ticks(&mut p, c, 1, &["forest"], &[]);
    assert_eq!(
        (sheets(c), p.art().epoch("forest")),
        (4, epoch),
        "weniger ist kein neues Laden"
    );
}

/// Eine kaputte oder unbekannte Ebene bleibt Papier, die anderen bleiben gemalt, und ihr Speicher ist frei.
#[test]
fn kaputte_ebene_betrifft_nur_sich() {
    let root = grafik("packs-kaputt");
    std::fs::write(root.join("gemalt/hoehle/fels/ruhe.png"), "kein Bild").unwrap();
    let c = &mut Frame::new();
    let mut p = open(&root, "forest", c);
    ticks(&mut p, c, 2, &["forest", "cave"], &["nirgendwo"]);
    let states = ["forest", "cave", "mine"].map(|l| p.state(l));
    assert_eq!(states, [Pack::Ready, Pack::Broken, Pack::Absent]);
    assert!(p.art().covers("forest") && !p.art().covers("cave"));
    assert_eq!(sheets(c), 4);
    let book = Shelfmark {
        bad: vec!["forest"],
        ..Shelfmark::default()
    };
    let q = Packs::open(&root, Box::new(book), need("forest"), c)
        .unwrap()
        .expect("Gemeinsames liegt");
    assert_eq!(q.state("forest"), Pack::Broken, "Stücke da, Prüfung scheitert");
}

/// Schon die Tabelle der ersten Ebene ist kaputt: Gemeinsames lädt trotzdem, die anderen Ebenen erscheinen gemalt.
#[test]
fn kaputte_tabelle_der_ersten_ebene_betrifft_nur_sie() {
    let (root, c) = (grafik("packs-tabelle"), &mut Frame::new());
    let torn = || Shelfmark {
        torn: vec!["forest"],
        ..Shelfmark::default()
    };
    let open = |c: &mut Frame| Packs::open(&root, Box::new(torn()), need("forest"), c);
    let mut p = open(c).expect("Gemeinsames ist heil").expect("Ordner da");
    assert_eq!((p.state("forest"), sheets(c)), (Pack::Broken, 1));
    ticks(&mut p, c, 1, &["cave"], &["forest"]);
    assert_eq!((p.state("cave"), names(&p)), (Pack::Ready, vec!["cave"]));
    // Fehlt zugleich Gemeinsames, nennt der Fehler dieses Stück
    std::fs::write(root.join("gemalt/figuren/koenig/ruhe.png"), "kein Bild").unwrap();
    let c = &mut Frame::new();
    assert!(open(c).err().is_some_and(|e| e.contains("koenig")));
    assert_eq!(c.memory(), 0, "alles frei");
}

/// Fehlt Gemeinsames, gibt es gar keine gemalte Grafik; der Fehler nennt das Stück und der Speicher ist frei.
#[test]
fn kaputtes_gemeinsames_nennt_seinen_namen() {
    let cases = [
        ("schmal", "\"frameW\":64", "\"frameW\":65"),
        ("niedrig", "\"frameH\":64", "\"frameH\":64,\"frames\":2"),
        ("ohne-rahmen", "\"rahmen\":[0,0,2,2],", ""),
        ("ohne-breite", "\"frameW\":64,", ""),
        ("ohne-datei", "ruhe.png", "fehlt.png"),
        ("halbes-manifest", "\"frameW\"", "\"fra"),
    ];
    for (name, from, to) in cases {
        let root = grafik(&format!("packs-{name}"));
        let path = root.join("gemalt/figuren/koenig/manifest.json");
        let text = std::fs::read_to_string(&path).unwrap();
        assert!(text.contains(from), "{name}");
        std::fs::write(&path, text.replacen(from, to, 1)).unwrap();
        let c = &mut Frame::new();
        let e = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c).err();
        assert!(e.is_some_and(|e| e.contains("koenig")), "{name}");
        assert_eq!(c.memory(), 0, "{name}: alles frei");
    }
}

#[test]
fn ohne_ordner_bleibt_es_beim_papier() -> Result<(), ArtError> {
    let c = &mut NullCanvas::default();
    let p = Packs::open(
        &temp_dir("packs-leer"),
        Box::new(Shelfmark::default()),
        need("forest"),
        c,
    );
    assert!(p.unwrap().is_none());
    Ok(())
}

const GUT: &str = r#"{"animationen":{"lauf":{"frames":3,"fps":10,"datei":"lauf.png","rahmen":[-2,-4,4,6],"frameW":4,"frameH":6,"spalten":2,"weg":1.5,"treffer":0.25,"punkte":{"hand":[[1,-2],[2,-2],[3,-2]]}}}}"#;

#[test]
fn raster_und_fusspunkt_stimmen() {
    let root = temp_dir("gemalt-gut");
    let dir = root.join("gemalt/truppen/bauer");
    std::fs::create_dir_all(&dir).unwrap();
    png(&dir.join("lauf.png"), 8, 12);
    std::fs::write(dir.join("manifest.json"), GUT).unwrap();
    let p = open(&root, "forest", &mut Frame::new()).art();
    let c = *p.clip("truppen/bauer", "lauf").expect("Bewegung");
    assert_eq!((c.w, c.h, c.foot), (4.0, 6.0, (2.0, 4.0)));
    assert_eq!(c.density, 32.0, "ein Punkt je Rahmen-Einheit");
    let third = k3c_platform::Rect::new(0.0, 6.0, 4.0, 6.0);
    assert_eq!((c.src(2), c.src(3)), (third, c.src(0)), "zweite Zeile, läuft um");
    assert_eq!((c.once(9.0), c.at(0.25), c.stride), (2, 2, 1.5));
    let hand = |name, i| p.point("truppen/bauer", "lauf", name, i);
    assert_eq!((hand("hand", 4), hand("fuss", 0)), (Some([2.0, -2.0]), None));
    assert_eq!(
        [p.hit("truppen/bauer", "lauf"), p.hit("truppen/bauer", "ruhe")],
        [Some(0.25), None]
    );
    assert_eq!(p.stills("truppen/").len(), 0, "Lauf ist kein ruhendes Bild");
}

/// Was nur eine Welt zeigt (das Tier am Gatter), wird mit dem Verlassen der Welt freigegeben.
#[test]
fn gattertier_geht_mit_der_welt() {
    let c = &mut Frame::new();
    let mut p = open(&grafik("packs-reiter"), "forest", c);
    let without = sheets(c);
    let ride = Need {
        world: Some("nil".into()),
        ..need("forest")
    };
    p.want(std::slice::from_ref(&ride), &[]);
    p.run(c, None);
    assert_eq!(sheets(c), without + 1);
    ticks(&mut p, c, 1, &["forest"], &[]);
    assert_eq!(sheets(c), without);
}

/// Stücke aus `data/painted-packs.json › worlds` sind nie gemeinsam: Sie kommen mit ihrer Welt und gehen mit ihr.
#[test]
fn welt_stuecke_laden_nur_in_ihrer_welt() {
    let (root, c) = (grafik("packs-weltstuecke"), &mut Frame::new());
    for id in [
        "gebaeude-paper/pagode",
        "objekte/riss-pagode-2",
        "objekte/steinkreis",
        "objekte/beutesack",
    ] {
        piece_from(&root, id, "things-worlds");
    }
    let mut p = open(&root, "forest", c);
    let without = sheets(c);
    let has = |p: &Packs, id: &str| p.art().clip(id, "ruhe").is_some();
    assert!(has(&p, "objekte/beutesack") && !has(&p, "gebaeude-paper/pagode"));
    let japan = Need {
        world: Some("sengoku".into()),
        ..need("forest")
    };
    p.want(std::slice::from_ref(&japan), &[]);
    p.run(c, None);
    assert!(has(&p, "gebaeude-paper/pagode") && has(&p, "objekte/riss-pagode-2"));
    assert!(!has(&p, "objekte/steinkreis"), "gehört Britannien");
    ticks(&mut p, c, 1, &["forest"], &[]);
    assert!(!has(&p, "gebaeude-paper/pagode"));
    assert_eq!(sheets(c), without, "frei");
}

#[test]
fn spielerfarben_teilen_normalen_und_glut() {
    let root = grafik("paket-farben");
    let dir = root.join("gemalt/figuren/koenig");
    for f in ["n.png", "g.png", "n2.png", "g2.png", "zwei.png"] {
        png(&dir.join(f), SIDE, SIDE);
    }
    let row = |datei: &str, n: &str, g: &str| {
        format!(
            r#"{{"datei":"{datei}","normalen":"{n}","glut":"{g}","rahmen":[0,0,64,64],"frameW":{SIDE},"frameH":{SIDE}}}"#
        )
    };
    let text = format!(
        r#"{{"animationen":{{"ruhe":{},"ruhe@spieler2":{}}}}}"#,
        row("ruhe.png", "n.png", "g.png"),
        row("zwei.png", "n2.png", "g2.png")
    );
    std::fs::write(dir.join("manifest.json"), text).unwrap();
    let files = Files::scan(&root).unwrap().unwrap();
    let planned: u64 = files
        .jobs("figuren/koenig")
        .unwrap()
        .iter()
        .map(|j| j.planned_bytes())
        .sum();
    assert_eq!(planned, 4 * SHEET, "Farbe zweimal, Normalen und Glut einmal");
    let mut c = Frame::new();
    let p = open(&root, "mine", &mut c);
    let one = {
        let other = grafik("paket-farben-ohne");
        let mut c = Frame::new();
        open(&other, "mine", &mut c);
        sheets(&c)
    };
    assert_eq!(sheets(&c), one + 3, "Figur: vier statt eines Blatts");
    let art = p.art();
    let (a, b) = (
        *art.clip("figuren/koenig", "ruhe").unwrap(),
        *art.clip("figuren/koenig", "ruhe@spieler2").unwrap(),
    );
    assert_ne!(a.tex, b.tex);
    assert!(a.glow.is_some() && a.glow == b.glow);
}

#[test]
fn kaputtes_gebiet_kostet_nur_das_gebiet() {
    let root = grafik("paket-gebiet-kaputt");
    piece(&root, "bossplatz/a");
    piece(&root, "bossplatz/b");
    std::fs::remove_file(root.join("gemalt/bossplatz/b/ruhe.png")).unwrap();
    let mut c = Frame::new();
    let mut p = open(&root, "forest", &mut c);
    let without = sheets(&c);
    let lair = Need {
        lair: Lair::Boss("x".into()),
        ..need("forest")
    };
    p.want(std::slice::from_ref(&lair), &[]);
    p.run(&mut c, None);
    assert_eq!(p.state("forest"), Pack::Ready, "die Ebene bleibt gemalt");
    assert!(
        p.art().clip("bossplatz/a", "ruhe").is_none(),
        "das halbe Gebiet ist frei"
    );
    assert_eq!(sheets(&c), without + 1, "nur der Häuptling kam dazu");
    for _ in 0..3 {
        p.want(std::slice::from_ref(&lair), &[]);
        assert!(!p.run(&mut c, None), "lädt nicht erneut");
    }
}
