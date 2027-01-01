//! Zeichenliste des Reittier-Gatters (RU62.9, B-1000): das Gatter mit dem Welt-Reittier, solange mindestens
//! ein gesteuerter Monarch das Tier noch nicht hat, sonst leer. Wer hier getauscht hat, sieht in seiner Bildhälfte das Tier,
//! das er zurückgelassen hat (B-1579). Das Spiel zeichnet nur: Ort, Preis und Tier kommen aus
//! `World::mount_gate` (Sim, RU62.8), der Besitz aus `Player::mount`. Das Tier steht als Bild (Animation `schritt` des
//! Reittier-Sheets, B-1325).

use std::collections::BTreeMap;
use std::sync::{Mutex, OnceLock};

use k3c_data::Source;
use k3c_sim::state::World;

use super::buildings::Look;
use super::nature::object;
use super::plan::{Planner, visible};
use crate::view::cell::Camera;

/// Animation des Reittiers am Gatter.
const MOUNT_ANIM: &str = "schritt";

/// Ein Tier ohne Eintrag; es fällt als fehlendes Blatt auf.
const NO_MOUNT: Look = Look::new("reittiere/unbekannt", MOUNT_ANIM);

/// Das Bild des Welt-Reittiers `mount` (Katalog-ID, z. B. `camel`) laut `data/paper.json › reittiere`; `None` ohne Eintrag.
pub fn mount_look(mount: &str) -> Option<Look> {
    static LOOKS: OnceLock<Mutex<BTreeMap<String, Option<Look>>>> = OnceLock::new();
    let mut map = LOOKS
        .get_or_init(|| Mutex::new(BTreeMap::new()))
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    if let Some(l) = map.get(mount) {
        return *l;
    }
    let look = Source::from_env()
        .read("paper.json")
        .ok()
        .and_then(|raw| k3c_data::paper::load(&raw).ok())
        .and_then(|p| p.reittiere.get(mount).cloned())
        .map(|id| {
            let asset: &'static str = Box::leak(format!("reittiere/{id}").into_boxed_str());
            Look::new(asset, MOUNT_ANIM)
        });
    map.insert(mount.to_string(), look);
    look
}

/// Das Bild eines Tiers im Gatter; ohne ID das Standard-Pferd.
pub fn steed_look(mount: &str) -> Look {
    mount_look(if mount.is_empty() { "horse" } else { mount }).unwrap_or(NO_MOUNT)
}

/// `gate_open`: Hat noch ein gesteuerter Monarch das Welt-Reittier nicht? Ohne Monarchen (Menü, Vorschau) gilt es als offen.
pub fn gate_open(w: &World, mount: &str) -> bool {
    w.players.is_empty() || w.players.iter().any(|p| p.mount != mount)
}

impl Planner {
    /// `mount_gate`: Gatter und Tier, den Preis nennt sein Schild (`signs_gate.rs`). Ohne Gatter im Zustand (Welt ohne Welt-Reittier, Unterwelt) nichts.
    pub fn mount_gate(&mut self, w: &World, k: &Camera) {
        let Some(g) = w.mount_gate.as_ref() else {
            return;
        };
        if !visible(k, g.x, 3.0) {
            return;
        }
        self.piece(object("gatter"), g.x, 0.0, 0);
        let king = self.viewer.and_then(|i| w.players.get(i));
        let mount = match king.and_then(|p| g.left.get(&p.index)) {
            Some(left) => left,
            None if gate_open(w, &g.mount) => &g.mount,
            None => return,
        };
        self.piece(steed_look(mount), g.x, 0.0, 0);
    }
}
