//! AC-09: Obergrenzen des Texturspeichers aus den Manifesten unter `public/grafik/gemalt`, und wer zu welchem Paket gehört.
//! Speicher je Blatt = Punkte × 4 × Bilder (Farbe, Normalen, Glut) × 21/16, Bilder in halber Auflösung × 5/16. Ohne gerenderte Bilder übersprungen.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use super::*;
use crate::art::packs::shared;
use crate::art::painted_files::Files;
use crate::art::{HOME, Rider, rider_sheet};

/// Heutige Überschreitungen (MiB, aufgerundet auf Zehntel). Wer ein Blatt verkleinert, senkt hier den Wert oder streicht die
/// Zeile; neue Zeilen gibt es nicht.
const KNOWN: [(&str, f64); 5] = [
    ("Gegner forest", 62.8),
    ("Ebene forest", 234.5), // Sengoku samt eigener Stücke, Gegner und Gattertier; ohne Bauplatz, der seine eigene Zeile hat
    ("Miniboss bosse/goblin-anfuehrer", 30.1),
    ("Endboss bosse/wald-haeuptling", 56.1),
    ("Blatt bosse/wald-haeuptling/angriff", 36.4),
];

/// Diese Zeile gilt für die Welt mit dem größten Wald, die übrigen für die Standard-Welt.
const WORLDS_MOST: &str = "Ebene forest";

/// Die gemalten Blätter des Repos.
pub(super) fn files() -> Option<Files> {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik");
    let files = Files::scan(&dir).unwrap().filter(|f| f.ids().next().is_some());
    found(files, std::env::var_os("K3C_PAINTED_REQUIRE").is_some())
}

/// Ohne Blätter überspringen die Tests; die CI verlangt sie (`must`), sonst wäre sie grün, ohne etwas zu prüfen.
fn found(files: Option<Files>, must: bool) -> Option<Files> {
    if files.is_none() {
        assert!(!must, "gemalte Grafik fehlt (task gen:gemalt)");
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
    }
    files
}

#[test]
#[should_panic(expected = "gemalte Grafik fehlt")]
fn die_ci_verlangt_die_gemalten_blaetter() {
    assert!(found(None, false).is_none());
    found(None, true);
}

pub(super) fn need(level: &str, lair: Lair) -> Need {
    Need {
        level: level.to_string(),
        lair,
        skins: Rc::default(),
        world: None,
    }
}

/// Kennung und Skin-Tabelle der Welten unter `data/worlds`.
pub(super) fn worlds() -> Vec<(String, Rc<BTreeMap<String, String>>)> {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/worlds");
    let read = |p: std::path::PathBuf| {
        let raw = std::fs::read(&p).unwrap();
        let world: serde_json::Value = serde_json::from_slice(&raw).unwrap();
        let table = world.get("skins").cloned().unwrap_or_else(|| serde_json::json!({}));
        let id = p.file_stem().unwrap().to_string_lossy().into_owned();
        (id, Rc::new(serde_json::from_value(table).unwrap()))
    };
    std::fs::read_dir(dir)
        .unwrap()
        .map(|e| read(e.unwrap().path()))
        .collect()
}

/// Die Blätter der Reiter `riders`.
pub(super) fn riders(files: &Files, riders: &[Rider]) -> BTreeSet<String> {
    let names: Vec<String> = riders.iter().flat_map(|r| r.ids()).collect();
    let out = files.matching(&names);
    assert!(riders.iter().all(|r| r.ids().iter().all(|id| out.contains(id))));
    out
}

/// Was zu zweit im schlimmsten Fall an Reitern liegt: Beide stehen auf dem üblichen Pferd am Gatter, das Tier der Welt ist für
/// beide vorgeladen. Ohne Gatter bleibt es beim Pferd.
fn most_riders(files: &Files, planner: &Planner, world: &str) -> BTreeSet<String> {
    let own = planner.data.mounts.worlds.get(world).and_then(|m| rider_sheet(m));
    let own = own.map(|sheet| [false, true].map(|second| Rider { sheet, second }));
    riders(files, &[&HOME[..], own.as_ref().map_or(&[], |o| &o[..])].concat())
}

/// Ein gemalter Ersatz der Welt verdrängt seinen Grundgegner aus dem Paket.
#[test]
fn ersetzter_grundgegner_laedt_nicht() {
    let Some(files) = files() else { return };
    let skins = BTreeMap::from([
        ("gegner/wolf".to_string(), "gegner/skorpion".to_string()),
        ("gegner/zombie".to_string(), "gegner/gibt-es-nicht".to_string()),
    ]);
    let names = ["gegner/wolf", "gegner/skorpion", "gegner/zombie"].map(String::from);
    let mut ids = files.matching(&names);
    files.drop_replaced(&mut ids, &skins);
    assert_eq!(
        ids.into_iter().collect::<Vec<_>>(),
        ["gegner/skorpion", "gegner/zombie"]
    );
}

