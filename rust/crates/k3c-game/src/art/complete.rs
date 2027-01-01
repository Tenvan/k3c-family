//! Prüft beim Start, ob die gemalte Grafik vollständig ist: jedes Stück der Liste `data/painted-packs.json › pieces`, die
//! Bewegungen der Effekte und die Tabellen, nach denen das Spiel malt. Fehlt etwas, startet kein Spiel mit halbem Bild,
//! sondern die Meldung nennt das erste fehlende Stück; die ersten zwanzig stehen im Log.

use std::collections::BTreeMap;
use std::path::Path;

use k3c_data::painted::{PAINTED_LEVELS, WORLD_SURFACES};
use k3c_platform::log;

use super::WorldViews;
use super::effect_sheets::{NEEDED, SHEETS};
use super::painted_files::{DIR, Files};

/// So viele Lücken nennt das Log.
const LOGGED: usize = 20;
/// Was hilft, wenn gemalte Grafik fehlt oder kaputt ist.
const REMEDY: &str = "`task gen:gemalt` ausführen oder das Paket neu entpacken.";

/// Ein Stück oder eine Tabelle, die fehlt oder kaputt ist.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct Gap {
    pub what: String,
    pub why: String,
}

impl Gap {
    fn new(what: impl Into<String>, why: impl Into<String>) -> Gap {
        Gap {
            what: what.into(),
            why: why.into(),
        }
    }
}

/// Liest die Manifeste der gemalten Grafik und prüft sie; der Fehler ist die einzeilige Meldung für den Spieler.
pub(crate) fn files(grafik: &Path) -> Result<Files, String> {
    let folder = || grafik.join(DIR).display().to_string();
    let gaps = match Files::scan(grafik) {
        Ok(Some(files)) => {
            let gaps = check(&files);
            if gaps.is_empty() {
                return Ok(files);
            }
            gaps
        }
        Ok(None) => vec![Gap::new(folder(), "Ordner fehlt")],
        Err(e) => vec![Gap::new(folder(), e)],
    };
    Err(report(&gaps))
}

/// Die Liste der verlangten Stücke als `gruppe/id`.
#[cfg(test)]
pub(crate) fn wanted() -> std::collections::BTreeSet<String> {
    let groups = super::pack_homes::Homes::load().pieces.into_iter();
    groups
        .flat_map(|(g, l)| l.into_iter().map(move |n| format!("{g}/{n}")))
        .collect()
}

/// Alle Lücken im Bestand `files` und in den Daten.
pub(crate) fn check(files: &Files) -> Vec<Gap> {
    let mut out = gaps(files, &files.homes.pieces);
    out.extend(still_effects(files));
    out.extend(data_gaps());
    out
}

/// Die Stücke der Liste `wanted` (Gruppe → Namen), die fehlen oder kaputt sind. Fehlt das eigene Bild einer Welt, steht dort
/// das gemeinsame: Das meldet nur das Log. Ohne Liste bestünde jede Prüfung, darum ist
/// schon das eine Lücke. Was außer der Liste auf der Platte liegt, stört nicht.
fn gaps(files: &Files, wanted: &BTreeMap<String, Vec<String>>) -> Vec<Gap> {
    if wanted.values().all(Vec::is_empty) {
        return vec![Gap::new("data/painted-packs.json", "ohne Stückliste")];
    }
    let ids = wanted
        .iter()
        .flat_map(|(g, l)| l.iter().map(move |n| format!("{g}/{n}")));
    let (bare, out) = ids
        .filter_map(|id| Some((files.flaw(&id)?, id)))
        .partition::<Vec<_>, _>(|(_, id)| files.stands_for(id).is_some_and(|base| files.flaw(&base).is_none()));
    if let Some((why, id)) = bare.first() {
        log::warn(
            "🤒 Eigene Bilder einer Welt fehlen, die gemeinsamen stehen dort",
            &[("anzahl", &bare.len()), ("erstes", id), ("grund", why)],
        );
    }
    out.into_iter()
        .map(|(why, id)| Gap::new(format!("{DIR}/{id}"), why))
        .collect()
}

/// Effekte und Wetter, deren Blatt da ist, aber ohne die Bewegung, die das Spiel zeigt.
fn still_effects(files: &Files) -> Vec<Gap> {
    let lacks = |id: &str, anim: &str| files.jobs(id).is_ok_and(|l| l.iter().all(|j| j.anim != anim));
    let all = NEEDED.iter().chain(&SHEETS);
    all.filter(|(id, anim)| lacks(id, anim))
        .map(|(id, anim)| Gap::new(format!("{DIR}/{id}"), format!("ohne Bewegung {anim}")))
        .collect()
}

/// Die Tabellen der gemalten Ebenen, Boss-Gebiete, Seekarte und Weltbilder, die sich nicht lesen lassen.
fn data_gaps() -> Vec<Gap> {
    let mut out = Vec::new();
    let mut add = |file: String, why: Option<String>| out.extend(why.map(|w| Gap::new(format!("data/{file}"), w)));
    for level in PAINTED_LEVELS.into_iter().chain(WORLD_SURFACES) {
        add(
            k3c_data::painted::file(level),
            k3c_data::painted_tables::table(level).err(),
        );
    }
    let scene = k3c_data::scenes::file;
    let grounds = k3c_data::scenes::boss_grounds().err();
    add(scene(k3c_data::scenes::BOSS_GROUNDS), grounds.map(ToString::to_string));
    let chart = k3c_data::scenes_sea::sea_chart().err();
    add(scene(k3c_data::scenes_sea::SEA_CHART), chart.map(ToString::to_string));
    add("paper.json".to_string(), WorldViews::read().err());
    out
}

/// Die Meldung, wenn schon beim Start ein Blatt nicht lädt, das jedes Spiel braucht.
pub(crate) fn broken(why: &str) -> String {
    format!("Grafik ist kaputt: {why}. {REMEDY}")
}

/// Die Meldung zu einer Ebene, die beim Betreten kaputt ist; `name` ist ihr Anzeigename.
pub(crate) fn level_broken(name: &str, why: &str) -> String {
    format!("Gemalte Ebene {name} ist kaputt: {why}. {REMEDY}")
}

/// Schreibt die ersten Lücken ins Log und fasst alle zu einer Zeile zusammen.
fn report(gaps: &[Gap]) -> String {
    let list = gaps.iter().take(LOGGED).map(|g| format!("{} ({})", g.what, g.why));
    log::error(
        "❌ Gemalte Grafik unvollständig",
        &[("anzahl", &gaps.len()), ("erste", &list.collect::<Vec<_>>().join(", "))],
    );
    let first = gaps
        .first()
        .map_or(String::new(), |g| format!("{} ({})", g.what, g.why));
    let what = match gaps.len() {
        0 | 1 => first,
        n => format!("{n} Stücke, erstes {first}"),
    };
    format!("Grafik fehlt: {what}. {REMEDY}")
}

#[cfg(test)]
#[path = "complete_tests.rs"]
mod complete_tests;
