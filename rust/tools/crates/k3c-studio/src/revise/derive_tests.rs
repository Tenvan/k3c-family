// B-1299/AC-01 bis AC-03 und AC-05: Attrappen-Modell, echte Render-CLI im Test-Repo.

use serde_json::{Value, json};

use super::change::{Auftrag, patch};
use super::derive::{Art, name, schema};
use super::tests::{Probe, probe};
use super::{Anfrage, Phase, Stand};
use crate::paperassets::test_helpers::{lies, schreibe};

const MAUER: &str = "public/grafik/gebaeude/mauer.paper.json";
const TURM: &str = "public/grafik/gebaeude/turm.paper.json";
const MONARCH: &str = "public/grafik/figuren/monarch.paper.json";

fn variation(name: &str, material: Value, uebernehmen: Value) -> Value {
    json!({"name": name, "material": material, "ton": [], "uebernehmen": uebernehmen})
}

fn farbe(name: &str, teil: &str, von: &str, nach: &str) -> Value {
    variation(name, json!([{"teil": teil, "von": von, "nach": nach}]), json!([]))
}

/// Startet das Ableiten; die Attrappe antwortet mit `variationen`.
fn leite(p: &Probe, id: &str, art: Art, vorbilder: &[&str], variationen: &[Value]) -> Result<Stand, String> {
    let anfrage = Anfrage {
        id: id.to_string(),
        text: format!("VAR:{}", json!({ "variationen": variationen })),
        vorbilder: vorbilder.iter().map(|v| (*v).to_string()).collect(),
        art,
        anzahl: u8::try_from(variationen.len()).unwrap(),
        ..Anfrage::default()
    };
    p.revise.start(&p.models, anfrage)?;
    Ok(p.ergebnis())
}

fn spec(p: &Probe, rel: &str) -> Value {
    serde_json::from_str(&lies(&p.wurzel.pfad, rel)).unwrap()
}

/// Ein zweites Gebäude als Vorbild: die Mauer mit einer zusätzlichen Holz-Lage.
fn turm(p: &Probe) -> Value {
    let mut turm = spec(p, MAUER);
    turm["id"] = json!("turm");
    turm["teile"][0]["lagen"]
        .as_array_mut()
        .unwrap()
        .push(json!({"art": "flaeche", "material": "holz", "form": "M-4 -8L4 -8L4 -2L-4 -2Z"}));
    schreibe(&p.wurzel.pfad, TURM, turm.to_string().as_bytes());
    turm["teile"][0].clone()
}

#[test]
fn kopie_schreibt_erst_anlegen_und_nur_die_gewaehlte() {
    let Some(p) = probe() else { return };
    let vorher = p.baum();
    let zwei = [
        farbe("Grüner Rock", "rumpf", "koenigsrot", "smaragd"),
        farbe("Purpur", "rumpf", "koenigsrot", "purpur"),
    ];
    let stand = leite(&p, "monarch", Art::Copy, &[], &zwei).unwrap();
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    let ids: Vec<&str> = stand.variationen.iter().map(|v| v.id.as_str()).collect();
    assert_eq!(ids, ["monarch-gruener-rock", "monarch-purpur"]);
    assert!(
        p.revise
            .variation_frame(stand.lauf, 1, "idle", 0)
            .unwrap()
            .starts_with("data:image/png")
    );
    assert_eq!(p.baum(), vorher, "nichts geschrieben");
    assert!(
        p.revise.apply(stand.lauf).is_err(),
        "Übernehmen gilt nur dem Überarbeiten"
    );

    for (id, grund) in [
        ("Nicht Gut", "a-z"),
        ("index", "a-z"),
        ("monarch", "gibt es schon"),
        ("mauer", "gibt es schon"),
    ] {
        let fehler = p.revise.anlegen(stand.lauf, 0, id).unwrap_err();
        assert!(fehler.contains(grund), "{id}: {fehler}");
    }
    assert_eq!(p.baum(), vorher);
    p.revise.anlegen(stand.lauf, 1, "kaiser").unwrap();
    let neu = spec(&p, "public/grafik/figuren/kaiser.paper.json");
    assert_eq!(neu["id"], "kaiser");
    assert!(neu["teile"].to_string().contains("purpur"));
    assert!(
        !p.wurzel
            .pfad
            .join("public/grafik/figuren/monarch-gruener-rock.paper.json")
            .exists()
    );
    assert!(
        !lies(&p.wurzel.pfad, MONARCH).contains("purpur"),
        "Ausgangs-Asset unverändert"
    );
    assert!(
        p.revise
            .anlegen(stand.lauf, 1, "noch-einer")
            .unwrap_err()
            .contains("Schon angelegt")
    );
    assert!(p.revise.stand().variationen[1].angelegt && !p.revise.stand().variationen[0].angelegt);
    p.revise.discard().unwrap();
    assert!(p.revise.anlegen(stand.lauf, 0, "spaet").is_err());
}