#[allow(clippy::cast_precision_loss)]
pub(super) fn mib(files: &Files, ids: &BTreeSet<String>) -> f64 {
    let jobs = ids.iter().flat_map(|id| files.jobs(id).unwrap());
    jobs.map(|j| j.planned_bytes()).sum::<u64>() as f64 / f64::from(1 << 20)
}

/// Wählt wie das Laden den eigenen Fluss der Ebene oder ihren bisherigen; liefert, was nur der eigene braucht.
fn settle(planner: &Planner, files: &Files, level: &str, ids: &mut BTreeSet<String>) -> BTreeSet<String> {
    let river = planner.river(level);
    river.map(|r| r.settle(ids, files, false)).unwrap_or_default()
}

/// Was die Ebene ohne ihre Welt über das Gemeinsame hinaus lädt.
fn package(planner: &Planner, files: &Files, need: &Need, common: &BTreeSet<String>) -> Option<BTreeSet<String>> {
    let names = planner.pieces(need).ok()?;
    let mut ids: BTreeSet<String> = files.matching(&names).difference(common).cloned().collect();
    ids.extend(files.at_home(&need.level).map(String::from));
    settle(planner, files, &need.level, &mut ids);
    Some(ids)
}

/// B-1413: Mit dem eigenen Fluss lädt das Ufer nicht mit, das er ersetzt.
#[test]
fn eigener_fluss_ersetzt_das_alte_ufer_im_paket() {
    let Some(files) = files() else { return };
    let planner = Planner::open().unwrap();
    assert!(planner.river("forest").is_none(), "der Wald hat keinen eigenen");
    for (level, old) in [
        ("cave", "hoehle/ufer"),
        ("mine", "mine/ufer"),
        ("ironhold", "eisen/kai"),
    ] {
        let mut ids = files.matching(&planner.pieces(&need(level, Lair::None)).unwrap());
        assert!(ids.contains(old), "{level}: bisheriger Fluss");
        let river = settle(&planner, &files, level, &mut ids);
        assert!(river.iter().any(|id| id.starts_with("fluss-")), "{level}: {river:?}");
        assert!(river.is_subset(&ids) && !ids.contains(old), "{level}: {old}");
    }
}

/// Zwei Spieler, schlimmster Fall: zwei Ebenen, beide mit dem Bauplatz ihres Endbosses (NW8.9).
pub(super) fn two_players(
    files: &Files,
    common: &BTreeSet<String>,
    levels: &BTreeMap<String, BTreeSet<String>>,
) -> f64 {
    let with = |(level, ids): (&String, &BTreeSet<String>)| -> BTreeSet<String> {
        let ground = files.matching(&crate::props::boss_ground::sheets(level).collect::<Vec<_>>());
        ids.iter().chain(&ground).cloned().collect()
    };
    let full: Vec<BTreeSet<String>> = levels.iter().map(with).collect();
    let pairs = full
        .iter()
        .enumerate()
        .flat_map(|(i, a)| full.iter().skip(i + 1).map(move |b| (a, b)));
    pairs
        .map(|(a, b)| mib(files, &common.iter().chain(a).chain(b).cloned().collect()))
        .fold(0.0, f64::max)
}

/// Prüft Werte gegen Grenzen und Ausnahmen und sammelt, was nicht passt.
#[derive(Default)]
struct Scale {
    wrong: Vec<String>,
    /// Ausnahmen mit ihrem größten Wert
    used: BTreeMap<&'static str, f64>,
}

impl Scale {
    fn weigh(&mut self, what: &str, mib: f64, limit: f64) {
        let known = KNOWN.iter().find(|(n, _)| *n == what);
        if let Some((n, _)) = known {
            let most = self.used.entry(n).or_default();
            *most = most.max(mib);
        }
        let limit = known.map_or(limit, |(_, v)| *v);
        if mib > limit {
            self.wrong.push(format!("{what}: {mib:.1} MiB, erlaubt {limit:.1}"));
        }
    }

    /// Bemängelt Ausnahmen, die weit über dem heutigen Wert stehen: Darunter wüchse ein Blatt unbemerkt nach.
    fn tighten(&mut self, names: impl Fn(&str) -> bool) {
        for (n, limit) in KNOWN.iter().filter(|(n, _)| names(n)) {
            self.wrong.push(match self.used.get(n) {
                Some(most) if limit - most < 1.0 => continue,
                Some(most) => format!("{n}: nur {most:.1} MiB, Ausnahme {limit:.1} senken"),
                None => format!("{n}: Ausnahme ohne Blatt, streichen"),
            });
        }
    }
}

