// B-1313/AC-01, AC-02, AC-03, AC-05: ganze Specs vom Attrappen-Modell, echte Render-CLI im Test-Repo.

use std::path::Path;

use serde_json::{Value, json};

use super::derive::Art;
use super::tests::{Probe, probe};
use super::{Anfrage, Phase, Stand};
use crate::paperassets::test_helpers::lies;

const MONARCH: &str = "public/grafik/figuren/monarch.paper.json";

fn monarch(p: &Probe) -> Value {
    serde_json::from_str(&lies(&p.wurzel.pfad, MONARCH)).unwrap()
}

/// Startet mit ganzer Spec; die Attrappe antwortet mit `antwort` (eine Zeile, auch mit Text davor).
fn ganz(p: &Probe, art: Art, antwort: &str) -> Stand {
    let anfrage = Anfrage {
        id: "monarch".to_string(),
        teil: "rumpf".to_string(),
        text: format!("VAR:{antwort}"),
        art,
        anzahl: 1,
        ..Anfrage::default()
    };
    p.revise.start(&p.models, anfrage).unwrap();
    p.ergebnis()
}

/// Die Monarch-Spec mit lila Rumpf, als Antwort mit Text davor wie beim Claude CLI.
fn lila(p: &Probe, name: &str) -> String {
    let mut spec = monarch(p);
    let text = spec.to_string().replace("koenigsrot", "purpur");
    spec = serde_json::from_str(&text).unwrap();
    spec["id"] = json!("egal");
    format!(
        "Hier die Figur: {}",
        json!({"variationen": [{"name": name, "spec": spec}]})
    )
}

#[test]
fn neue_figur_wird_erst_mit_anlegen_ein_neues_asset() {
    let Some(p) = probe() else { return };
    let vorher = p.baum();
    let stand = ganz(&p, Art::New, &lila(&p, "Lila König"));
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    assert_eq!(stand.variationen[0].id, "lila-koenig");
    assert_eq!(p.baum(), vorher, "nichts geschrieben");
    p.revise.anlegen(stand.lauf, 0, "lila-koenig").unwrap();
    let neu = lies(&p.wurzel.pfad, "public/grafik/figuren/lila-koenig.paper.json");
    assert!(neu.contains("\"lila-koenig\"") && neu.contains("purpur"), "{neu}");
    assert!(lies(&p.wurzel.pfad, MONARCH).contains("koenigsrot"), "Vorlage bleibt");
}

#[test]
fn komplett_ersetzt_die_spec_des_assets() {
    let Some(p) = probe() else { return };
    let stand = ganz(&p, Art::Rewrite, &lila(&p, "Lila"));
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    assert_eq!(stand.variationen[0].id, "monarch", "ID bleibt");
    p.revise.anlegen(stand.lauf, 0, "").unwrap();
    let neu = monarch(&p);
    assert_eq!(neu["id"], "monarch");
    assert!(!neu.to_string().contains("koenigsrot"), "{neu}");
    assert_eq!(p.revise.stand().phase, Phase::Idle);
}

#[test]
fn spec_ohne_teile_oder_ohne_json_wird_abgelehnt() {
    let Some(p) = probe() else { return };
    let ohne = json!({"variationen": [{"name": "x", "spec": {"rig": "figur"}}]}).to_string();
    let stand = ganz(&p, Art::New, &ohne);
    assert_eq!(stand.phase, Phase::Rejected, "{stand:?}");
    assert_eq!(stand.fehler.unwrap().regel, "ohne-teile");
    let stand = ganz(&p, Art::Rewrite, "Das geht leider nicht.");
    assert_eq!(stand.fehler.unwrap().regel, "kein-json");
}

#[test]
fn claude_liest_die_dateien_selbst() {
    let args = super::model::claude_args("s.txt", "p.txt", "j.json", Path::new("C:/x"));
    assert_eq!(args[0], "-p");
    assert!(args[1].contains("p.txt") && args[1].contains("j.json"));
    let tools = args.iter().position(|a| a == "--tools").unwrap();
    assert_eq!(args[tools + 1], "Read", "nur lesen, keine Shell");
    let modus = args.iter().position(|a| a == "--permission-mode").unwrap();
    assert_eq!(args[modus + 1], "dontAsk", "nicht Freigegebenes wird abgelehnt");
    assert!(args.iter().any(|a| a == "--strict-mcp-config"), "keine MCP-Server");
    let quellen = args.iter().position(|a| a == "--setting-sources").unwrap();
    assert_eq!(args[quellen + 1], "", "keine Nutzer-Einstellungen");
}

// Fehlerfall aus Ralfs Test: Claude schrieb `rahmen` als [x0, y0, x1, y1]; der Rahmen kommt jetzt aus den Formen.
#[test]
fn rahmen_kommt_aus_den_formen() {
    let teile = json!([{"lagen": [
        {"art": "flaeche", "form": "M-16 -36L-2 -36L-1 -12L-3 0L-18 0Z"},
        {"art": "punkt", "mitte": [5, -70], "radius": 2}]}]);
    let [x, y, b, h] = super::whole::rahmen(&teile).unwrap();
    assert!(x < -18 && y < -72 && x + b > 7 && y + h > 0, "{x} {y} {b} {h}");
    assert_eq!(super::whole::rahmen(&json!([{"lagen": []}])), None);
}
