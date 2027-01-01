//! Kleid der Welten (B-1417): Eine Welt zeigt eigene Bilder an der Stelle der gemeinsamen, etwa ihre Burg statt der des
//! Königswalds. Im Paket liegt nur eines von beiden, unter dem gemeinsamen Namen: Wer zeichnet, fragt immer nach
//! `gebaeude-paper/burg`. Welcher Ordner für welchen steht, sagt `data/painted-packs.json › dress`; fehlt dort ein Bild oder ist
//! es kaputt, lädt das gemeinsame.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use super::painted::Piece;
use super::painted_files::Files;
use super::riders::on_demand;

/// Von der Landschaft liegen nur die Jungbäume in jeder Ebene (`pack_need.rs`); alles andere nennt die Ebene, die es zeichnet.
const LANDSCAPE: &str = "landschaft/";
const SAPLINGS: &str = "landschaft/jungbaum-";

impl Files {
    /// Das eigene Bild der Welt für das gemeinsame Stück `id`; `None` ohne eines, das sich lesen lässt.
    fn own_look(&self, id: &str, world: &str) -> Option<String> {
        let table = self.homes.dress.get(world)?;
        let own = |(base, own): (&String, &String)| Some(format!("{own}{}", id.strip_prefix(base.as_str())?));
        table.iter().filter_map(own).find(|own| self.jobs(own).is_ok())
    }

    /// Das gemeinsame Stück, an dessen Stelle eine Welt das Bild `id` zeigt.
    pub(crate) fn stands_for(&self, id: &str) -> Option<String> {
        let mut all = self.homes.dress.values().flatten();
        all.find_map(|(base, own)| Some(format!("{base}{}", id.strip_prefix(own.as_str())?)))
    }

    /// Die sonst gemeinsamen Stücke, die irgendeine Welt ersetzt: Sie kommen mit der Ebene, damit nie beide Fassungen liegen.
    /// Monarchen kommen stattdessen mit ihrem Spieler. Dabei sind auch Namen, für die es nur das eigene Bild einer Welt gibt; [`Files::dress`] streicht sie in den anderen.
    pub(crate) fn dressed(&self) -> BTreeSet<String> {
        let bases = self.ids().filter_map(|id| self.stands_for(id));
        let common = |id: &String| {
            let land = id.starts_with(LANDSCAPE) && !id.starts_with(SAPLINGS);
            !land && self.homes(id).is_none() && !on_demand(id)
        };
        bases.filter(common).collect()
    }

    /// Was davon mit der Ebene `level` kommt.
    #[cfg(test)]
    pub(crate) fn dressed_in(&self, level: &str) -> BTreeSet<String> {
        self.dressed()
            .into_iter()
            .filter(|id| self.homes.lives_in(id, level))
            .collect()
    }

    fn exists(&self, id: &String) -> bool {
        !self.matching(std::slice::from_ref(id)).is_empty()
    }

    /// Tauscht jedes Stück gegen das eigene der Welt; was kaputt ist (`lost`), weicht dem gemeinsamen oder fällt weg, ebenso ein
    /// Name, zu dem es kein gemeinsames Bild gibt.
    pub(crate) fn dress(
        &self,
        ids: &BTreeSet<String>,
        world: Option<&str>,
        lost: &BTreeSet<String>,
    ) -> BTreeSet<String> {
        let look = |id: &String| {
            let own = world.and_then(|w| self.own_look(id, w));
            let own = own.filter(|own| !lost.contains(own));
            own.or_else(|| Some(id.clone()).filter(|id| !lost.contains(id) && self.exists(id)))
        };
        ids.iter().filter_map(look).collect()
    }

    /// Die geladenen Stücke unter den Namen, nach denen das Spiel fragt.
    pub(super) fn named(&self, pieces: &BTreeMap<String, Rc<Piece>>) -> BTreeMap<String, Rc<Piece>> {
        let name = |id: &String| self.stands_for(id).unwrap_or_else(|| id.clone());
        pieces.iter().map(|(id, p)| (name(id), Rc::clone(p))).collect()
    }
}

#[cfg(test)]
#[path = "pack_dress_tests.rs"]
mod pack_dress_tests;
