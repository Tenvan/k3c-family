//! B-1383/AC-02: In der gemalten Welt fragt das Zeichnen kein Papierblatt und kein Rig an, malt keine Farbform an seiner Stelle
//! und lässt nichts leer. Der Test stellt jede Stufe jeder Welt mit allem, was darin vorkommen kann, und zeichnet sie wie das
//! Spiel zu zweit; Spielende, Startfilm und Kulisse stehen in `old_art_late.rs`. Geladen ist genau das Paket der Stufe,
//! `art::asked` merkt jeden Fund. Ohne gemalte Bilder übersprungen, mit `K3C_PAINTED_REQUIRE` (CI) ein Fehler.

use std::collections::BTreeMap;

use k3c_data::look::with_profile;
use k3c_sim::island::{CreateOptions, Island, add_island_player, create_island_in};

use super::*;
use crate::art::asked;
use crate::game::film::set::cycle_of;
use crate::local::route::{load_world_def, route_of_def};
use crate::view::frame::RouteIsland;
use crate::view::input::Action;

#[path = "old_art_folk.rs"]
mod folk;
#[path = "old_art_late.rs"]
mod late;
#[path = "old_art_show.rs"]
mod show;
#[path = "old_art_stage.rs"]
mod stage;

use show::Show;
use stage::Take;

/// Was ohne gemaltes Bild erscheinen darf (Asset oder Form) und warum. Wer ein Stück malt, streicht hier seine Zeile.
const ALLOWED: [(&str, &str); 4] = [
    (
        "Form Rect #ffd166 aus props/paint.rs",
        "gewollt: Goldstrich ab 13 Münzen",
    ),
    ("Form Rect #000000 aus props/paint.rs", "gewollt: Grund des Goldstrichs"),
    (
        "Form Vorlage aus hud/drawskills.rs",
        "gewollt: gesperrte Medaillons sind abgedunkelt",
    ),
    (
        "Form Taifun-Himmel aus world/water_weather.rs",
        "nicht gemalt: Wolkenbank des Taifuns",
    ),
];

const DAWN: f64 = 0.5;
const DAY: f64 = 1.5;
const DUSK: f64 = 2.5;
const NIGHT: f64 = 3.5;

/// Zu welchen Stunden der `i`-te Zustand gezeichnet wird: Tag und Nacht, die Burgen auch morgens und abends. Die vielen Zauber
/// wechseln sich ab, damit der Test unter einer Minute bleibt.
fn hours(i: usize, take: &Take) -> &'static [f64] {
    match take.name.split(' ').next() {
        Some("Burg") => &[DAWN, DAY, DUSK, NIGHT],
        Some("Zauber") if i.is_multiple_of(2) => &[DAY],
        Some("Zauber") => &[NIGHT],
        _ => &[DAY, NIGHT],
    }
}

fn worlds() -> Vec<String> {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/worlds");
    let mut ids: Vec<String> = std::fs::read_dir(dir)
        .unwrap()
        .map(|e| e.unwrap().path().file_stem().unwrap().to_string_lossy().into_owned())
        .collect();
    ids.sort();
    ids
}

/// Die erste oder die letzte Insel der Welt mit allen Ebenen und die Seekarte.
fn island(id: &str, data: &Data, last: bool) -> (Island, Vec<RouteIsland>) {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/worlds");
    let mut def = load_world_def(Some(&dir), id).unwrap();
    let route = route_of_def(&def, id);
    if last {
        def.islands.rotate_right(1); // gebaut wird immer die vorderste
    }
    let depths: Vec<i64> = data.biomes.iter().map(|b| b.depth).collect();
    let isl = create_island_in(data, &def, "alte-grafik", &depths, 1.0, CreateOptions::default()).unwrap();
    (isl, route)
}

/// Beide Könige stehen in der Stufe `at`.
fn crewed(isl: &Island, at: usize) -> Island {
    let mut isl = isl.clone();
    add_island_player(&mut isl, at);
    add_island_player(&mut isl, at);
    isl
}

/// Alle Zustände der Stufe `at` mit beiden Königen darin.
fn takes(show: &Show, isl: &Island, at: usize) -> Vec<Take> {
    let data = &show.planner.data;
    let isl = crewed(isl, at);
    let w = &isl.stages[at];
    let need = Need {
        level: w.biome.id.clone(),
        lair: w.lair_boss.as_ref().map_or(Lair::None, |b| Lair::Boss(b.id.clone())),
        ..Need::default()
    };
    let known = |k: &&String| data.enemies.contains_key(*k);
    let mut kinds: Vec<String> = show
        .planner
        .enemies(&need, w.biome.depth)
        .into_iter()
        .filter(known)
        .cloned()
        .collect();
    kinds.sort();
    kinds.dedup();
    let grown = stage::grown(&isl, at);
    let mut out = stage::buildings(&isl, at, data);
    out.extend(folk::figures(&isl, at, data, &kinds));
    out.extend(stage::goods(&grown, data));
    out.extend(stage::seasons(&grown, data));
    out.extend(stage::happenings(&grown, data));
    out
}

/// Zeichnet jeden Zustand der Stufe zu seinen Tageszeiten.
fn play_stage(show: &mut Show, id: &str, (isl, at): (&Island, usize), route: &[RouteIsland]) {
    show.wear(id, &isl.stages[at]);
    let level = isl.stages[at].biome.id.clone();
    for (i, mut take) in takes(show, isl, at).into_iter().enumerate() {
        // Ereignisse wirken nach: gleich, beim Einschlag und im Ausklang
        let spans: &[f64] = if take.events.is_empty() {
            &[0.0]
        } else {
            &[0.0, 0.3, 1.0]
        };
        for hour in hours(i, &take) {
            asked::at(&format!("{id} {level}, {}, Stunde {hour}", take.name));
            take.world.cycle = cycle_of(*hour).unwrap();
            let f = show.frame(&take, route);
            show.play(f, spans);
            asked::only("Anzeige");
        }
    }
}

