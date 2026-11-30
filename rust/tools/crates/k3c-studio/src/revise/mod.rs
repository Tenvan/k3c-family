//! „Neu zeichnen“ (B-1298): ein lokales Textmodell ändert die Spec, der Renderer zeichnet, geschrieben wird erst mit
//! „Übernehmen“. Höchstens ein Lauf; ein Vorschlag lebt nur im Temp-Ordner unter `.cache/paper/`.

mod change;
mod derive;
mod model;
mod run;
mod take;
mod variations;
mod whole;

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::Instant;

use base64::Engine as _;
use base64::engine::general_purpose::STANDARD;
use serde::Serialize;
use serde_json::Value;

use self::run::{rechne, uebertrage};
use self::variations::{Info, Variation};

use crate::localmodels::Models;
use crate::paperassets::{self, Asset, Cli, FrameArgs};
use crate::review::{Fehler, FeldAenderung};

pub use derive::Art;
pub use model::{Modell, ModellLauf, real_modell};

#[cfg(test)]
mod derive_tests;
#[cfg(test)]
mod tests;
#[cfg(test)]
mod whole_tests;

/// Was die Oberfläche startet.
#[derive(Debug, Clone, Default)]
pub struct Anfrage {
    pub id: String,
    /// Begrenzt auf ein Teil; leer = ganzes Asset.
    pub teil: String,
    pub text: String,
    /// IDs aus der Auswahl „Vorbild“; `@id` im Text zählt ebenso.
    pub vorbilder: Vec<String>,
    pub hinweis: String,
    pub art: Art,
    /// Zahl der Variationen, 1 bis 3.
    pub anzahl: u8,
    /// `claude` rechnet mit dem Claude CLI, sonst das lokale Modell (B-1313).
    pub modell: String,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Phase {
    #[default]
    Idle,
    Running,
    Proposal,
    /// „Übernehmen“ schreibt gerade; bis dahin sind Start, Verwerfen und ein zweites Übernehmen abgelehnt.
    Applying,
    /// Die Antwort ändert nichts.
    Unchanged,
    Rejected,
}

#[derive(Debug, Clone, Default, Serialize)]
pub struct Stand {
    pub phase: Phase,
    /// Nummer des Laufs; Bilder und Übernehmen nennen sie, damit nie ein anderer Vorschlag gemeint ist.
    pub lauf: u64,
    pub id: String,
    pub seconds: f64,
    pub model: String,
    pub felder: Vec<FeldAenderung>,
    pub animationen: Vec<String>,
    pub vorbilder: Vec<String>,
    pub fehler: Option<Fehler>,
    /// Rohe Antwort des Modells, zum Ansehen.
    pub antwort: String,
    pub art: Art,
    pub variationen: Vec<Info>,
}

/// Ein fertiger Vorschlag: geprüft und gerendert in `tmp`.
struct Vorschlag {
    asset: Asset,
    alt: String,
    neu: String,
    tmp: PathBuf,
    spec: PathBuf,
}

impl Drop for Vorschlag {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.tmp);
    }
}

#[derive(Default)]
struct Zustand {
    lauf: u64,
    stand: Stand,
    start: Option<Instant>,
    stop: Arc<AtomicBool>,
    vorschlag: Option<Arc<Vorschlag>>,
    variationen: Vec<Arc<Variation>>,
    /// Gespeicherte Spec, gegen die „anlegen“ schreibt.
    alt: String,
}

pub struct Revise {
    root: PathBuf,
    modell: Modell,
    cli: Cli,
    zustand: Arc<Mutex<Zustand>>,
    /// Je Bild-Aufruf eine eigene Datei: gleichzeitige Aufrufe überschreiben sich nicht.
    bilder: AtomicU64,
}

const SCHREIBT: &str = "Der Vorschlag wird gerade übernommen";

fn lock(m: &Mutex<Zustand>) -> MutexGuard<'_, Zustand> {
    m.lock().unwrap_or_else(PoisonError::into_inner)
}

fn fehler(feld: &str, regel: &str, text: impl Into<String>) -> Fehler {
    Fehler {
        feld: feld.to_string(),
        regel: regel.to_string(),
        text: text.into(),
    }
}

