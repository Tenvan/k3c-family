//! Was die Schleife über die Ebenen der Stufen wissen muss: ihre Welt-Skins und was zum gemalten Paket einer Ebene gehört
//! (`planner`).

#[path = "levels_painted.rs"]
pub mod planner;

use std::collections::BTreeMap;

use crate::view::frame::Stage;

/// Die Welt-Skins der Stufen (alle Stufen eines Raums liegen in derselben Welt: die der ersten mit Wertesatz); ohne
/// Allokation.
pub fn stage_skins(stages: &[Stage]) -> &BTreeMap<String, String> {
    static EMPTY: BTreeMap<String, String> = BTreeMap::new();
    stages
        .iter()
        .find_map(|st| st.world.as_deref().and_then(|w| w.vals.as_ref()))
        .map_or(&EMPTY, |v| &v.skins)
}

#[cfg(test)]
#[path = "levels_tests.rs"]
pub mod levels_tests;

#[cfg(test)]
#[path = "skins_worlds_tests.rs"]
mod skins_worlds_tests;