#[test]
fn farbvarianten_nacheinander_und_vergebene_id() {
    let Some(p) = probe() else { return };
    let zwei = [
        farbe("gruen", "rumpf", "koenigsrot", "smaragd"),
        farbe("lila", "rumpf", "koenigsrot", "purpur"),
    ];
    let stand = leite(&p, "monarch", Art::Variant, &[], &zwei).unwrap();
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    assert!(
        p.revise
            .anlegen(stand.lauf, 0, "spieler2")
            .unwrap_err()
            .contains("gibt es schon")
    );
    p.revise.anlegen(stand.lauf, 0, "gruen").unwrap();
    assert!(p.revise.anlegen(stand.lauf, 1, "gruen").is_err());
    p.revise.anlegen(stand.lauf, 1, "lila").unwrap();
    let varianten = spec(&p, MONARCH)["varianten"].clone();
    assert_eq!(varianten["gruen"]["tausch"]["koenigsrot"], "smaragd");
    assert_eq!(varianten["lila"]["tausch"]["koenigsrot"], "purpur");
}

#[test]
fn ausbaustufe_nur_bei_gebaeuden() {
    let Some(p) = probe() else { return };
    let eine = [farbe("kupfer", "korpus", "stein", "kupfer")];
    let fehler = leite(&p, "monarch", Art::Stage, &[], &eine).unwrap_err();
    assert!(fehler.contains("nur bei Gebäuden"), "{fehler}");
    let vorher = spec(&p, MAUER)["stufen"].as_array().unwrap().len();
    let stand = leite(&p, "mauer", Art::Stage, &[], &eine).unwrap();
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    assert_eq!(stand.variationen[0].id, format!("Stufe {}", vorher + 2));
    p.revise.anlegen(stand.lauf, 0, "").unwrap();
    let stufen = spec(&p, MAUER)["stufen"].as_array().unwrap().clone();
    assert_eq!(stufen.len(), vorher + 1);
    assert_eq!(stufen[vorher]["tausch"]["stein"], "kupfer");
    assert_eq!(p.revise.stand().phase, Phase::Idle);
}

#[test]
fn teile_und_lagen_eines_vorbilds_werden_kopiert() {
    let Some(p) = probe() else { return };
    let quelle = turm(&p);
    let ganz = variation(
        "ganz",
        json!([]),
        json!([{"asset": "turm", "teil": "korpus", "material": ""}]),
    );
    let lagen = variation(
        "holz",
        json!([]),
        json!([{"asset": "turm", "teil": "korpus", "material": "holz"}]),
    );
    let stand = leite(&p, "mauer", Art::Copy, &["turm"], &[ganz, lagen]).unwrap();
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    assert_eq!(stand.variationen.len(), 2, "{stand:?}");
    for (index, id) in [(0, "korpus-2"), (1, "korpus-holz")] {
        let ziel = format!("mauer-{index}");
        p.revise.anlegen(stand.lauf, index, &ziel).unwrap();
        let neu = spec(&p, &format!("public/grafik/gebaeude/{ziel}.paper.json"));
        let teil = neu["teile"]
            .as_array()
            .unwrap()
            .iter()
            .find(|t| t["id"] == id)
            .unwrap()
            .clone();
        assert_eq!(teil["eltern"], "korpus");
        let erwartet = quelle["lagen"].as_array().unwrap();
        let erwartet = if index == 0 {
            erwartet.clone()
        } else {
            erwartet[erwartet.len() - 1..].to_vec()
        };
        assert_eq!(teil["lagen"], Value::Array(erwartet));
    }
    assert_eq!(spec(&p, TURM)["teile"][0], quelle, "Vorbild unverändert");
}

#[test]
fn unbekanntes_wird_mit_grund_verworfen() {
    let Some(p) = probe() else { return };
    turm(&p);
    let vorher = p.baum();
    for (uebernehmen, regel) in [
        (
            json!([{"asset": "pferd", "teil": "korpus", "material": ""}]),
            "asset-unbekannt",
        ),
        (
            json!([{"asset": "turm", "teil": "dach", "material": ""}]),
            "teil-unbekannt",
        ),
        (
            json!([{"asset": "turm", "teil": "korpus", "material": "gold"}]),
            "material-unbekannt",
        ),
        (json!([]), "ohne-aenderung"),
    ] {
        let eine = [variation("x", json!([]), uebernehmen)];
        let stand = leite(&p, "mauer", Art::Copy, &["turm"], &eine).unwrap();
        assert_eq!(stand.phase, Phase::Rejected, "{stand:?}");
        assert_eq!(stand.fehler.unwrap().regel, regel);
    }
    let gemischt = [
        farbe("gut", "korpus", "stein", "kupfer"),
        farbe("schlecht", "korpus", "stein", "nix"),
    ];
    let stand = leite(&p, "mauer", Art::Copy, &[], &gemischt).unwrap();
    assert_eq!(
        (stand.phase, stand.variationen.len()),
        (Phase::Proposal, 1),
        "{stand:?}"
    );
    assert_eq!(stand.fehler.unwrap().regel, "material-unbekannt");
    assert_eq!(p.baum(), vorher);
}