/// Wiegt Landschaft, Gegner und Bosse der Ebene `level`; liefert die MiB der Landschaft.
fn weigh_creatures(s: &mut Scale, files: &Files, planner: &Planner, level: &str, ids: &BTreeSet<String>) -> f64 {
    let part = |p: &str| {
        ids.iter()
            .filter(|id| id.starts_with(p))
            .cloned()
            .collect::<BTreeSet<_>>()
    };
    let (foes, bosses) = (part("gegner/"), part("bosse/"));
    let land = mib(files, ids) - mib(files, &foes) - mib(files, &bosses);
    s.weigh(&format!("Landschaft {level}"), land, 80.0);
    s.weigh(&format!("Gegner {level}"), mib(files, &foes), 60.0);
    let plain = files.matching(&planner.pieces(&need(level, Lair::None)).unwrap());
    for id in &bosses {
        let (what, limit) = if plain.contains(id) {
            ("Miniboss", 25.0)
        } else {
            ("Endboss", 35.0)
        };
        s.weigh(
            &format!("{what} {id}"),
            mib(files, &BTreeSet::from([id.clone()])),
            limit,
        );
    }
    land
}

#[test]
fn pakete_halten_ihre_obergrenzen() {
    let Some(files) = files() else { return };
    let planner = Planner::open().unwrap();
    let mut s = Scale::default();
    // Zum Gemeinsamen zählt das übliche Pferd in beiden Farben: Es liegt, solange niemand ein anderes Tier reitet
    let common: BTreeSet<String> = &shared(&files) | &riders(&files, &HOME);
    let base = mib(&files, &common);
    s.weigh("Gemeinsames", base, 600.0);
    let mut levels = BTreeMap::new();
    for b in &planner.data.biomes {
        let Some(ids) = package(&planner, &files, &need(&b.id, Lair::Usual), &common) else {
            continue; // noch keine gemalte Tabelle
        };
        // Der Bauplatz lädt nur in der Stufe mit Bau und hat seine eigene Zeile; die anderen Zeilen messen ohne ihn
        let (ground, ids): (BTreeSet<String>, BTreeSet<String>) =
            ids.into_iter().partition(|id| id.starts_with("bossplatz/"));
        let ground = mib(&files, &ground);
        s.weigh(&format!("Bauplatz {}", b.id), ground, 30.0);
        eprintln!("Bauplatz {}: {ground:.1} MiB", b.id);
        let land = weigh_creatures(&mut s, &files, &planner, &b.id, &ids);
        let all = mib(&files, &ids);
        s.weigh(&format!("Ebene {}", b.id), all, 200.0);
        eprintln!("{}: {all:.1} MiB, davon Landschaft {land:.1}", b.id);
        levels.insert(b.id.clone(), ids);
    }
    for (a, x) in &levels {
        for (b, y) in levels.range(a.clone()..).skip(1) {
            let both = common.iter().chain(x).chain(y).cloned().collect();
            let all = mib(&files, &both);
            eprintln!("Gemeinsames mit {a} und {b}: {all:.1} MiB");
            s.weigh(&format!("Gemeinsames mit {a} und {b}"), all, 1050.0);
        }
    }
    let most = two_players(&files, &common, &levels);
    eprintln!("Zwei Spieler, größte Ebene und beide mit Bau: {most:.1} MiB");
    s.weigh("Zwei Spieler mit Bau", most, 1050.0);
    for j in files.ids().flat_map(|id| files.jobs(id).unwrap()) {
        #[allow(clippy::cast_precision_loss)]
        let size = j.planned_bytes() as f64 / f64::from(1 << 20);
        s.weigh(&format!("Blatt {}/{}", j.id, j.anim), size, 16.0);
    }
    eprintln!("Gemeinsames: {base:.1} MiB");
    s.tighten(|n| n != WORLDS_MOST);
    assert!(s.wrong.is_empty(), "{:#?}", s.wrong);
}

/// Eine neue Quellgruppe landet nicht still im gemeinsamen Paket: Sie steht in `data/painted-packs.json` bei ihren Ebenen oder
/// mit Absicht unter `shared`.
#[test]
fn gemeinsam_ist_nur_was_so_gewollt_ist() {
    let Some(files) = files() else { return };
    let stray: BTreeSet<String> = shared(&files)
        .iter()
        .map(|id| (id, files.source(id)))
        .filter(|(_, (source, wanted))| !source.is_empty() && !wanted.contains(*source)) // leer: wird gerade gemalt
        .map(|(id, (source, _))| format!("{id} aus {source:?}"))
        .collect();
    assert!(stray.is_empty(), "ohne Zuordnung: {stray:#?}");
}

