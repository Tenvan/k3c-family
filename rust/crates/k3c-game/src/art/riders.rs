//! Reiter je Spielerfarbe: Das Blatt eines Reiters trägt jede Bewegung in zwei Farben, die sich Normalen und Glut teilen. Beim
//! Lesen zerfällt es darum in drei Stücke: `figuren/monarch` mit Licht, Krone und Merkpunkten, `figuren/monarch@spieler1` und
//! `figuren/monarch@spieler2` mit je einer Farbe. Geladen wird nur, was jemand reitet; [`joined`] setzt daraus wieder ein Stück
//! zusammen, wie es die Figuren kennen.

use std::collections::BTreeMap;
use std::rc::Rc;
use std::sync::Arc;

use super::painted::Piece;
use super::painted_files::{Job, Part};

/// So beginnen die Kennungen aller Reiter; keiner ist gemeinsam, jeder kommt mit seinem Spieler.
pub(super) const RIDERS: &str = "figuren/monarch";
/// Das übliche Pferd.
pub const HORSE: &str = "figuren/monarch";
const BLACK: &str = "figuren/monarch-rappe";
const CAMEL: &str = "figuren/monarch-kamel";
/// Alle Reiterblätter.
pub const SHEETS: [&str; 3] = [HORSE, BLACK, CAMEL];
const FIRST: &str = "@spieler1";
const SECOND: &str = "@spieler2";

/// Ein Reiterblatt in der Farbe eines Spielers.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Rider {
    pub sheet: &'static str,
    /// Farbe des zweiten Spielers
    pub second: bool,
}

/// Beide Farben auf dem üblichen Pferd: Menü, Startfilm und wer noch nicht mitspielt.
pub const HOME: [Rider; 2] = [
    Rider {
        sheet: HORSE,
        second: false,
    },
    Rider {
        sheet: HORSE,
        second: true,
    },
];

/// Gemaltes Reiterblatt zum Welt-Reittier `mount` (Katalog-ID aus data/mounts.json); `None`: keines, es bleibt beim Rig.
pub fn rider_sheet(mount: &str) -> Option<&'static str> {
    match mount {
        "sengokuHorse" => Some(BLACK),
        "camel" => Some(CAMEL),
        _ => None,
    }
}

impl Rider {
    /// Kennungen von Licht und Farbe.
    pub fn ids(self) -> [String; 2] {
        [self.sheet.to_string(), format!("{}{}", self.sheet, color(self.second))]
    }
}

/// Kennungen der beiden Farben eines Reiterblatts.
pub(super) fn colors(sheet: &str) -> [String; 2] {
    [false, true].map(|second| format!("{sheet}{}", color(second)))
}

fn color(second: bool) -> &'static str {
    if second { SECOND } else { FIRST }
}

/// Ob die Farbe des Spielers unter den Stücken liegt.
pub(super) fn has(pieces: &BTreeMap<String, Rc<Piece>>, sheet: &str, second: bool) -> bool {
    use std::ops::Bound::{Included, Unbounded};
    let family = pieces.range::<str, _>((Included(sheet), Unbounded));
    family
        .take_while(|(id, _)| id.starts_with(sheet))
        .any(|(id, _)| id.strip_prefix(sheet) == Some(color(second)))
}

/// Das Stück mit dem Licht zu einer Farbe; `None`, wenn `id` keine Farbe ist.
pub(super) fn light_of(id: &str) -> Option<&str> {
    id.split_once('@').map(|(light, _)| light)
}

/// Zerlegt die Bewegungen eines Reiters; alles andere bleibt ein Stück.
pub(super) fn split(id: &str, jobs: Vec<Job>) -> Vec<(String, Vec<Arc<Job>>)> {
    let twins: Vec<String> = jobs.iter().filter_map(|j| j.shares().map(String::from)).collect();
    if !id.starts_with(RIDERS) || twins.is_empty() {
        return vec![(id.to_string(), jobs.into_iter().map(Arc::new).collect())];
    }
    let (mut light, mut first, mut second) = (Vec::new(), Vec::new(), Vec::new());
    for job in jobs {
        if job.anim.ends_with(SECOND) {
            second.push(Arc::new(job.part(format!("{id}{SECOND}"), Part::Color)));
        } else if twins.contains(&job.anim) {
            first.push(Arc::new(job.part(format!("{id}{FIRST}"), Part::Color)));
            light.push(Arc::new(job.part(id.to_string(), Part::Light)));
        } else {
            light.push(Arc::new(job));
        }
    }
    vec![
        (id.to_string(), light),
        (format!("{id}{FIRST}"), first),
        (format!("{id}{SECOND}"), second),
    ]
}

/// Die Stücke für die Figuren: Jeder Reiter trägt die Bewegungen der geladenen Farben. Fehlt die erste, stehen ihre Namen für
/// die zweite: Dauer und Raster sind gleich, und ob eine Farbe wirklich liegt, sagt [`has`].
pub(super) fn joined(pieces: &BTreeMap<String, Rc<Piece>>) -> BTreeMap<String, Rc<Piece>> {
    let mut out = pieces.clone();
    for (id, piece) in pieces {
        let Some(whole) = light_of(id).and_then(|light| out.get_mut(light)) else {
            continue;
        };
        let whole = Rc::make_mut(whole);
        for (anim, clip) in &piece.clips {
            whole.clips.insert(anim.clone(), *clip);
            if let Some(base) = anim.strip_suffix(SECOND) {
                whole.clips.entry(base.to_string()).or_insert(*clip);
            }
        }
        let own = |(k, v): (&String, &_)| (k.clone(), Clone::clone(v));
        whole.points.extend(piece.points.iter().map(own));
        whole.hits.extend(piece.hits.iter().map(|(k, v)| (k.clone(), *v)));
    }
    out
}