#[test]
fn namen_werden_ids() {
    assert_eq!(name("Grüne Hakama!"), "gruene-hakama");
    assert_eq!(name("  3. Stufe  "), "stufe");
    assert_eq!(name("***"), "variation");
}

#[test]
fn schema_ohne_leere_auswahl() {
    let spec = json!({"teile": [{"id": "korpus", "lagen": [{"material": "holz"}]}]});
    let stil = json!({"materialien": {"holz": {}}});
    let vorbilder = [("turm".to_string(), spec.clone())];
    let mut auftrag = Auftrag {
        id: "a",
        spec: &spec,
        stil: &stil,
        teil: "",
        text: "x",
        vorbilder: &[],
        hinweis: "",
    };
    let ohne = schema(&auftrag, Art::Stage, 2);
    assert!(!ohne.contains(r#""enum":[]"#), "{ohne}");
    auftrag.vorbilder = &vorbilder;
    let mit: Value = serde_json::from_str(&schema(&auftrag, Art::Copy, 1)).unwrap();
    let eine = &mit["properties"]["variationen"]["items"]["properties"];
    assert_eq!(
        eine["uebernehmen"]["items"]["properties"]["material"]["enum"],
        json!(["", "holz"])
    );
    assert_eq!(eine["material"]["maxItems"], 6);
}

#[test]
fn ueberarbeiten_uebernimmt_nur_auf_verlangen() {
    let spec = json!({"teile": [{"id": "korpus", "lagen": [{"material": "holz"}]}]});
    let stil = json!({"materialien": {"holz": {}}});
    let vorbilder = [("turm".to_string(), spec.clone())];
    let mut auftrag = Auftrag {
        id: "a",
        spec: &spec,
        stil: &stil,
        teil: "",
        text: "Passe die Farben an @turm an.",
        vorbilder: &vorbilder,
        hinweis: "",
    };
    assert!(!auftrag.schema().contains("uebernehmen"));
    auftrag.text = "Soll ähnlich wie @turm aussehen.";
    assert!(auftrag.schema().contains("uebernehmen"));
    let antwort =
        json!({"material": [], "ton": [], "uebernehmen": [{"asset": "turm", "teil": "korpus", "material": ""}]});
    let neu: Value = serde_json::from_str(&patch(&auftrag, &antwort.to_string()).unwrap().unwrap()).unwrap();
    assert_eq!(neu["teile"][0], spec["teile"][0]);
    assert_eq!(neu["teile"][1]["id"], "korpus-2");
    assert_eq!(neu["teile"][1]["eltern"], "korpus");
}

#[test]
fn stufe_mit_uebernahme_und_ohne_teilauswahl() {
    let Some(p) = probe() else { return };
    turm(&p);
    let doppelt = json!([{"teil": "korpus", "von": "stein", "nach": "kupfer"}, {"teil": "korpus", "von": "stein", "nach": "holz"}]);
    let eine = [variation(
        "neu",
        doppelt,
        json!([{"asset": "turm", "teil": "korpus", "material": "holz"}]),
    )];
    let stand = leite(&p, "mauer", Art::Stage, &["turm"], &eine).unwrap();
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    assert_eq!(
        stand.variationen[0].unterschiede,
        ["stein → kupfer", "Lagen holz aus @turm/korpus"]
    );
    p.revise.anlegen(stand.lauf, 0, "").unwrap();
    let stufe = spec(&p, MAUER)["stufen"].as_array().unwrap().last().unwrap().clone();
    assert_eq!(stufe["tausch"]["stein"], "kupfer");
    assert_eq!(stufe["zusaetze"][0]["id"], "korpus-holz");

    let anfrage = Anfrage {
        id: "mauer".to_string(),
        teil: "korpus".to_string(),
        text: "x".to_string(),
        art: Art::Variant,
        anzahl: 1,
        ..Anfrage::default()
    };
    assert!(p.revise.start(&p.models, anfrage).unwrap_err().contains("ganze Asset"));
}
