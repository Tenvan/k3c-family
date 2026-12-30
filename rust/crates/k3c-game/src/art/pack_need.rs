//! Was ein Ebenen-Paket ausmacht: die verlangte Ebene, wer ihre Stücke kennt und was immer geladen bleibt.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use super::pack_river::River;
use super::painted::Painted;
use super::painted_files::Files;
use super::riders::on_demand;

/// Gruppen, die jede Ebene braucht; Quellgruppen aus `data/painted-packs.json` gehören stattdessen ihren Ebenen.
const SHARED_GROUPS: [&str; 8] = [
    "anzeige/",
    "effekte/",
    "figuren/",
    "gebaeude-paper/",
    "icons/",
    "objekte/",
    "truppen/",
    "zauber/",
];
/// Gemeinsame Landschaftsstücke; mit Bindestrich am Ende alle Spielarten.
const SHARED_PIECES: [&str; 5] = [
    "landschaft/himmel-striche",
    "landschaft/jungbaum-",
    "landschaft/nebel",
    "landschaft/schatten",
    "landschaft/wasser-striche",
];

/// So beginnen die Blätter der Gebiete der Endbosse; ein kaputtes kostet nur das Gebiet, nicht die Ebene.
pub(super) const GROUND: &str = "bossplatz/";

/// Der Bau in der tiefsten Stufe der Insel.
#[derive(Clone, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub enum Lair {
    #[default]
    None,
    /// Kennung des Endbosses
    Boss(String),
    /// Es gibt einen Bau, der Boss ist noch nicht bekannt: der übliche der Tiefe.
    Usual,
    /// Der übliche Boss der Tiefe ohne seinen Bau (Startfilm: Er steht in einer Lichtung abseits davon).
    Guest,
}

/// Eine Ebene, wie die Insel sie braucht.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Need {
    pub level: String,
    pub lair: Lair,
    /// Welt-Skins (Basis → Ersatz)
    pub skins: Rc<BTreeMap<String, String>>,
    /// Welt der laufenden Insel (`data/worlds`): ihr Reittier und ihre eigenen Stücke
    pub world: Option<Rc<str>>,
}

/// Weiß, was zu einer Ebene gehört.
pub trait Book {
    /// Alle Stücke der Ebene außer den gemeinsamen als `gruppe/id`; mit Bindestrich am Ende alle, die so beginnen. Stücke, die
    /// es nicht gibt, überspringt das Laden; dass keines fehlt, prüft der Start (`complete.rs`).
    fn pieces(&self, need: &Need) -> Result<Vec<String>, String>;
    /// Die Stücke mit und ohne eigenen Fluss; `None`, wenn die Ebene keinen hat.
    fn river(&self, _need: &Need) -> Option<River> {
        None
    }
    /// Prüft das geladene Paket; der Fehler nennt, was fehlt.
    fn check(&self, need: &Need, art: &Painted) -> Result<(), String>;
}

/// Wie weit das Paket einer Ebene ist.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Pack {
    /// nicht verlangt
    Absent,
    Loading,
    Ready,
    /// ihre Tabelle oder Landschaft ist kaputt: Das Spiel meldet den Grund ([`Packs::fault`](super::packs::Packs::fault))
    Broken,
}

/// Die gemeinsamen Stücke unter allen vorhandenen; Reiter, Begleiter und Zauber kommen mit ihren Spielern, was eine Welt durch ein eigenes Bild
/// ersetzt, mit der Ebene.
pub(crate) fn shared(files: &Files) -> BTreeSet<String> {
    let mut out = files.matching(&SHARED_PIECES.map(String::from));
    let group = |id: &&str| SHARED_GROUPS.iter().any(|g| id.starts_with(g));
    out.extend(files.ids().filter(group).map(String::from));
    let bound = &files.world_bound() | &files.dressed();
    out.retain(|id| {
        files.homes(id).is_none() && !bound.contains(id) && !on_demand(id) && files.stands_for(id).is_none()
    });
    out
}