/// `@id`-Verweise im Text, in ihrer Reihenfolge.
fn verweise(text: &str) -> Vec<String> {
    text.split('@')
        .skip(1)
        .map(|rest| {
            rest.chars()
                .take_while(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || *c == '-')
                .collect::<String>()
        })
        .filter(|id| !id.is_empty())
        .collect()
}

fn json_datei(pfad: &Path) -> Result<(String, Value), String> {
    let text = fs::read_to_string(pfad).map_err(|e| format!("{}: {e}", pfad.display()))?;
    let wert = serde_json::from_str(&text).map_err(|e| format!("{}: {e}", pfad.display()))?;
    Ok((text, wert))
}

/// Alles, was ein Lauf braucht, vor dem Start gelesen.
struct Auftragsdaten {
    asset: Asset,
    alt: String,
    spec: Value,
    stil: Value,
    vorbilder: Vec<(String, Value)>,
}

impl Revise {
    pub fn new(root: PathBuf, modell: Modell) -> Revise {
        Revise {
            cli: Cli::new(&root),
            root,
            modell,
            zustand: Arc::default(),
            bilder: AtomicU64::new(0),
        }
    }

    pub fn stand(&self) -> Stand {
        let z = lock(&self.zustand);
        let mut stand = z.stand.clone();
        if let (Phase::Running, Some(start)) = (stand.phase, z.start) {
            stand.seconds = start.elapsed().as_secs_f64();
        }
        stand
    }

    fn daten(&self, anfrage: &Anfrage) -> Result<Auftragsdaten, String> {
        let finde = |id: &str| paperassets::finde(&self.root, id).map_err(|e| e.to_string());
        let asset = finde(&anfrage.id)?;
        let (alt, spec) = json_datei(&asset.abs(&self.root))?;
        let (_, stil) = json_datei(&self.root.join(paperassets::STIL_PFAD))?;
        let mut ids = anfrage.vorbilder.clone();
        ids.extend(verweise(&anfrage.text));
        ids.sort();
        ids.dedup();
        ids.retain(|id| *id != anfrage.id);
        let vorbilder = ids
            .into_iter()
            .map(|id| {
                let vorbild = finde(&id).map_err(|_| format!("Vorbild „@{id}“ gibt es nicht"))?;
                Ok((id, json_datei(&vorbild.abs(&self.root))?.1))
            })
            .collect::<Result<_, String>>()?;
        Ok(Auftragsdaten {
            asset,
            alt,
            spec,
            stil,
            vorbilder,
        })
    }

    /// Startet den Lauf im Hintergrund; abgelehnt, solange einer läuft.
    pub fn start(&self, models: &Models, anfrage: Anfrage) -> Result<(), String> {
        if anfrage.text.trim().is_empty() {
            return Err("Der Prompt ist leer".to_string());
        }
        let mut lauf = model::bereit(models, &anfrage.modell)?;
        let daten = self.daten(&anfrage)?;
        let mut anfrage = anfrage;
        anfrage.anzahl = anfrage.anzahl.clamp(1, 3);
        if anfrage.art.ganz() {
            anfrage.teil.clear();
        }
        if anfrage.art == Art::Stage && daten.asset.rig != "gebaeude" {
            return Err("Ausbaustufen gibt es nur bei Gebäuden".to_string());
        }
        if matches!(anfrage.art, Art::Variant | Art::Stage) && !anfrage.teil.is_empty() {
            return Err("Farbvariante und Ausbaustufe gelten für das ganze Asset: Teil-Auswahl aufheben".to_string());
        }
        if anfrage.art.ganz() {
            lauf.system = whole::SYSTEM;
            lauf.tokens = 12_000;
            lauf.kontext = 32_768;
        } else if anfrage.art != Art::Edit {
            lauf.system = derive::SYSTEM;
            lauf.tokens = 900 * u32::from(anfrage.anzahl);
        }
        let (nummer, stop) = {
            let mut z = lock(&self.zustand);
            match z.stand.phase {
                Phase::Running => return Err("Es läuft schon ein Auftrag".to_string()),
                Phase::Applying => return Err(SCHREIBT.to_string()),
                _ => {}
            }
            z.lauf += 1;
            z.vorschlag = None;
            z.variationen.clear();
            z.alt.clone_from(&daten.alt);
            z.stop = Arc::default();
            z.start = Some(Instant::now());
            z.stand = Stand {
                phase: Phase::Running,
                lauf: z.lauf,
                id: anfrage.id.clone(),
                art: anfrage.art,
                model: lauf.name.clone(),
                vorbilder: daten.vorbilder.iter().map(|(id, _)| id.clone()).collect(),
                ..Stand::default()
            };
            (z.lauf, Arc::clone(&z.stop))
        };
        let (cli, modell, zustand) = (self.cli.clone(), self.modell, Arc::clone(&self.zustand));
        std::thread::spawn(move || {
            let ergebnis = rechne(&cli, modell, &lauf, &anfrage, &daten, &stop);
            let mut z = lock(&zustand);
            // Abgebrochen oder von einem neueren Lauf überholt: nichts zeigen.
            if z.lauf != nummer || stop.load(Ordering::Relaxed) {
                return;
            }
            z.stand.seconds = z.start.map_or(0.0, |s| s.elapsed().as_secs_f64());
            uebertrage(&mut z, ergebnis);
        });
        Ok(())
    }

