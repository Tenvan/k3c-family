//! Stücke einer Ebene: schlägt die Namen ihrer Zeilen im gemalten Bestand nach, einmal beim Öffnen der Ebene.

use k3c_data::painted::{Kind, Painted as Table, Row};

use super::places::{LAVA, Site};
use crate::art::brush::UNIT;
use crate::art::{Clip, Painted};

/// Rand der Streuung über die Stückgröße hinaus (Wiegen, Schwanken).
const SLACK: f32 = 60.0;

/// Eine Zeile mit ihren Bildern.
#[derive(Clone, Debug)]
pub struct Drawn {
    pub row: Row,
    /// Spielarten; genau eine, wenn die Zeile ein einzelnes Stück nennt.
    pub clips: Vec<Clip>,
    /// Zweites Bild je Spielart: Holz der Bäume, Gras am Fuß der Stämme.
    pub second: Vec<Clip>,
    pub also: Option<Box<Drawn>>,
    /// Rand der Streuung in Punkten.
    pub margin: f32,
}

fn one(art: &Painted, id: &str) -> Result<Clip, String> {
    art.still(id).ok_or_else(|| format!("{id} fehlt"))
}

/// Alle Spielarten `<id>-1`, `-2` …
fn family(art: &Painted, id: &str) -> Result<Vec<Clip>, String> {
    let l: Vec<Clip> = (1..).map_while(|i| art.still(&format!("{id}-{i}"))).collect();
    if l.is_empty() {
        return Err(format!("{id}-1 fehlt"));
    }
    Ok(l)
}

impl Drawn {
    fn find(row: &Row, art: &Painted) -> Result<Drawn, String> {
        let clips = match (row.piece.as_str(), row.family.as_str()) {
            ("", "") => Vec::new(),
            ("", f) => family(art, f)?,
            (p, _) => vec![one(art, p)?],
        };
        let second = match row.kind {
            Kind::Lone => (1..=clips.len())
                .map(|i| one(art, &format!("{}-{i}-stamm", row.family)))
                .collect::<Result<_, _>>()?,
            Kind::Stem if !row.roots.is_empty() => family(art, &row.roots)?,
            // Holz einer Streuung hat nur, wer es malt (Kiefern in Britannien, B-1417)
            Kind::Scatter if !row.family.is_empty() => (1..=clips.len())
                .map_while(|i| art.still(&format!("{}-{i}-stamm", row.family)))
                .collect(),
            _ => Vec::new(),
        };
        let also = row
            .also
            .as_ref()
            .map(|a| {
                // Das zweite Stück fährt mit dem ersten (Welle der Glut)
                let (kind, scroll) = (row.kind, row.scroll);
                Drawn::find(
                    &Row {
                        kind,
                        scroll,
                        ..(**a).clone()
                    },
                    art,
                )
                .map(Box::new)
            })
            .transpose()?;
        let reach = |c: &Clip| c.foot.0.max(c.w - c.foot.0) * UNIT / c.density;
        let wide = clips.iter().chain(also.iter().flat_map(|a| &a.clips)).map(reach);
        let lamp = row.lamp.map_or(0.0, |l| l.radius);
        let group = row.group.map_or(0.0, |g| g.count as f32 * g.spread.1);
        let auto = wide.fold(lamp, f32::max) * row.size.1.max(1.0) + group + SLACK;
        Ok(Drawn {
            row: row.clone(),
            clips,
            second,
            also,
            margin: row.margin.unwrap_or(auto),
        })
    }
}

/// Alle Zeilen einer Ebene mit Bildern, Folge wie in der Datei.
#[derive(Clone, Debug)]
pub struct Pieces {
    pub far: Vec<Drawn>,
    pub mid: Vec<Drawn>,
    pub near: Vec<Drawn>,
    pub path: Vec<Drawn>,
    pub over: Vec<Drawn>,
    /// Grund unter klarem Wasser.
    pub under: Vec<Drawn>,
    pub ground: Vec<Drawn>,
    pub front: Vec<Drawn>,
    pub lamps: Vec<Drawn>,
    /// `places.lava`: erste Zeile der Streifen auf dem Weg, zweite am Ufer; leer ohne Lava.
    pub lava: Vec<Drawn>,
    /// Alle anderen Orte je Chunk-Art; Arten ohne Zeilen fehlen.
    pub places: Vec<Site>,
    /// Wahrzeichen der Spielebene, jedes ein Ort.
    pub landmarks: Vec<Site>,
    pub water: Clip,
}

impl Pieces {
    /// Schlägt alle Stücke nach; fehlt eines, nennt der Fehler seinen Namen.
    pub fn find(table: &Table, art: &Painted) -> Result<Pieces, String> {
        let list = |l: &[Row]| l.iter().map(|r| Drawn::find(r, art)).collect::<Result<Vec<_>, _>>();
        let r = &table.rows;
        let site = |(chunk, l): (&String, &Vec<Row>)| {
            let chunk = chunk.clone();
            Ok::<_, String>(Site { chunk, rows: list(l)? })
        };
        let own = table.places.iter().filter(|(k, l)| *k != LAVA && !l.is_empty());
        Ok(Pieces {
            far: list(&r.far)?,
            mid: list(&r.mid)?,
            near: list(&r.near)?,
            path: list(&r.path)?,
            over: list(&r.over)?,
            under: list(&r.under)?,
            ground: list(&r.ground)?,
            front: list(&r.front)?,
            lamps: list(&r.lamps)?,
            lava: list(table.places.get(LAVA).map_or(&[], Vec::as_slice))?,
            places: own.map(site).collect::<Result<_, _>>()?,
            landmarks: table.landmarks.iter().map(site).collect::<Result<_, _>>()?,
            water: one(art, &table.water)?,
        })
    }

    /// Alle Zeilen, die Punktlichter tragen können.
    pub fn lit(&self) -> impl Iterator<Item = &Drawn> {
        [&self.mid, &self.near, &self.path, &self.over, &self.ground, &self.lamps]
            .into_iter()
            .flatten()
            .filter(|d| d.row.lamp.is_some())
    }
}
