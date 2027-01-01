//! Die Intros der Welten (B-1572), je Welt ein Drehbuch. Wege und Stellen hängen an Burg, Bauten, Tor und Portal der Insel,
//! nie an festen Koordinaten; `props` hält die Handgriffe, die nur sie brauchen.

mod britannien;
mod nil;
mod props;
mod sengoku;
mod standard;

use super::shots::Shot;

/// Was eine Welt für ihr Intro braucht.
pub struct Tale {
    pub world: &'static str,
    /// Reittier des Königs (`data/mounts.json`), leer = das Pferd
    pub mount: &'static str,
    pub script: &'static [Shot],
}

pub static TALES: [Tale; 4] = [
    Tale {
        world: "standard",
        mount: "",
        script: standard::SHOTS,
    },
    Tale {
        world: "nil",
        mount: "camel",
        script: nil::SHOTS,
    },
    Tale {
        world: "sengoku",
        mount: "sengokuHorse",
        script: sengoku::SHOTS,
    },
    Tale {
        world: "britannien",
        mount: "unicorn",
        script: britannien::SHOTS,
    },
];

/// Das Intro der Welt `id`; `None`: Sie hat kein eigenes.
pub fn of(id: &str) -> Option<&'static Tale> {
    TALES.iter().find(|t| t.world == id)
}
