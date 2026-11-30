// B-1298/AC-03, AC-04, AC-05, AC-07, AC-10: Attrappen-Modell, echte Render-CLI im Test-Repo.

use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use serde_json::{Value, json};

use super::change::{Auftrag, patch};
use super::{Anfrage, ModellLauf, Phase, Revise, Stand, verweise};
use crate::localmodels::Models;
use crate::paperassets::test_helpers::{Wurzel, hash_baum, lies, repo_root, schreibe, test_repo};

const SPEC: &str = "public/grafik/figuren/monarch.paper.json";

fn tausch(teil: &str, von: &str, nach: &str) -> String {
    json!({"material": [{"teil": teil, "von": von, "nach": nach}], "ton": []}).to_string() + " [end of text]"
}

/// Antwortet nach dem Prompt: `WARTE` hängt bis zum Abbruch, `LEER` ändert nichts, `KAPUTT` ist kein JSON.
fn attrappe(_: &ModellLauf, _: &Path, prompt: &str, _: &str, stop: &AtomicBool) -> Result<String, String> {
    // Variationen: die Antwort steht im Auftrag hinter `VAR:`.
    if let Some((_, rest)) = prompt.split_once("VAR:") {
        return Ok(rest.split('\n').next().unwrap_or_default().to_string());
    }
    if prompt.contains("WARTE") {
        while !stop.load(Ordering::Relaxed) {
            std::thread::sleep(Duration::from_millis(5));
        }
        return Err("abgebrochen".to_string());
    }
    if prompt.contains("LEER") {
        return Ok(json!({"material": [], "ton": []}).to_string());
    }
    if prompt.contains("KAPUTT") {
        return Ok("Gern! Ich ändere das.".to_string());
    }
    Ok(tausch("rumpf", "koenigsrot", "purpur"))
}

fn kein_programm(_: &Path, _: &[String], _: Duration) -> Result<String, String> {
    Err("nicht im Test".to_string())
}

pub(super) struct Probe {
    pub(super) wurzel: Wurzel,
    pub(super) revise: Revise,
    pub(super) models: Models,
}

pub(super) fn probe() -> Option<Probe> {
    let (wurzel, _) = test_repo()?;
    schreibe(&wurzel.pfad, "models/text/t.gguf", b"x");
    let laufzeit = format!(
        "runtimes/llama.cpp/{}-vulkan-x64/llama-completion.exe",
        k3c_kit::llm::LLAMA_TAG
    );
    schreibe(&wurzel.pfad, &laufzeit, b"x");
    let mut revise = Revise::new(wurzel.pfad.clone(), attrappe);
    revise.cli.skript = repo_root().join("tools/paper/bin/paper.ts");
    let models = Models::new(wurzel.pfad.clone(), k3c_kit::llm::Env::default(), kein_programm);
    Some(Probe { wurzel, revise, models })
}

impl Probe {
    fn start(&self, text: &str, teil: &str) -> Result<(), String> {
        let anfrage = Anfrage {
            id: "monarch".to_string(),
            teil: teil.to_string(),
            text: text.to_string(),
            ..Anfrage::default()
        };
        self.revise.start(&self.models, anfrage)
    }

    pub(super) fn ergebnis(&self) -> Stand {
        for _ in 0..3000 {
            let stand = self.revise.stand();
            if stand.phase != Phase::Running {
                return stand;
            }
            std::thread::sleep(Duration::from_millis(20));
        }
        self.revise.stand()
    }

    pub(super) fn baum(&self) -> String {
        hash_baum(&self.wurzel.pfad, &["public/grafik"])
    }
}

#[test]
fn vorschlag_schreibt_nichts_uebernehmen_genau_ihn() {
    let Some(p) = probe() else { return };
    let (vorher, spec) = (p.baum(), lies(&p.wurzel.pfad, SPEC));
    p.start("Rot wird purpur", "").unwrap();
    let stand = p.ergebnis();
    assert_eq!(stand.phase, Phase::Proposal, "{stand:?}");
    assert!(
        stand.felder.iter().all(|f| f.pfad.contains("material")),
        "{:?}",
        stand.felder
    );
    assert!(!stand.felder.is_empty() && stand.model == "t.gguf");
    let lauf = stand.lauf;
    assert!(
        p.revise
            .frame(lauf, "idle", 0)
            .unwrap()
            .starts_with("data:image/png;base64,")
    );
    assert!(p.revise.frame(lauf, "../x", 0).is_err());
    assert!(p.revise.frame(lauf + 1, "idle", 0).is_err());
    assert!(p.revise.apply(lauf + 1).is_err(), "nur der gezeigte Vorschlag");
    assert_eq!(p.baum(), vorher, "AC-03: nichts geschrieben");
    // B-1303/AC-01: nur geprüft, kein Ausgabe-Ordner mit PNGs.
    let v = Revise::vorschlag(&super::lock(&p.revise.zustand), lauf).unwrap();
    assert!(v.spec.is_file() && !v.spec.with_file_name("monarch").exists());

    p.revise.apply(lauf).unwrap();
    let neu = lies(&p.wurzel.pfad, SPEC);
    assert!(neu != spec && neu.contains("purpur"));
    assert_eq!(p.revise.stand().phase, Phase::Idle);
    assert!(p.revise.apply(lauf).is_err());
    // AC-06: die Review-Seite vergleicht gegen Git und sieht das Übernommene.
    let geaendert = crate::paperassets::geaendert(&p.wurzel.pfad).unwrap();
    assert!(geaendert.keys().any(|id| id.contains("monarch")), "{geaendert:?}");
}

