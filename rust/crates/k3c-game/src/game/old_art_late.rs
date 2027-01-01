//! Späte und seltene Wege für `old_art_tests.rs`: die letzte Insel einer Welt bis zum Ende des Spiels, Startfilm und Kulisse.

use k3c_data::Data;
use k3c_data::look::with_profile;
use k3c_sim::state::common::event;
use serde_json::json;

use super::show::Show;
use super::stage::{self, Take};
use super::{crewed, island, verdict};
use crate::art::asked;
use crate::game::film::tale::tale_tests::world_def;
use crate::game::film::{Film, Phase, RISE};
use crate::game::loading::beside::film_need;
use crate::view::frame::Outcome;
use crate::view::settings::LANGUAGE_ENGLISH;

/// Meldungen, die ein Spiel selten oder nur einmal bringt.
const NEWS: [&str; 20] = [
    "dusk",
    "night",
    "dawn",
    "skillPoint",
    "armed",
    "shield",
    "stageSafe",
    "attackOrdered",
    "bannerTaken",
    "crownStolen",
    "crownTaken",
    "crownRestored",
    "crownPickedUp",
    "eventStarted",
    "arrived",
    "islandSwitch",
    "bossSpawned",
    "castleFallen",
    "victory",
    "gameOver",
];

/// Die letzte Insel der Welt in jeder Ebene bis zu Sieg und Niederlage: je Ebene ein anderer Schwierigkeitsgrad, auf Englisch,
/// und beim zweiten Spieler ist das Gerät getrennt.
pub fn endings(show: &mut Show, id: &str, data: &Data) {
    let (isl, route) = island(id, data, true);
    let last = route.last().unwrap().id.clone();
    let boss = &data.bosses.end_bosses[0].id;
    let news = NEWS.map(|typ| {
        event(json!({
            "type": typ, "event": "raid", "target": last, "boss": boss, "x": 100.0, "player": 0, "kind": "wall",
        }))
    });
    for (at, grade) in (0..isl.stages.len()).zip(data.difficulty.grades.keys().cycle()) {
        show.wear(id, &isl.stages[at]);
        let mut take = Take::new("Ende", stage::grown(&crewed(&isl, at), at));
        take.events = news.to_vec();
        for outcome in [Outcome::None, Outcome::Won, Outcome::Lost] {
            let mut f = show.frame(&take, &route);
            f.outcome = outcome;
            f.settings.language = LANGUAGE_ENGLISH.into();
            f.seats[1].lost = true;
            f.campaign.island.clone_from(&last);
            f.campaign.completed = route.iter().map(|r| r.id.clone()).filter(|r| *r != last).collect();
            f.campaign.grade.clone_from(grade);
            f.campaign.fresh = outcome == Outcome::None;
            asked::at(&format!("{id} {last} {}, {grade}, {outcome:?}", take.world.biome.id));
            show.play(f, &[0.0, 0.5, 3.0]);
            asked::only("Anzeige");
        }
    }
}

/// Vom Vorspann bis zum Hauptmenü auf der Kulisse. Gezeichnet wird jeder sechste Takt, zugehört wie im Spiel in jedem.
#[test]
fn startfilm_und_kulisse_fragen_kein_altes_bild_an() {
    with_profile("k2c", || {
        let Some(mut show) = Show::open() else { return };
        show.pack(&film_need());
        asked::take();
        let mut film = Film::open(true).unwrap();
        let (mut tick, mut menu) = (0, 0);
        while menu <= RISE {
            film.step();
            tick += 1;
            menu += i64::from(film.phase() == Phase::Backdrop);
            asked::at(&format!("Startfilm Takt {tick}"));
            let f = show.film(&film, tick % 6 == 0);
            if menu == RISE {
                show.menus(&f, "Kulisse");
            }
        }
        verdict(&asked::take());
    });
}

/// B-1572: Das Intro jeder Welt in ihrer eigenen Landschaft und Siedlung.
#[test]
fn intros_der_welten_fragen_kein_altes_bild_an() {
    with_profile("k2c", || {
        let Some(mut show) = Show::open() else { return };
        for id in ["standard", "nil", "sengoku", "britannien"] {
            let mut film = Film::tale(&world_def(id)).expect("Intro").unwrap();
            show.wear(id, film.world());
            asked::take();
            let mut tick = 0;
            while film.phase() == Phase::Rolling {
                film.step();
                tick += 1;
                asked::at(&format!("Intro {id} Takt {tick}"));
                show.film(&film, tick % 6 == 0);
            }
            verdict(&asked::take());
        }
    });
}
