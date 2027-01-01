//! Bau-Regeln der Gebäude (Port von `engine/sim/building_*.go`): Kaserne, Heilplatz, Vorposten, Plantage, Reparatur,
//! Ruinen, Zaubertum, Taverne, Elite, Rüstung und die besonderen Bauten je Welt (`special.rs`, B-1418). Go hat keine `building.go`; dieses Modul sammelt nur die Dateien.

pub mod barracks;
pub mod drum_tower;
pub mod healer;
pub mod king_sword;
pub mod nile_gauge;
pub mod outpost;
pub mod plantation;
pub mod repair;
pub mod round_table;
pub mod rubble;
pub mod ruin;
pub mod special;
pub mod spell_tower;
pub mod sphinx;
pub mod sun_temple;
pub mod tavern;
pub mod tea_house;
pub mod upgrades;
pub mod wizard_tower;

#[cfg(test)]
pub(crate) mod testutil;

#[cfg(test)]
mod barracks_tests;
#[cfg(test)]
mod healer_tests;
#[cfg(test)]
mod outpost_tests;
#[cfg(test)]
mod plantation_tests;
#[cfg(test)]
mod repair_tests;
#[cfg(test)]
mod ruin_save_tests;
#[cfg(test)]
mod ruin_tests;
#[cfg(test)]
mod special_drum_tests;
#[cfg(test)]
mod special_place_tests;
#[cfg(test)]
mod special_save_tests;
#[cfg(test)]
mod special_tests;
#[cfg(test)]
mod special_wave_tests;
#[cfg(test)]
mod spell_tower_tests;
#[cfg(test)]
mod tavern_tests;
#[cfg(test)]
mod upgrades_craft_tests;
#[cfg(test)]
mod upgrades_sites_tests;
#[cfg(test)]
mod upgrades_tests;
