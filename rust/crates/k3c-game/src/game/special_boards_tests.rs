//! Tafeln der besonderen Bauten (B-1418) und des Ninja-Dojos: rechts steht, was man dort tun kann und wie es gerade steht.

use k3c_data::buildings::BuildingData;
use k3c_sim::building::special::{
    DRUM_TOWER, NILE_GAUGE, ROUND_TABLE, SPHINX, SUN_TEMPLE, SWORD_STONE, TEA_HOUSE, WIZARD_TOWER, is_special,
};
use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase, WeatherState};
use k3c_sim::state::{Enemy, World};
use k3c_sim::unit::ninja::DOJO;

use super::boards_tests::{LANGS, board, check, stages};

/// Eine Oberwelt, in der nur der Bau `kind` steht, mit einem König davor.
fn at(world: &str, kind: &str) -> World {
    let mut w = stages(world).swap_remove(0);
    let mut s = w.sites[0].clone();
    (s.kind, s.state, s.level) = (kind.into(), "built".into(), 1);
    (s.hp, s.max_hp) = (100.0, 100.0);
    (w.players[0].x, w.players[0].gold) = (s.x, 60);
    w.sites = vec![s];
    w.troops.clear();
    w.enemies.clear();
    w.cycle.phase = "day".into();
    w
}

/// Titel, Wirkung, Hinweis und Goldpreis; in beiden Sprachen passt alles auf die Tafel.
fn says(w: &World) -> (String, String, String, String) {
    let all = LANGS.map(|lang| {
        let b = board(lang, w, w.sites[0].id);
        check(&b, &format!("{} {lang} {:?}", w.sites[0].kind, b.next));
        b.next
    });
    let [de, en] = all;
    assert_ne!(de.effect, en.effect, "unübersetzt");
    assert_ne!(de.title, "Fertig");
    let gold = de.price.first().map_or(String::new(), |p| p.text.clone());
    (de.title, de.effect, de.note, gold)
}

fn shows(w: &World, title: &str, effect: &str, note: &str, gold: &str) {
    let (t, e, n, g) = says(w);
    assert_eq!(
        (t.as_str(), e.as_str(), n.as_str(), g.as_str()),
        (title, effect, note, gold)
    );
}

#[test]
fn sphinx_und_sonnentempel() {
    let mut w = at("nil", SPHINX);
    shows(&w, "Blick der Sphinx", "Schläft bis zur Nacht", "", "");
    w.cycle.phase = "night".into();
    shows(&w, "Blick der Sphinx", "Wach, wartet auf Gegner", "", "");
    w.special.sphinx_night = w.cycle.day;
    shows(&w, "Blick der Sphinx", "Hat heute schon geblickt", "", "");
    let mut w = at("nil", SUN_TEMPLE);
    for (sun, want) in [
        (0.0, "Leer, lädt am Tag"),
        (0.55, "Zu 55 % geladen"),
        (0.999, "Zu 99 % geladen"),
        (1.0, "Voll geladen"),
    ] {
        w.special.sun = sun;
        shows(&w, "Sonnenstrahl", want, "", "");
    }
}

#[test]
fn nilpegel_nennt_die_naechte_bis_zur_flut() {
    let mut w = at("nil", NILE_GAUGE);
    for (n, want) in [
        (None, "Keine Flut in Sicht"),
        (Some(0), "Heute Nacht"),
        (Some(1), "In 1 Nacht"),
        (Some(12), "In 12 Nächten"),
    ] {
        w.special.flood_in = n;
        shows(&w, "Nächste Flut", want, "", "");
    }
    w.cycle.phase = "night".into();
    for (n, want) in [(0, "In 1 Nacht"), (11, "In 12 Nächten")] {
        w.special.flood_in = Some(n);
        shows(&w, "Nächste Flut", want, "", "");
    }
    w.weather = Some(WeatherState {
        kind: WeatherKind::Flut,
        phase: WeatherPhase::Active,
    });
    shows(&w, "Hochwasser", "Die Flut ist da", "", "");
    (w.weather, w.cycle.phase) = (None, "day".into());
    w.special.rich_harvest = true;
    shows(&w, "Reiche Ernte", "Baumschule trägt 2-fach", "", "");
}

#[test]
fn trommelturm_ruf_pause_und_preis() {
    let mut w = at("sengoku", DRUM_TOWER);
    shows(&w, "Trommel schlagen", "Kein Gegner am Tor", "", "");
    w.enemies.push(Enemy {
        id: 1,
        kind: "goblin".into(),
        hp: 9.0,
        max_hp: 9.0,
        x: w.hub_x + 10.0,
        ..Enemy::default()
    });
    shows(&w, "Trommel schlagen", "Alle zum bedrohten Tor", "", "2");
    w.special.drum_wait = 19.2;
    shows(&w, "Trommel schlagen", "Pause noch 20 s", "", "");
    w.special.drum_left = 12.0;
    shows(&w, "Trommel schlagen", "Ruf wirkt noch 12 s", "", "");
}

