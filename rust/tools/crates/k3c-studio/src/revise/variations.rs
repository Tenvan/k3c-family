//! Variationen im selben Lauf wie „Neu zeichnen“ (B-1299): jeden Entwurf prüfen und rendern, zeigen, und erst mit
//! „anlegen“ genau den gewählten schreiben.

use std::fs;
use std::path::PathBuf;
use std::sync::Arc;

use serde::Serialize;

use super::derive::{Art, Entwurf, Inhalt, spec_mit};
use super::take::frei;
use super::{Auftragsdaten, Phase, Revise, SCHREIBT, Stand, Zustand, fehler, lock};
use crate::paperassets::{self, Asset, Cli, FrameArgs};
use crate::review::Fehler;

/// Ein geprüfter, nach `tmp` gerenderter Entwurf.
pub struct Variation {
    pub info: Info,
    inhalt: Inhalt,
    asset: Asset,
    tmp: PathBuf,
    spec: PathBuf,
    /// Was der Frame zeigt: die neue Variante oder Stufe.
    variante: String,
    stufe: i64,
}

impl Drop for Variation {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.tmp);
    }
}

#[derive(Debug, Clone, Default, Serialize)]
pub struct Info {
    /// Vorgeschlagene, nach „anlegen“ die vergebene ID; bei Ausbaustufen die Stufe.
    pub id: String,
    pub unterschiede: Vec<String>,
    pub angelegt: bool,
}

fn aus(e: paperassets::Error) -> Fehler {
    e.abgelehnt()
        .and_then(<[Fehler]>::first)
        .cloned()
        .unwrap_or_else(|| fehler("render", "render", e.to_string()))
}

fn neues_asset(alt: &Asset, id: &str) -> Asset {
    Asset {
        id: id.to_string(),
        pfad: alt
            .pfad
            .replace(&format!("/{}.paper.json", alt.id), &format!("/{id}.paper.json")),
        ..alt.clone()
    }
}

/// Prüft und rendert jeden Entwurf; verworfene fehlen, der erste Grund bleibt.
pub fn rendere(
    cli: &Cli,
    art: Art,
    daten: &Auftragsdaten,
    entwuerfe: Vec<Result<Entwurf, Fehler>>,
) -> (Vec<Variation>, Option<Fehler>) {
    let mut belegt: Vec<String> = match art {
        a if a.neues_asset() => paperassets::assets(&cli.root)
            .map(|a| a.into_iter().map(|a| a.id).collect())
            .unwrap_or_default(),
        _ => daten.spec["varianten"]
            .as_object()
            .into_iter()
            .flatten()
            .map(|(k, _)| k.clone())
            .collect(),
    };
    let mut gut = Vec::new();
    let mut grund = None;
    for entwurf in entwuerfe {
        let ergebnis = entwurf.and_then(|mut e| {
            if art == Art::Copy && !e.id.starts_with(&daten.asset.id) {
                e.id = format!("{}-{}", daten.asset.id, e.id);
            }
            if art != Art::Rewrite {
                e.id = frei(&e.id, &belegt);
            }
            probe(cli, art, daten, e)
        });
        match ergebnis {
            Ok(v) => {
                belegt.push(v.info.id.clone());
                gut.push(v);
            }
            Err(f) => grund = grund.or(Some(f)),
        }
    }
    (gut, grund)
}

fn probe(cli: &Cli, art: Art, daten: &Auftragsdaten, e: Entwurf) -> Result<Variation, Fehler> {
    let text = spec_mit(&daten.alt, &e.id, &e.inhalt)?;
    let stufen = daten.spec["stufen"].as_array().map_or(0, Vec::len);
    let stufe = i64::try_from(stufen + 2).unwrap_or_default();
    let asset = if art.neues_asset() {
        neues_asset(&daten.asset, &e.id)
    } else {
        daten.asset.clone()
    };
    let mut v = Variation {
        info: Info {
            id: if art == Art::Stage {
                format!("Stufe {stufe}")
            } else {
                e.id.clone()
            },
            unterschiede: e.unterschiede,
            angelegt: false,
        },
        inhalt: e.inhalt,
        variante: if art == Art::Variant { e.id } else { String::new() },
        stufe: if art == Art::Stage { stufe } else { 0 },
        tmp: paperassets::temp_ordner(&cli.root).map_err(aus)?,
        spec: PathBuf::new(),
        asset,
    };
    v.spec = paperassets::pruefe_entwurf(cli, &v.asset, &text, &v.tmp).map_err(aus)?;
    Ok(v)
}

fn waehle(z: &Zustand, nummer: u64, index: usize) -> Result<Arc<Variation>, String> {
    z.variationen
        .get(index)
        .filter(|_| z.stand.lauf == nummer)
        .cloned()
        .ok_or_else(|| "Diesen Vorschlag gibt es nicht mehr".to_string())
}

impl Revise {
    /// Ein Frame der Variation `index` als Data-URL.
    pub fn variation_frame(&self, nummer: u64, index: usize, animation: &str, frame: i64) -> Result<String, String> {
        let v = waehle(&lock(&self.zustand), nummer, index)?;
        let args = FrameArgs {
            animation: animation.to_string(),
            frame,
            variante: v.variante.clone(),
            stufe: v.stufe,
        };
        self.render_frame(&v.spec, &v.tmp, args)
    }

    /// Schreibt genau die gewählte Variation unter `id` (bei Ausbaustufen ohne Bedeutung).
    pub fn anlegen(&self, nummer: u64, index: usize, id: &str) -> Result<(), String> {
        let (v, art, alt) = {
            let mut z = lock(&self.zustand);
            if z.stand.phase == Phase::Applying {
                return Err(SCHREIBT.to_string());
            }
            let v = waehle(&z, nummer, index)?;
            if z.stand.variationen[index].angelegt {
                return Err("Schon angelegt".to_string());
            }
            z.stand.phase = Phase::Applying;
            (v, z.stand.art, z.alt.clone())
        };
        let geschrieben = self.schreibe(&v, art, &alt, id);
        let mut z = lock(&self.zustand);
        z.stand.phase = Phase::Proposal;
        let neu = geschrieben?;
        match art {
            Art::Stage | Art::Rewrite => {
                z.variationen.clear();
                z.stand = Stand::default();
            }
            _ => {
                let info = &mut z.stand.variationen[index];
                info.angelegt = true;
                info.id = id.to_string();
                if art == Art::Variant {
                    // Weitere Farbvarianten setzen auf der eben geschriebenen Spec auf.
                    z.alt = neu;
                }
            }
        }
        Ok(())
    }

    fn schreibe(&self, v: &Variation, art: Art, alt: &str, id: &str) -> Result<String, String> {
        if !matches!(art, Art::Stage | Art::Rewrite) && !paperassets::ist_asset_id(id) {
            return Err(format!("ID „{id}“: nur a-z, 0-9, - (Anfang a-z), nicht „index“"));
        }
        let id = if art == Art::Rewrite { v.asset.id.as_str() } else { id };
        let text = spec_mit(alt, id, &v.inhalt).map_err(|f| f.text)?;
        let ergebnis = match art {
            a if a.neues_asset() => paperassets::schreibe_als_neu(&self.cli, &neues_asset(&v.asset, id), &text),
            _ => paperassets::schreibe_unveraendert(&self.cli, &v.asset, alt, &text),
        };
        ergebnis.map_err(|e| e.to_string())?;
        Ok(text)
    }
}