/// Neue Gegner und Bosse fallen von selbst in das Paket ihrer Tiefe; keines bleibt liegen, keines ist doppelt.
#[test]
fn jeder_gegner_hat_sein_paket() {
    let planner = Planner::open().unwrap();
    let ids = |level: &str, lair| planner.pieces(&need(level, lair)).unwrap();
    let wald = ids("forest", Lair::None);
    for id in [
        "gegner/gier",
        "gegner/wolf",
        "gegner/alphawolf",
        "gegner/goblin",
        "bosse/goblin-anfuehrer",
    ] {
        assert!(wald.iter().any(|w| w == id), "{id}");
    }
    let own = "bosse/wald-haeuptling".to_string();
    let boss = Lair::Boss("forestChieftain".into());
    assert_eq!(
        [wald.contains(&own), ids("forest", boss).contains(&own)],
        [false, true],
        "nur mit Bau"
    );
    assert!(ids("forest", Lair::Usual).contains(&own));
    assert!(
        !wald.iter().any(|w| w.starts_with("truppen/")),
        "Truppen sind gemeinsam"
    );

    let foes = |depth: i64| planner.enemies(&need("", Lair::None), depth).len();
    assert!((0..5).all(|d| foes(d) >= 3), "jede Tiefe kennt ihre Gegner");
    let Some(files) = files() else { return };
    let worlds = worlds();
    let levels = planner.data.biomes.iter().flat_map(|b| {
        worlds.iter().map(|(_, skins)| Need {
            skins: Rc::clone(skins),
            ..need(&b.id, Lair::Usual)
        })
    });
    let known: BTreeSet<String> = levels.flat_map(|n| planner.creatures(&n).unwrap()).collect();
    let lost: Vec<&str> = files
        .ids()
        .filter(|id| id.starts_with("gegner/") || id.starts_with("bosse/"))
        .filter(|id| !known.contains(*id))
        .collect();
    assert!(lost.is_empty(), "Blätter ohne Gegner: {lost:?}");
}

/// Die Pakete aller Ebenen der Welt `world`, ohne das Gemeinsame.
pub(super) fn world_levels(
    files: &Files,
    planner: &Planner,
    (world, skins): (&str, &Rc<BTreeMap<String, String>>),
) -> BTreeMap<String, BTreeSet<String>> {
    let common = shared(files);
    let mut levels = BTreeMap::new();
    for b in &planner.data.biomes {
        let n = Need {
            skins: Rc::clone(skins),
            world: Some(world.into()),
            ..need(&b.id, Lair::Usual)
        };
        let Some(mut ids) = package(planner, files, &n, &common) else {
            continue;
        };
        ids.extend(files.of_world(world));
        files.drop_replaced(&mut ids, skins);
        ids.retain(|id| !id.starts_with("bossplatz/")); // eigene Zeile „Bauplatz“
        levels.insert(b.id.clone(), ids);
    }
    levels
}

/// Dieselben Grenzen für die eigenen Welten: ihre Stücke, beide Reiter samt Gattertier und ihre Gegner statt der Grundgegner.
#[test]
fn eigene_welten_halten_die_obergrenzen() {
    let Some(files) = files() else { return };
    let planner = Planner::open().unwrap();
    let mut s = Scale::default();
    for (world, skins) in worlds() {
        let most_riders = most_riders(&files, &planner, &world);
        let common: BTreeSet<String> = &shared(&files) | &most_riders;
        let base = mib(&files, &common);
        s.weigh(&format!("Gemeinsames {world}"), base, 600.0);
        let levels = world_levels(&files, &planner, (world.as_str(), &skins));
        for (level, ids) in &levels {
            let all = mib(&files, ids);
            eprintln!("{world} {level}: {all:.1} MiB");
            s.weigh(&format!("Ebene {level}"), all, 200.0);
        }
        eprintln!("{world}: eigene Stücke {:.1} MiB", mib(&files, &files.of_world(&world)));
        let mut most = 0.0_f64;
        for (a, x) in &levels {
            for (_, y) in levels.range(a.clone()..).skip(1) {
                most = most.max(mib(&files, &common.iter().chain(x).chain(y).cloned().collect()));
            }
        }
        let riders = mib(&files, &most_riders);
        eprintln!(
            "{world}: Gemeinsames {base:.1}, davon Reiter {riders:.1}, mit den zwei größten Ebenen {most:.1} MiB"
        );
        let lair = two_players(&files, &common, &levels);
        eprintln!("{world}: zwei Spieler, größte Ebene und beide mit Bau {lair:.1} MiB");
        let most = most.max(lair);
        if most > 1050.0 {
            s.wrong.push(format!(
                "{world}: Gemeinsames mit zwei Ebenen {most:.1} MiB, erlaubt 1050.0"
            ));
        }
    }
    s.tighten(|n| n == WORLDS_MOST);
    assert!(s.wrong.is_empty(), "{:#?}", s.wrong);
}