#[test]
fn uebernehmen_nach_aenderung_abgelehnt() {
    let Some(p) = probe() else { return };
    p.start("Rot wird purpur", "").unwrap();
    let stand = p.ergebnis();
    assert_eq!(stand.phase, Phase::Proposal);
    let anders = lies(&p.wurzel.pfad, SPEC) + "\n";
    schreibe(&p.wurzel.pfad, SPEC, anders.as_bytes());
    assert!(p.revise.apply(stand.lauf).unwrap_err().contains("inzwischen geändert"));
    assert_eq!(lies(&p.wurzel.pfad, SPEC), anders);
}

#[test]
fn waehrend_uebernehmen_gesperrt() {
    let Some(p) = probe() else { return };
    p.start("Der Rock purpur", "").unwrap();
    let lauf = p.ergebnis().lauf;
    let _v = p.revise.beginne(lauf).unwrap();
    assert_eq!(p.revise.stand().phase, Phase::Applying);
    for fehler in [
        p.start("noch einer", "").unwrap_err(),
        p.revise.discard().unwrap_err(),
        p.revise.apply(lauf).unwrap_err(),
    ] {
        assert!(fehler.contains("gerade übernommen"), "{fehler}");
    }
    p.revise.cancel();
    assert_eq!(p.revise.stand().phase, Phase::Applying);
}

#[test]
fn ablehnen_unveraendert_abbrechen_und_nur_ein_lauf() {
    let Some(p) = probe() else { return };
    let vorher = p.baum();
    p.start("KAPUTT", "").unwrap();
    let stand = p.ergebnis();
    assert_eq!(stand.phase, Phase::Rejected);
    assert_eq!(stand.fehler.unwrap().regel, "kein-json");
    assert!(stand.antwort.starts_with("Gern"));

    p.start("außerhalb", "kopf").unwrap();
    let f = p.ergebnis().fehler.unwrap();
    assert_eq!(
        (f.feld.as_str(), f.regel.as_str()),
        ("teile.rumpf", "ausserhalb-auswahl")
    );

    p.start("LEER", "").unwrap();
    assert_eq!(p.ergebnis().phase, Phase::Unchanged);

    p.start("WARTE", "").unwrap();
    assert!(p.start("noch einer", "").unwrap_err().contains("läuft schon"));
    p.revise.cancel();
    assert_eq!(p.revise.stand().phase, Phase::Idle);
    assert!(p.start("  ", "").is_err());
    assert!(p.start("wie @gibtesnicht", "").unwrap_err().contains("@gibtesnicht"));
    assert_eq!(p.baum(), vorher);
}

fn stil() -> Value {
    json!({"materialien": {"rot": {"basis": "#f00"}, "blau": {"basis": "#00f"}}})
}

#[test]
fn prompt_nennt_vorbild_nur_mit_teilen_und_materialien() {
    let spec = json!({"teile": [{"id": "a", "lagen": [{"material": "rot", "form": "M0"}]}, {"id": "b", "lagen": []}]});
    let vorbild = json!({"geheim": "nein", "teile": [{"id": "v", "lagen": [{"material": "blau", "form": "M9"}]}]});
    let vorbilder = vec![("krieger".to_string(), vorbild)];
    let stil = stil();
    let auftrag = Auftrag {
        id: "x",
        spec: &spec,
        stil: &stil,
        teil: "a",
        text: "wie @krieger",
        vorbilder: &vorbilder,
        hinweis: "teile.b – ausserhalb-auswahl",
    };
    let prompt = auftrag.prompt().unwrap();
    assert!(prompt.contains("Vorbild \"krieger\"") && prompt.contains("- v: blau (1)"));
    assert!(!prompt.contains("M9") && !prompt.contains("geheim") && !prompt.contains("- b:"));
    assert!(prompt.contains("abgelehnt: teile.b") && prompt.contains("Ändere nur das Teil a."));
    assert_eq!(
        verweise("@krieger und @bauer-2, nicht @ allein"),
        ["krieger", "bauer-2"]
    );

    let json = patch(&auftrag, &tausch("a", "rot", "blau")).unwrap().unwrap();
    assert!(json.contains("\"blau\"") && json.contains("M0"));
    assert_eq!(patch(&auftrag, &tausch("a", "blau", "blau")).unwrap(), None);
    for (antwort, regel) in [
        (tausch("z", "rot", "blau"), "teil-unbekannt"),
        (tausch("a", "rot", "gold"), "material-unbekannt"),
        (r#"{"material":[],"pfad":"C:/x"}"#.to_string(), "kein-json"),
    ] {
        assert_eq!(patch(&auftrag, &antwort).unwrap_err().regel, regel, "{antwort}");
    }
}

#[test]
fn toene_nur_wenn_der_auftrag_danach_fragt() {
    let spec = json!({"teile": [{"id": "a", "lagen": [{"material": "rot"}]}]});
    let stil = stil();
    let antwort = r#"{"material":[],"ton":[{"teil":"a","material":"rot","nach":"licht"}]}"#;
    for (text, aendert) in [
        ("Rock blau", false),
        ("Rock dunkler", true),
        ("Heller Ton am Rock", true),
    ] {
        let auftrag = Auftrag {
            id: "x",
            spec: &spec,
            stil: &stil,
            teil: "",
            text,
            vorbilder: &[],
            hinweis: "",
        };
        assert_eq!(patch(&auftrag, antwort).unwrap().is_some(), aendert, "{text}");
        assert_eq!(auftrag.schema().contains(r#""maxItems":0"#), !aendert, "{text}");
    }
}
