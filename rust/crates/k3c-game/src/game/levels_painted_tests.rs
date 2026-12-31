//! AC-09: Obergrenzen des Texturspeichers aus den Manifesten unter `public/grafik/gemalt`, und wer zu welchem Paket gehört.
//! Speicher je Blatt = Punkte × 4 × Bilder (Farbe, Normalen, Glut) × 21/16, Bilder in halber Auflösung × 5/16. Ohne gerenderte Bilder übersprungen.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use super::*;
use crate::art::packs::shared;
use crate::art::painted_files::Files;
use crate::art::{HORSE, Monarch, QUEEN, trail_of};

/// Heutige Überschreitungen (MiB, aufgerundet auf Zehntel). Wer ein Blatt verkleinert, senkt hier den Wert oder streicht die
/// Zeile; neue Zeilen gibt es nicht.
const KNOWN: [(&str, f64); 0] = [];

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

/// Die Namen der Reiterblätter samt dem, was mit ihnen lädt; welches Bild darunter liegt, sagt die Welt (`Files::dress`).
pub(super) fn riders(riders: &[&str]) -> BTreeSet<String> {
    let trails = riders.iter().flat_map(|r| trail_of(r));
    let own = riders.iter().map(|r| (*r).to_string());
    own.chain(trails.map(String::from)).collect()
}

/// Alle Zauber und das Blatt des Begleiters: Sie laden mit ihren Spielern (`loading_riders.rs`).
pub(super) fn guests(files: &Files) -> BTreeSet<String> {
    let spells = files.ids().filter(|id| id.starts_with("zauber/")).map(String::from);
    let out: BTreeSet<String> = spells.chain([crate::companion::SHEET.to_string()]).collect();
    assert!(out.len() > 10);
    out
}

/// Die `most` schwersten Reiter, die in der Welt zugleich liegen können, in ihrem Kleid: König und Königin auf ihren schwersten
/// Tieren, vor einem Gatter lädt das dritte vor (`loading_riders.rs`).
pub(super) fn most_riders(files: &Files, planner: &Planner, world: &str, most: usize) -> BTreeSet<String> {
    let animals: Vec<&String> = planner
        .data
        .biomes
        .iter()
        .flat_map(|b| planner.mounts_at(world, b.depth))
        .collect();
    let worn = |sheet: &str| files.dress(&riders(&[sheet]), Some(world), &BTreeSet::new());
    let sorted = |who: Monarch| {
        let sheets = animals.iter().filter_map(|m| who.sheet(m));
        let sheets: BTreeSet<&str> = sheets.chain([who.horse()]).collect();
        let mut heavy: Vec<BTreeSet<String>> = sheets.into_iter().map(worn).collect();
        heavy.sort_by(|a, b| mib(files, b).total_cmp(&mib(files, a)));
        heavy
    };
    let (king, queen) = (sorted(Monarch::King), sorted(Monarch::Queen));
    assert!(
        king.iter().chain(&queen).all(|ids| ids.len() > 1),
        "{world}: Ein Reiter fehlt"
    );
    let turns = king.into_iter().zip(queen).flat_map(|(k, q)| [k, q]);
    turns.take(most).flatten().collect()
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
    let river = planner.river(&need(level, Lair::None));
    river.map(|r| r.settle(ids, files, false)).unwrap_or_default()
}

/// Was die Ebene ohne ihre Welt über das Gemeinsame hinaus lädt.
fn package(planner: &Planner, files: &Files, need: &Need, common: &BTreeSet<String>) -> Option<BTreeSet<String>> {
    let names = planner.pieces(need).ok()?;
    let mut ids: BTreeSet<String> = files.matching(&names).difference(common).cloned().collect();
    ids.extend(files.at_home(&need.level).map(String::from));
    ids.extend(files.dressed_in(&need.level)); // liegt nie doppelt, zählt aber zur Ebene: Mit ihr kommt und geht es
    settle(planner, files, &need.level, &mut ids);
    Some(files.dress(&ids, need.world.as_deref(), &BTreeSet::new()))
}

