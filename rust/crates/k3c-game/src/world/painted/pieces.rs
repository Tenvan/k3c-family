//! Stücke der Landschaft (`gemalt/landschaft`, gemalt von `tools/paint/assets/landscape`), beim ersten Bild nachgeschlagen.

use crate::art::{Clip, Painted};

/// Baum im Freien: Laub samt Stamm und das helle Holz darüber.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Broadleaf {
    pub leaf: Clip,
    pub wood: Clip,
}

/// Alle Stücke der Landschaft.
#[derive(Clone, Debug)]
pub struct Pieces {
    pub sky: Clip,
    pub water: Clip,
    pub fog: Clip,
    pub stars: Clip,
    pub moon: Clip,
    /// Berge fern und nah, Wald fern und nah.
    pub ranges: [Clip; 4],
    pub castle: Clip,
    pub grove: Clip,
    pub meadow: Clip,
    pub bank: Clip,
    pub sward: Clip,
    pub flowers: Clip,
    pub blossoms: Clip,
    pub clouds: Vec<Clip>,
    pub deep: Vec<Clip>,
    pub mid: Vec<Clip>,
    pub front: Vec<Clip>,
    pub crowns: Vec<Clip>,
    pub deep_crowns: Vec<Clip>,
    pub broadleaf: Vec<Broadleaf>,
    pub firs: Vec<Clip>,
    pub bushes: Vec<Clip>,
    pub ferns: Vec<Clip>,
    pub roots: Vec<Clip>,
    pub tufts: Vec<Clip>,
    pub reeds: Vec<Clip>,
    pub near_reeds: Vec<Clip>,
    pub boughs: Vec<Clip>,
}

impl Pieces {
    /// Schlägt alle Stücke nach; fehlt eines, nennt der Fehler seinen Namen.
    pub fn find(art: &Painted) -> Result<Pieces, String> {
        let still = |id: &str| art.still(&format!("landschaft/{id}"));
        let one = |id: &str| still(id).ok_or_else(|| format!("landschaft/{id} fehlt"));
        let some = |id: &str| {
            let l: Vec<Clip> = (1..).map_while(|i| still(&format!("{id}-{i}"))).collect();
            if l.is_empty() {
                Err(format!("landschaft/{id}-1 fehlt"))
            } else {
                Ok(l)
            }
        };
        let broadleaf = some("laubbaum")?
            .into_iter()
            .zip(1..)
            .map(|(leaf, i)| {
                Ok(Broadleaf {
                    leaf,
                    wood: one(&format!("laubbaum-{i}-stamm"))?,
                })
            })
            .collect::<Result<Vec<_>, String>>()?;
        Ok(Pieces {
            sky: one("himmel-striche")?,
            water: one("wasser-striche")?,
            fog: one("nebel")?,
            stars: one("sterne")?,
            moon: one("mond")?,
            ranges: [
                one("berge-fern")?,
                one("berge-nah")?,
                one("wald-fern")?,
                one("wald-nah")?,
            ],
            castle: one("burg")?,
            grove: one("burg-hain")?,
            meadow: one("wiese")?,
            bank: one("ufer")?,
            sward: one("grasnarbe")?,
            flowers: one("blumen")?,
            blossoms: one("blumen-blueten")?,
            clouds: some("wolke")?,
            deep: some("stamm-tief")?,
            mid: some("stamm-mitte")?,
            front: some("stamm-vorn")?,
            crowns: some("krone")?,
            deep_crowns: some("krone-tief")?,
            broadleaf,
            firs: some("tanne")?,
            bushes: some("busch")?,
            ferns: some("farn")?,
            roots: some("fussgras")?,
            tufts: some("bueschel")?,
            reeds: some("schilf")?,
            near_reeds: some("vorn-schilf")?,
            boughs: some("vorn-ast")?,
        })
    }
}
