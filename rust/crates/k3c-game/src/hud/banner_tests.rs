//! Port von `native/k3c-game/hud/banner_test.go`.

use serde_json::{Value, json};

use super::banner::*;
use crate::view::frame::Event;

#[test]
fn fit_banner_kuerzt_und_macht_einzeilig() {
    assert_eq!(fit_banner("Nacht", BANNER_MAX_CHARS), "Nacht", "kurz bleibt");
    let long = fit_banner(
        "Die Nacht bricht an und die Gegner kommen aus allen Portalen gleichzeitig über die Mauer und durch das offene Tor",
        BANNER_MAX_CHARS,
    );
    assert!(
        long.chars().count() <= BANNER_MAX_CHARS && long.ends_with('…'),
        "lang wird mit … gekürzt: {long:?}"
    );
    assert_eq!(
        fit_banner("Welle 2\nbeginnt", BANNER_MAX_CHARS),
        "Welle 2 beginnt",
        "einzeilig"
    );
}

fn ev(v: Value) -> Event {
    Event {
        data: v.as_object().expect("Objekt").clone(),
        ..Default::default()
    }
}

/// Jedes Ereignis, das eine Meldung wert ist, hat seinen Text; alles andere bleibt still.
#[test]
fn ereignis_texte() {
    let cases = [
        ("de", json!({"type": "destroyed", "kind": "wall"}), "Mauer zerstört!"),
        ("en", json!({"type": "destroyed", "kind": "tower"}), "Tower destroyed!"),
        (
            "de",
            json!({"type": "crownFallen", "player": 0}),
            "P1 hat die Krone verloren",
        ),
        (
            "de",
            json!({"type": "stageSafe", "depth": 0}),
            "Stufe gesichert!\nAlle Portale sind zerstört",
        ),
        (
            "en",
            json!({"type": "crownStolen", "player": 1}),
            "Crown stolen! P2's crown is in the portal\nGame lost",
        ),
        (
            "de",
            json!({"type": "crownTaken", "player": 0}),
            "Ein Gegner trägt die Krone von P1 fort!",
        ),
        ("de", json!({"type": "skillPoint"}), "Skill-Punkt gefunden!"),
        ("de", json!({"type": "recruited"}), ""),
        ("de", json!({"type": "zukunft"}), ""),
    ];
    for (lang, d, want) in cases {
        let e = ev(d);
        assert_eq!(event_text(lang, &e), want, "{}", e.type_());
        assert_eq!(worth_a_note(&e), !want.is_empty(), "{}", e.type_());
    }
}

/// B-1435: Der Satz nennt die Ebene und nur, was dieser König verliert.
#[test]
fn burgfall_nennt_ebene_und_verlust() {
    let text = |lang: &str, biome: &str, lost: Value, monarch: i64| {
        let mut e = ev(json!({"type": "castleFallen", "depth": 1, "biome": biome, "name": "Tal"}));
        e.data.extend(lost.as_object().expect("Objekt").clone());
        fall_text(lang, &e.data, monarch)
    };
    let half = || json!({"gold": [0], "stock": true, "hub": false});
    let cases = [
        (
            "de",
            "forest",
            half(),
            0,
            "Die Burg im Wald ist gefallen: halbes Gold, halber Vorrat",
        ),
        (
            "de",
            "cave",
            half(),
            1,
            "Die Burg in der Höhle ist gefallen: halber Vorrat",
        ),
        (
            "en",
            "mine",
            half(),
            0,
            "The mine castle has fallen: half the gold, half the supplies",
        ),
        (
            "de",
            "ironhold",
            json!({"gold": [1], "stock": false, "hub": true}),
            1,
            "Die Burg im Eisenstollen ist gefallen: Gebäude, Truppen, halbes Gold",
        ),
        (
            "de",
            "mine",
            json!({"gold": [], "stock": false, "hub": false}),
            0,
            "Die Burg in der Mine ist gefallen: nichts verloren",
        ),
        (
            "de",
            "unbekannt",
            half(),
            1,
            "Tal: Die Burg ist gefallen: halber Vorrat",
        ),
    ];
    for (lang, biome, lost, monarch, want) in cases {
        assert_eq!(text(lang, biome, lost, monarch), want);
    }
}