    /// Beendet den laufenden Prozess; der Prompt bleibt in der Oberfläche.
    pub fn cancel(&self) {
        let mut z = lock(&self.zustand);
        if z.stand.phase == Phase::Running {
            z.stop.store(true, Ordering::Relaxed);
            z.lauf += 1;
            z.stand = Stand::default();
        }
    }

    pub fn discard(&self) -> Result<(), String> {
        let mut z = lock(&self.zustand);
        match z.stand.phase {
            Phase::Running => {}
            Phase::Applying => return Err(SCHREIBT.to_string()),
            _ => {
                z.vorschlag = None;
                z.variationen.clear();
                z.stand = Stand::default();
            }
        }
        Ok(())
    }

    /// Der Vorschlag des Laufs `nummer`, nur solange er der aktuelle ist.
    fn vorschlag(z: &Zustand, nummer: u64) -> Result<Arc<Vorschlag>, String> {
        z.vorschlag
            .clone()
            .filter(|_| z.stand.lauf == nummer)
            .ok_or_else(|| "Diesen Vorschlag gibt es nicht mehr".to_string())
    }

    /// Ein Frame des Vorschlags als Data-URL.
    pub fn frame(&self, nummer: u64, animation: &str, frame: i64) -> Result<String, String> {
        let v = Self::vorschlag(&lock(&self.zustand), nummer)?;
        let args = FrameArgs {
            animation: animation.to_string(),
            frame,
            ..FrameArgs::default()
        };
        self.render_frame(&v.spec, &v.tmp, args)
    }

    fn render_frame(&self, spec: &Path, tmp: &Path, args: FrameArgs) -> Result<String, String> {
        if args.animation.is_empty()
            || !args
                .animation
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || "._@-".contains(c))
        {
            return Err("unbekannte Animation".to_string());
        }
        let bild = self.bilder.fetch_add(1, Ordering::Relaxed);
        let out = tmp.join(format!("frame-{bild}.png"));
        self.cli.frame(spec, &args, &out).map_err(|e| e.to_string())?;
        let png = fs::read(&out).map_err(|e| e.to_string())?;
        let _ = fs::remove_file(&out);
        Ok(format!("data:image/png;base64,{}", STANDARD.encode(png)))
    }

    /// Sperrt den Vorschlag zum Schreiben.
    fn beginne(&self, nummer: u64) -> Result<Arc<Vorschlag>, String> {
        let mut z = lock(&self.zustand);
        if z.stand.phase == Phase::Applying {
            return Err(SCHREIBT.to_string());
        }
        let v = Self::vorschlag(&z, nummer)?;
        z.stand.phase = Phase::Applying;
        Ok(v)
    }

    /// Schreibt genau den gezeigten Vorschlag über den Weg von `assets_set`; abgelehnt, wenn sich die Spec seither
    /// geändert hat. Dann bleibt der Vorschlag zum Verwerfen stehen.
    pub fn apply(&self, nummer: u64) -> Result<(), String> {
        let v = self.beginne(nummer)?;
        let geschrieben = paperassets::schreibe_unveraendert(&self.cli, &v.asset, &v.alt, &v.neu);
        let mut z = lock(&self.zustand);
        match geschrieben {
            Ok(_) => {
                z.vorschlag = None;
                z.stand = Stand::default();
                Ok(())
            }
            Err(e) => {
                z.stand.phase = Phase::Proposal;
                Err(e.to_string())
            }
        }
    }
}
