//! Zeichenliste des Reittier-Gatters (RU62.9, B-1000): das Gatter mit dem Welt-Reittier und dem Preis, solange mindestens
//! ein gesteuerter Monarch das Tier noch nicht hat, sonst leer. Das Spiel zeichnet nur: Ort, Preis und Tier kommen aus
//! `World::mount_gate` (Sim, RU62.8), der Besitz aus `Player::mount`. Das Tier steht als Bild (Animation `schritt` des
//! Reittier-Sheets, B-1325); fehlt das Sheet, bleibt der Platzhalter (Körper, Kopf).

use std::collections::BTreeMap;
use std::sync::{Mutex, OnceLock};

use k3c_data::Source;
use k3c_sim::state::World;

use super::buildings::Look;
use super::nature::object;
use super::plan::{GOLD, Planner, px, visible};
use super::plan_cost::Offer;
use crate::view::cell::Camera;

/// Farbe des Platzhalter-Tiers (Körper) und Gatter-Fallback.
const BEAST_CLR: [u8; 4] = [139, 94, 60, 255];
const GATE_CLR: [u8; 4] = [120, 84, 52, 255];

/// Animation des Reittiers am Gatter.
const MOUNT_ANIM: &str = "schritt";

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

/// Die Sheets aller Welt-Reittiere des Katalogs (`mounts.json`), damit das Gatter sein Tier zeichnen kann (B-1325).
pub fn gate_mount_assets() -> &'static [String] {
    static A: OnceLock<Vec<String>> = OnceLock::new();
    A.get_or_init(|| {
        let Some(m) = Source::from_env()
            .read("mounts.json")
            .ok()
            .and_then(|raw| k3c_data::mounts::load(&raw).ok())
        else {
            return Vec::new();
        };
        let mut out: Vec<String> = m
            .mounts
            .iter()
            .filter_map(|entry| mount_look(&entry.id))
            .map(|l| l.asset.to_string())
            .collect();
        out.sort_unstable();
        out.dedup();
        out
    })
}

/// `gate_open`: Hat noch ein gesteuerter Monarch das Welt-Reittier nicht? Ohne Monarchen (Menü, Vorschau) gilt es als offen.
pub fn gate_open(w: &World, mount: &str) -> bool {
    w.players.is_empty() || w.players.iter().any(|p| p.mount != mount)
}

impl Planner {
    /// `mount_gate`: Gatter, Tier und Preis. Ohne Gatter im Zustand (Welt ohne Welt-Reittier, Unterwelt) nichts.
    pub fn mount_gate(&mut self, w: &World, k: &Camera) {
        let Some(g) = w.mount_gate.as_ref() else {
            return;
        };
        if !visible(k, g.x, 3.0) {
            return;
        }
        let look = object("gatter");
        let h = match self.size(look) {
            Some((_, h)) => {
                self.sprite(look, g.x, 0.0, 0);
                h
            }
            None => {
                Planner::rect(&mut self.body, g.x, 0.0, px(168.0), px(40.0), GATE_CLR);
                px(40.0)
            }
        };
        if !gate_open(w, &g.mount) {
            return;
        }
        if !mount_look(&g.mount).is_some_and(|l| self.sprite(l, g.x, 0.0, 0)) {
            Planner::rect(&mut self.body, g.x, px(8.0), px(70.0), px(34.0), BEAST_CLR);
            Planner::rect(&mut self.body, g.x + px(40.0), px(30.0), px(22.0), px(26.0), BEAST_CLR);
        }
        if self.gilded() {
            self.offer(g.x, &Offer::coins((g.price, 0), "Reittier", GOLD));
        } else {
            self.label(g.x, h + px(8.0), &g.price.to_string(), GOLD);
        }
    }
}
