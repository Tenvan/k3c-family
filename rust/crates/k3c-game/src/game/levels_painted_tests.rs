//! AC-09: Obergrenzen des Texturspeichers aus den Manifesten unter `public/grafik/gemalt`, und wer zu welchem Paket gehört.
//! Speicher je Blatt = Punkte × 4 × Bilder (Farbe, Normalen, Glut) × 21/16. Ohne gerenderte Bilder übersprungen.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use super::*;
use crate::art::packs::shared;
use crate::art::painted_files::Files;

/// Heutige Überschreitungen (MiB, aufgerundet auf Zehntel). Wer ein Blatt verkleinert, senkt hier den Wert oder streicht die
/// Zeile; neue Zeilen gibt es nicht.
const KNOWN: [(&str, f64); 9] = [
    ("Gegner forest", 87.5),
    ("Ebene forest", 247.0), // samt Bau des Endbosses (3,0) und `objekte/gatter` (0,3)
    ("Miniboss bosse/goblin-anfuehrer", 30.1),
    ("Endboss bosse/wald-haeuptling", 56.1),
    ("Blatt bosse/wald-haeuptling/angriff", 36.4),
    ("Blatt figuren/monarch/hieb", 26.0),
    ("Blatt figuren/monarch/hieb@spieler2", 26.0),
    ("Blatt figuren/monarch/zauber", 25.0),
    ("Blatt figuren/monarch/zauber@spieler2", 25.0),
];

fn files() -> Option<Files> {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik");
    let files = Files::scan(&dir).unwrap();
    if files.as_ref().is_none_or(|f| f.ids().next().is_none()) {
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return None;
    }
    files
}

fn need(level: &str, lair: Lair) -> Need {
    Need {
        level: level.to_string(),
        lair,
        skins: Rc::default(),
    }
}

#[allow(clippy::cast_precision_loss)]
fn mib(files: &Files, ids: &BTreeSet<String>) -> f64 {
    let jobs = ids.iter().flat_map(|id| files.jobs(id).unwrap());
    jobs.map(|j| j.planned_bytes()).sum::<u64>() as f64 / f64::from(1 << 20)
}

/// Prüft Werte gegen Grenzen und Ausnahmen und sammelt, was nicht passt.
#[derive(Default)]
struct Scale {
    wrong: Vec<String>,
    used: BTreeSet<&'static str>,
}

impl Scale {
    fn weigh(&mut self, what: &str, mib: f64, limit: f64) {
        let known = KNOWN.iter().find(|(n, _)| *n == what);
        self.used.extend(known.map(|(n, _)| *n));
        let limit = known.map_or(limit, |(_, v)| *v);
        if mib > limit {
            self.wrong.push(format!("{what}: {mib:.1} MiB, erlaubt {limit:.1}"));
        }
    }
}

#[test]
fn pakete_halten_ihre_obergrenzen() {
    let Some(files) = files() else { return };
    let planner = Planner::open().unwrap();
    let mut s = Scale::default();
    let common = shared(&files);
    let base = mib(&files, &common);
    s.weigh("Gemeinsames", base, 600.0);
    let mut levels = BTreeMap::new();
    for b in &planner.data.biomes {
        let Ok(names) = planner.pieces(&need(&b.id, Lair::Usual)) else {
            continue; // noch keine gemalte Tabelle
        };
        let mut ids: BTreeSet<String> = files.matching(&names).difference(&common).cloned().collect();
        ids.extend(files.at_home(&b.id).map(String::from));
        let part = |p: &str| {
            ids.iter()
                .filter(|id| id.starts_with(p))
                .cloned()
                .collect::<BTreeSet<_>>()
        };
        let (foes, bosses) = (part("gegner/"), part("bosse/"));
        let land = mib(&files, &ids) - mib(&files, &foes) - mib(&files, &bosses);
        s.weigh(&format!("Landschaft {}", b.id), land, 80.0);
        s.weigh(&format!("Gegner {}", b.id), mib(&files, &foes), 60.0);
        let plain = files.matching(&planner.pieces(&need(&b.id, Lair::None)).unwrap());
        for id in &bosses {
            let (what, limit) = if plain.contains(id) {
                ("Miniboss", 25.0)
            } else {
                ("Endboss", 35.0)
            };
            s.weigh(
                &format!("{what} {id}"),
                mib(&files, &BTreeSet::from([id.clone()])),
                limit,
            );
        }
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
    for j in files.ids().flat_map(|id| files.jobs(id).unwrap()) {
        #[allow(clippy::cast_precision_loss)]
        let size = j.planned_bytes() as f64 / f64::from(1 << 20);
        s.weigh(&format!("Blatt {}/{}", j.id, j.anim), size, 16.0);
    }
    eprintln!("Gemeinsames: {base:.1} MiB");
    assert!(s.wrong.is_empty(), "{:#?}", s.wrong);
    assert_eq!(s.used.len(), KNOWN.len(), "Ausnahme ohne Blatt, streichen");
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
    let levels = planner.data.biomes.iter().map(|b| need(&b.id, Lair::Usual));
    let known: BTreeSet<String> = levels.flat_map(|n| planner.creatures(&n).unwrap()).collect();
    let lost: Vec<&str> = files
        .ids()
        .filter(|id| id.starts_with("gegner/") || id.starts_with("bosse/"))
        .filter(|id| !known.contains(*id))
        .collect();
    assert!(lost.is_empty(), "Blätter ohne Gegner: {lost:?}");
}