#[test]
fn teehaus_mit_und_ohne_meister() {
    let mut w = at("sengoku", TEA_HOUSE);
    shows(&w, "Heute kein Gast", "Nächster am Morgen", "", "");
    w.special.guest_day = w.cycle.day + 3;
    shows(&w, "Heute kein Gast", "Nächster in 3 Tagen", "", "");
    w.special.heroes_elsewhere[0] = 3;
    shows(&w, "Heute kein Gast", "Alle 3 Meister sind da", "", "");
    w.special.guest = true;
    shows(&w, "Meister wartet", "Bleibt als Held", "", "8");
}

#[test]
fn schwert_im_stein_nur_bei_rotem_mond() {
    let mut w = at("britannien", SWORD_STONE);
    shows(&w, "Schwert ziehen", "Nur bei rotem Mond", "", "");
    w.cycle.phase = "night".into();
    shows(&w, "Schwert ziehen", "Nur bei rotem Mond", "", "");
    w.cycle.day = 13; // jede 13. Nacht ist Blutmond
    shows(&w, "Schwert ziehen", "Ein Versuch, kostenlos", "", "");
    w.players[0].sword_night = w.cycle.day;
    shows(&w, "Schwert ziehen", "Versuch vorbei", "", "");
    w.players[0].king_sword = true;
    shows(&w, "Schwert ziehen", "Es ist dein bis zum Morgen", "", "");
}

#[test]
fn tafelrunde_nennt_plaetze_und_preis() {
    let mut w = at("britannien", ROUND_TABLE);
    let title = "Held ernennen";
    shows(&w, title, "0 von 4 Plätzen besetzt", "Kein freier Krieger", "");
    let mut t = stages("britannien")[0].troops[0].clone();
    (t.id, t.kind, t.job) = (77, "warrior".into(), None);
    w.troops.push(t);
    w.special.heroes_elsewhere[1] = 2;
    shows(&w, title, "2 von 4 Plätzen besetzt", "", "6");
    w.special.heroes_elsewhere[1] = 4;
    shows(&w, title, "4 von 4 Plätzen besetzt", "", "");
}

#[test]
fn zauberturm_zeigt_die_seite() {
    let mut w = at("britannien", WIZARD_TOWER);
    shows(&w, "Stärkste Welle", "Zeigt sich am Abend", "", "");
    w.cycle.phase = "dusk".into();
    shows(&w, "Stärkste Welle", "Heute keine Welle", "", "");
    for (side, want) in [(-1.0, "Kommt heute von links"), (1.0, "Kommt heute von rechts")] {
        w.special.omen = Some(side);
        shows(&w, "Stärkste Welle", want, "", "");
    }
}

/// Das Dojo ist ein Laden: Es sagt, wie viele Katanas im Regal liegen.
#[test]
fn dojo_zaehlt_die_katanas() {
    let mut w = at("sengoku", DOJO);
    for n in 0..=3 {
        w.sites[0].swords = n;
        let (title, effect, note, gold) = says(&w);
        assert_eq!((title.as_str(), effect), ("Katana", format!("{n} von 3 im Regal")));
        assert_eq!((gold.is_empty(), note == "Regal ist voll"), (n == 3, n == 3), "{note}");
    }
}

/// Aus einem Krieger wird ein Ninja: Das Kämpfer-Limit gilt dort nicht, das Dojo warnt nicht davor.
#[test]
fn dojo_kennt_kein_limit() {
    let mut w = at("sengoku", DOJO);
    w.sites[0].swords = 1;
    let one = stages("sengoku")[0].troops[0].clone();
    for i in 0..120 {
        let mut t = one.clone();
        (t.id, t.kind) = (800_000 + i, "warrior".into());
        w.troops.push(t);
    }
    assert_eq!(says(&w).2, "");
}

/// Ein neuer besonderer Bau ohne eigenen Text fiele hier auf.
#[test]
fn kein_besonderer_bau_ist_nur_fertig() {
    let w = at("standard", SPHINX);
    let v = w.vals.clone().expect("Werte");
    let special = |(k, _): &(&String, &BuildingData)| is_special(k);
    let kinds: Vec<_> = v.buildings.iter().filter(special).collect();
    assert_eq!(kinds.len(), 8);
    for (kind, _) in kinds {
        says(&at("standard", kind));
    }
}
