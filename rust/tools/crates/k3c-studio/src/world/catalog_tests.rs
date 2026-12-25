use super::super::Editor;
use super::super::world_tests::{Fixture, checkout, failing, fixture};
use super::PICKS;

fn world(e: &Editor, id: &str) -> String {
    std::fs::read_to_string(e.file(id)).unwrap()
}

/// Fixture mit der angelegten Welt „hanse“.
fn with_hanse() -> Option<Fixture> {
    let f = fixture()?;
    f.editor.create("hanse", "Hanse", "standard").unwrap();
    Some(f)
}

// SI7.1 (B-1003): Wetter, Reittier und Einsiedler je Welt über world_set; sie stehen in `features` der Welt-Datei
// (NW6.8), „null“ entfernt das Feld.
#[test]
fn picks_setzen_und_entfernen() {
    let Some(f) = with_hanse() else { return };
    let e = &f.editor;
    e.set("hanse", r#"{"weather":"taifun","mount":"camel","hermit":"priestess"}"#)
        .unwrap();
    let got = e.picks("hanse").unwrap();
    assert_eq!(
        (got["weather"].as_str(), got["mount"].as_str(), got["hermit"].as_str()),
        ("taifun", "camel", "priestess")
    );
    e.set("hanse", r#"{"mount":null}"#).unwrap();
    let text = world(e, "hanse");
    assert!(
        text.contains(r#""weather": "taifun""#) && !text.contains(r#""mount""#),
        "{text}"
    );
}

#[test]
fn pick_unbekannte_id_lehnt_ab() {
    let Some(f) = with_hanse() else { return };
    let e = &f.editor;
    let before = world(e, "hanse");
    let error = e.set("hanse", r#"{"hermit":"gibtEsNicht"}"#).unwrap_err();
    assert!(error.contains("gibtEsNicht"), "{error}");
    assert_eq!(world(e, "hanse"), before);
}

// Ein nicht lesbares Objekt `features` gilt nie als leer: sonst gingen Fracht, Koop und Fest beim Schreiben verloren.
#[test]
fn kaputtes_features_wird_nicht_ersetzt() {
    let f = checkout(|_| failing("keine Engine"));
    let e = &f.editor;
    for block in [r#"["camel"]"#, r#"{ "mount": 3 }"#] {
        let broken = format!("{{ \"id\": \"hanse\", \"features\": {block} }}\n");
        std::fs::write(e.file("hanse"), &broken).unwrap();
        let error = e.set_pick("hanse", "mount", "camel").unwrap_err();
        assert!(error.starts_with("features: "), "{error}");
        assert_eq!(world(e, "hanse"), broken);
    }
}

#[test]
fn picks_view_liefert_optionen_und_lehnt_ab() {
    let Some(f) = with_hanse() else { return };
    let e = &f.editor;
    e.set_pick("hanse", "weather", "taifun").unwrap();
    let view = e.picks_view("hanse");
    assert!(view.error.is_empty(), "{}", view.error);
    assert_eq!(view.values["weather"], "taifun");
    assert!(view.options["mount"].iter().any(|id| id == "camel"), "{view:?}");
    assert!(!e.set_pick_view("hanse", "mount", "gibtEsNicht").error.is_empty());
    let got = e.set_pick_view("hanse", "mount", "camel");
    assert!(got.error.is_empty(), "{}", got.error);
}

#[test]
fn pick_patch_mit_ungueltiger_art_schreibt_nichts() {
    let Some(f) = with_hanse() else { return };
    let e = &f.editor;
    let before = world(e, "hanse");
    assert!(
        e.set("hanse", r#"{"weather":"taifun","hermit":"gibtEsNicht"}"#)
            .is_err()
    );
    assert_eq!(world(e, "hanse"), before);
}

// AC-03: Setzen, Ändern und Leeren fasst nur die eine Art an; Fracht, Koop und Fest sowie der Rest der Datei bleiben
// byte-gleich, auch mit CRLF. Läuft ohne Spiel-EXE.
#[test]
fn andere_funktionen_bleiben_beim_schreiben() {
    let f = checkout(|_| failing("keine Engine"));
    let e = &f.editor;
    let plain = "{\r\n  \"id\": \"hanse\",\r\n  \"features\": { \"cargo\": true, \"coop\": true, \"festival\": \"torches\" },\r\n  \
                 \"islands\": []\r\n}\r\n";
    for (p, (one, two)) in PICKS.iter().zip([
        ("priestess", "swordsmith"),
        ("camel", "sengokuHorse"),
        ("flut", "taifun"),
    ]) {
        std::fs::write(e.file("hanse"), plain).unwrap();
        for value in [one, two] {
            e.set_pick("hanse", p.key, value).unwrap();
            let added = format!("\"torches\", \"{}\": \"{value}\" }},", p.key);
            assert_eq!(world(e, "hanse"), plain.replace("\"torches\" },", &added));
            assert_eq!(e.picks("hanse").unwrap()[p.key], value);
        }
        e.set_pick("hanse", p.key, "").unwrap();
        assert_eq!(world(e, "hanse"), plain, "{}: entfernt", p.key);
    }
}

// Eine Welt ohne `features` bekommt das Objekt mit der ersten Art und verliert es mit der letzten.
#[test]
fn features_entsteht_und_verschwindet() {
    let f = checkout(|_| failing("keine Engine"));
    let e = &f.editor;
    let plain = "{\n  \"id\": \"hanse\"\n}\n";
    std::fs::write(e.file("hanse"), plain).unwrap();
    e.set_pick("hanse", "mount", "camel").unwrap();
    e.set_pick("hanse", "weather", "flut").unwrap();
    assert!(world(e, "hanse").contains(r#""features": { "mount": "camel", "weather": "flut" }"#));
    e.set_pick("hanse", "mount", "").unwrap();
    e.set_pick("hanse", "weather", "").unwrap();
    assert_eq!(world(e, "hanse"), plain);
}

// B-1003/AC-02: Die Listen kommen allein aus den Katalog-Dateien. Erfundene IDs, die kein Code kennt, werden angeboten,
// lassen sich setzen und entfernen; eine unbekannte ID nennt die gültigen (B-1003/AC-01). Läuft ohne Spiel-EXE.
#[test]
fn neuer_katalog_eintrag_erscheint_ohne_codeaenderung() {
    let f = checkout(|_| failing("keine Engine"));
    let e = &f.editor;
    std::fs::write(e.file("hanse"), r#"{ "id": "hanse" }"#).unwrap();
    let catalogs = [
        (
            "mounts.json",
            r#"{ "mounts": [{ "id": "camel" }, { "id": "neuesTier" }] }"#,
        ),
        ("hermits.json", r#"{ "hermits": [] }"#),
        (
            "weather.json",
            r#"{ "version": 1, "notes": "x", "taifun": {}, "neuerNebel": {} }"#,
        ),
    ];
    for (name, text) in catalogs {
        std::fs::write(e.root.join("data").join(name), text).unwrap();
    }
    let view = e.picks_view("hanse");
    assert!(view.error.is_empty(), "{}", view.error);
    assert_eq!(view.options["mount"], ["camel", "neuesTier"]);
    assert_eq!(view.options["weather"], ["taifun", "neuerNebel"]);
    assert!(view.options["hermit"].is_empty(), "leerer Katalog: nur keins");
    e.set_pick("hanse", "mount", "neuesTier").unwrap();
    assert_eq!(e.picks("hanse").unwrap()["mount"], "neuesTier");
    assert_eq!(
        e.set_pick("hanse", "mount", "gibtEsNicht").unwrap_err(),
        "unbekannte ID \"gibtEsNicht\" für mount (gültig: camel, neuesTier)"
    );
    e.set_pick("hanse", "mount", "").unwrap();
    assert_eq!(e.picks("hanse").unwrap()["mount"], "");
}

// KN1.3: `standard` hat laut Ladeprüfung der Engine (k3c-sim) weder Reittier noch Einsiedler; das Studio bietet dort
// nichts an und schreibt nichts, sonst lüde das Spiel die Welt nicht mehr.
#[test]
fn standard_hat_weder_reittier_noch_einsiedler() {
    let f = checkout(|_| failing("keine Engine"));
    let e = &f.editor;
    let before = world(e, "standard");
    assert_eq!(
        e.set_pick("standard", "mount", "camel").unwrap_err(),
        "die Welt standard hat kein Welt-Reittier"
    );
    assert_eq!(
        e.set_pick("standard", "hermit", "priestess").unwrap_err(),
        "die Welt standard hat keinen Einsiedler"
    );
    assert!(e.set("standard", r#"{"mount":"camel","weather":"taifun"}"#).is_err());
    assert_eq!(world(e, "standard"), before);
    e.set_pick("standard", "mount", "").unwrap();
    let view = e.picks_view("standard");
    assert!(view.error.is_empty(), "{}", view.error);
    assert!(
        view.options["mount"].is_empty() && view.options["hermit"].is_empty(),
        "{view:?}"
    );
    assert!(!view.options["weather"].is_empty(), "{view:?}");
}

#[test]
fn patch_schluessel_werden_geprueft() {
    let f = checkout(|_| failing("keine Engine"));
    let e = &f.editor;
    assert_eq!(
        e.set("standard", "null").unwrap_err(),
        "patch muss ein JSON-Objekt sein"
    );
    assert_eq!(
        e.set("standard", r#"{"story":{}}"#).unwrap_err(),
        "story ändert world_story_set, nicht world_set"
    );
    assert_eq!(
        e.set("standard", r#"{"x":1}"#).unwrap_err(),
        "unbekanntes Feld \"x\" im patch (erlaubt: name, gewaesser, notes, extends, kind, combat, skins, islands, \
         weather, mount, hermit)"
    );
    assert_eq!(
        e.set_pick("standard", "x", "").unwrap_err(),
        "unbekannte Art \"x\" (erlaubt: hermit, mount, weather)"
    );
}