/// B-1413: Mit dem eigenen Fluss lädt das Ufer nicht mit, das er ersetzt.
#[test]
fn eigener_fluss_ersetzt_das_alte_ufer_im_paket() {
    let Some(files) = files() else { return };
    let planner = Planner::of_repo();
    assert!(
        planner.river(&need("forest", Lair::None)).is_none(),
        "der Wald hat keinen eigenen"
    );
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
    fn tighten(&mut self) {
        for (n, limit) in &KNOWN {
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
    let (town, _) = split_town(files, ids);
    let land = mib(files, ids) - mib(files, &foes) - mib(files, &bosses) - mib(files, &town);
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

/// Trennt die Siedlung vom Paket einer Ebene: was sonst gemeinsam wäre, aber mit der Ebene kommt, weil eine Welt es ersetzt.
///
/// Drei Zeilen, die niemand wieder vermischen soll (B-1417). Bis dahin steckte die Siedlung im Gemeinsamen (Grenze 420), die
/// Ebene (200) zählte sie nie mit. Seit sie mit der Ebene lädt, hat sie ihre eigene Zeile, und das Gemeinsame darf dafür nur
/// noch 360; was zusammen erlaubt ist (1050), blieb gleich. Bei der Ebene mitgezählt, bliebe der Landschaft kaum Platz;
/// nirgends gezählt, wüchse sie unbemerkt. Gemessen am 2026-12-30 in MiB: Siedlung 47 bis 49 oben und 28 bis 30 in den
/// Tiefen, Ebene 127 bis 165, Gemeinsames 179, zwei Spieler mit Bau 846 bis 870.
fn split_town(files: &Files, ids: &BTreeSet<String>) -> (BTreeSet<String>, BTreeSet<String>) {
    let town = files.dressed();
    let base = |id: &String| files.stands_for(id).unwrap_or_else(|| id.clone());
    ids.iter().cloned().partition(|id| town.contains(&base(id)))
}

/// Wiegt Siedlung und Ebene getrennt.
fn weigh_level(s: &mut Scale, files: &Files, name: &str, ids: &BTreeSet<String>) {
    let (town, rest) = split_town(files, ids);
    let (town, rest) = (mib(files, &town), mib(files, &rest));
    eprintln!("{name}: Siedlung {town:.1} MiB, Ebene {rest:.1} MiB");
    s.weigh(&format!("Siedlung {name}"), town, 60.0);
    s.weigh(&format!("Ebene {name}"), rest, 200.0);
}

#[test]
fn pakete_halten_ihre_obergrenzen() {
    let Some(files) = files() else { return };
    let planner = Planner::of_repo();
    let mut s = Scale::default();
    // Zum Gemeinsamen zählen die üblichen Pferde beider Monarchen: Sie liegen, solange niemand ein anderes Tier reitet
    let common: BTreeSet<String> = &shared(&files) | &riders(&[HORSE, QUEEN]);
    let base = mib(&files, &common);
    eprintln!("Gemeinsames: {base:.1} MiB");
    s.weigh("Gemeinsames", base, 360.0); // B-1373; ohne Siedlung, siehe `split_town`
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
        eprintln!("Landschaft {}: {land:.1} MiB", b.id);
        weigh_level(&mut s, &files, &b.id, &ids);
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
    s.tighten();
    assert!(s.wrong.is_empty(), "{:#?}", s.wrong);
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
        ids.extend(files.of_level(world, &b.id));
        files.drop_replaced(&mut ids, skins);
        ids = files.dress(&ids, Some(world), &BTreeSet::new());
        ids.retain(|id| !id.starts_with("bossplatz/")); // eigene Zeile „Bauplatz“
        levels.insert(b.id.clone(), ids);
    }
    levels
}

/// Dieselben Grenzen für die eigenen Welten: ihre Stücke, beide Reiter samt Gattertier und ihre Gegner statt der Grundgegner.
#[test]
fn eigene_welten_halten_die_obergrenzen() {
    let Some(files) = files() else { return };
    let planner = Planner::of_repo();
    let mut s = Scale::default();
    for (world, skins) in worlds() {
        let shared = shared(&files);
        let base = mib(&files, &(&shared | &most_riders(&files, &planner, &world, 2)));
        let most_riders = most_riders(&files, &planner, &world, 3);
        // Im schlimmsten Fall sind alle Zauber gelernt und ein Begleiter dabei
        let common: BTreeSet<String> = &(&shared | &most_riders) | &guests(&files);
        s.weigh(&format!("Gemeinsames {world}"), base, 600.0);
        let levels = world_levels(&files, &planner, (world.as_str(), &skins));
        for (level, ids) in &levels {
            weigh_level(&mut s, &files, &format!("{world} {level}"), ids);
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
            "{world}: Gemeinsames mit zwei Reitern {base:.1}, drei Reiter {riders:.1}, mit den zwei größten Ebenen {most:.1} MiB"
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
    assert!(s.wrong.is_empty(), "{:#?}", s.wrong);
}
