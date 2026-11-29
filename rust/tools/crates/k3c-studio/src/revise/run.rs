//! Der Lauf im Hintergrund: Modell fragen, Antwort prüfen, rendern und das Ergebnis in den Stand übertragen.

use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::AtomicBool;

use super::{Anfrage, Auftragsdaten, Modell, ModellLauf, Phase, Vorschlag, Zustand, change, fehler};
use crate::paperassets::{self, Cli};
use crate::review::{Fehler, FeldAenderung};

pub(super) enum Ergebnis {
    Vorschlag(Box<Vorschlag>, Vec<FeldAenderung>, Vec<String>, String),
    Unveraendert(String),
    Abgelehnt(Fehler, String),
}

pub(super) fn uebertrage(z: &mut Zustand, ergebnis: Ergebnis) {
    match ergebnis {
        Ergebnis::Vorschlag(v, felder, animationen, antwort) => {
            z.stand.phase = Phase::Proposal;
            z.stand.felder = felder;
            z.stand.animationen = animationen;
            z.stand.antwort = antwort;
            z.vorschlag = Some(Arc::new(*v));
        }
        Ergebnis::Unveraendert(antwort) => {
            z.stand.phase = Phase::Unchanged;
            z.stand.antwort = antwort;
        }
        Ergebnis::Abgelehnt(fehler, antwort) => {
            z.stand.phase = Phase::Rejected;
            z.stand.fehler = Some(fehler);
            z.stand.antwort = antwort;
        }
    }
}

/// Modell fragen, Antwort prüfen, in einen Temp-Ordner rendern.
pub(super) fn rechne(
    cli: &Cli,
    modell: Modell,
    lauf: &ModellLauf,
    anfrage: &Anfrage,
    daten: &Auftragsdaten,
    stop: &AtomicBool,
) -> Ergebnis {
    let auftrag = change::Auftrag {
        id: &anfrage.id,
        spec: &daten.spec,
        stil: &daten.stil,
        teil: &anfrage.teil,
        text: &anfrage.text,
        vorbilder: &daten.vorbilder,
        hinweis: &anfrage.hinweis,
    };
    let prompt = match auftrag.prompt() {
        Ok(prompt) => prompt,
        Err(f) => return Ergebnis::Abgelehnt(f, String::new()),
    };
    let ordner = cli.root.join(".cache").join("paper").join("revise");
    let antwort = match modell(lauf, &ordner, &prompt, &auftrag.schema(), stop) {
        Ok(antwort) => antwort,
        Err(e) => return Ergebnis::Abgelehnt(fehler("modell", "lauf", e), String::new()),
    };
    let patch = match change::patch(&auftrag, &antwort) {
        Ok(Some(patch)) => patch,
        Ok(None) => return Ergebnis::Unveraendert(antwort),
        Err(f) => return Ergebnis::Abgelehnt(f, antwort),
    };
    match probe(cli, daten, &patch) {
        Ok((v, felder, animationen)) => Ergebnis::Vorschlag(Box::new(v), felder, animationen, antwort),
        Err(f) => Ergebnis::Abgelehnt(f, antwort),
    }
}

fn probe(
    cli: &Cli,
    daten: &Auftragsdaten,
    patch: &str,
) -> Result<(Vorschlag, Vec<FeldAenderung>, Vec<String>), Fehler> {
    let aus = |e: paperassets::Error| {
        e.abgelehnt()
            .and_then(<[Fehler]>::first)
            .cloned()
            .unwrap_or_else(|| fehler("render", "render", e.to_string()))
    };
    let neu = paperassets::neuer_text(&daten.alt, patch).map_err(aus)?;
    let tmp = paperassets::temp_ordner(&cli.root).map_err(aus)?;
    let mut v = Vorschlag {
        asset: daten.asset.clone(),
        alt: daten.alt.clone(),
        neu,
        tmp,
        spec: PathBuf::new(),
    };
    let (ergebnis, spec) = paperassets::probiere(cli, &v.asset, (&v.alt, &v.neu), &v.tmp).map_err(aus)?;
    v.spec = spec;
    Ok((v, ergebnis.felder, ergebnis.animationen))
}