/// Das Asset einer Anfrage; eine Form steht ganz da.
fn asset(what: &str) -> &str {
    what.split(" › ").next().unwrap_or(what)
}

/// Meldet die Funde ohne Ausnahme.
fn verdict(asked: &BTreeMap<String, String>) {
    let free = |what: &str| ALLOWED.iter().any(|(id, _)| *id == asset(what));
    let old: Vec<String> = asked
        .iter()
        .filter(|(what, _)| !free(what))
        .map(|(what, place)| format!("{what} ({place})"))
        .collect();
    assert!(old.is_empty(), "alte Grafik oder leere Stelle: {old:#?}");
}

/// Meldet die Ausnahmen, die niemand mehr braucht.
fn no_spare(asked: &BTreeMap<String, String>) {
    let unused = |id: &&str| asked.keys().all(|what| asset(what) != *id);
    let spare: Vec<&str> = ALLOWED.iter().map(|(id, _)| *id).filter(unused).collect();
    assert!(spare.is_empty(), "Ausnahme ohne Fund, streichen: {spare:?}");
}

/// Was über der Stufe liegt: Ladebild, Skill-Seite, Seekarte am Schiff, Überfahrt und Menüs. Jede Seite geht wieder zu, sonst
/// verdeckt sie die nächste Stufe. Meldet, ob hier ein Schiff liegt.
fn play_covers(show: &mut Show, id: &str, (isl, at): (&Island, usize), route: &[RouteIsland]) -> bool {
    let level = isl.stages[at].biome.id.clone();
    show.wear(id, &isl.stages[at]);
    asked::at(&format!("{id} {level}, Ladebild"));
    show.loading(&level, id);
    let isl = crewed(isl, at);
    let mut take = Take::new("Menüs", stage::grown(&isl, at));
    take.world.cycle = cycle_of(NIGHT).unwrap();
    take.world.skill_points = 3;
    let mut f = show.frame(&take, route);
    show.cover(&f, (Action::SkillMenu, Action::SkillMenu), "Skill-Seite");
    f.paused = true;
    show.menus(&f, &format!("{id} {level}"));
    let harbor = stage::moor(&mut take.world, route);
    if harbor {
        let f = show.frame(&take, route);
        show.cover(&f, (Action::Confirm, Action::Back), "Seekarte");
        asked::at(&format!("{id} Überfahrt"));
        show.voyage(&f);
    }
    harbor
}

#[test]
fn gemalte_welt_fragt_kein_altes_bild_an() {
    with_profile("k2c", || {
        let Some(mut show) = Show::open() else { return };
        let data = show.planner.data.clone();
        asked::take();
        for id in worlds() {
            let (isl, route) = island(&id, &data, false);
            let mut harbors = 0;
            for at in 0..isl.stages.len() {
                play_stage(&mut show, &id, (&isl, at), &route);
                harbors += usize::from(play_covers(&mut show, &id, (&isl, at), &route));
            }
            assert!(harbors > 0, "{id}: keine Seekarte gezeigt");
            late::endings(&mut show, &id, &data);
        }
        let found = asked::take();
        verdict(&found);
        no_spare(&found);
        // Gegenprobe: Ohne das Paket der Ebene bleiben Stellen leer, und das fällt auf
        let (isl, route) = island("standard", &data, false);
        show.strip();
        asked::at("Gegenprobe");
        let take = Take::new("Gegenprobe", stage::grown(&crewed(&isl, 0), 0));
        let f = show.frame(&take, &route);
        show.play(f, &[0.0]);
        let bare = asked::take();
        assert!(
            bare.contains_key("forest › Ebene fehlt"),
            "der Merker hört die fehlende Ebene nicht: {bare:#?}"
        );
    });
}

/// Solange es die Papierwege gibt, hört der Merker jede Anfrage an sie, auch die vergebliche.
#[test]
fn der_merker_hoert_papierblatt_und_rig() {
    let mut lib = show::library();
    asked::take();
    let heard = |what: &str| {
        let found = asked::take();
        assert_eq!(found.keys().map(String::as_str).collect::<Vec<_>>(), [what]);
        assert!(
            std::panic::catch_unwind(|| verdict(&found)).is_err(),
            "{what} geht durch"
        );
    };
    assert!(lib.sheet("icons/muenze", "idle").is_none());
    heard("icons/muenze › idle");
    assert!(!lib.lacks("objekte/truhe", "auf"));
    heard("objekte/truhe › auf");
    let mut canvas = k3c_platform::NullCanvas::default();
    assert!(lib.new_actor(&mut canvas, "figuren/monarch", "", "").is_err());
    heard("Rig figuren/monarch");
}

/// Der Merker hält ein fehlendes Blatt und eine Form fest, und das Urteil lässt beide nicht durchgehen.
#[test]
fn der_merker_meldet_ein_fehlendes_blatt() {
    asked::take();
    asked::at("Probe");
    asked::lack("anzeige/balken", "rahmen");
    asked::form("Probe");
    let found = asked::take();
    let what: Vec<&str> = found.keys().map(String::as_str).collect();
    assert_eq!(
        what,
        ["Form Probe aus game/old_art_tests.rs", "anzeige/balken › rahmen fehlt"]
    );
    assert!(found.values().all(|place| place == "Probe"), "{found:?}");
    for one in found {
        let alone = BTreeMap::from([one]);
        assert!(std::panic::catch_unwind(|| verdict(&alone)).is_err(), "{alone:?}");
    }
    verdict(&BTreeMap::new());
}
