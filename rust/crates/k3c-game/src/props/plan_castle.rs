//! Zeichenliste, Teil 2: die Burg (`castle`, `castle_sign`).

use k3c_sim::state::World;

use super::buildings::{HUB_SCAFFOLD, hub_look_of};
use super::data::materials;
use super::listen::StageInfo;
use super::plan::{GOLD, HP_GREEN, Planner, px, visible};
use super::plan_board::{Kind, UNDER_BOARD};
use super::plan_cost::{Offer, price_clr};
use super::sites::{
    TextKey, TextWhat, WaitReason, covers_arr, hub_material, hub_title, missing_arr, offers_hub_upgrade, res_list,
    wait_of, wait_text,
};
use crate::view::cell::Camera;

impl Planner {
    /// `castle`: Look der Wachstumsreihe, Gerüst davor, Schmuck der Ausbauschritte; Balken und Ausbau-Schild darüber.
    pub fn castle(&mut self, w: &World, info: Option<&StageInfo>, k: &Camera) {
        let x = w.castle.x;
        // B-1469: vor der Gründung steht nur das Bauschild
        if w.unfounded || !visible(k, x, 6.0) {
            return;
        }
        let (lv, step) = (w.hub_level.max(1), w.hub_step.max(1));
        let state = info.map_or("", |i| i.hub.state.as_str());
        let hl = hub_look_of(lv, step, state);
        self.piece(hl.main, x, 0.0, 0);
        if hl.scaffold {
            self.piece(HUB_SCAFFOLD, x, 0.0, 0);
        }
        self.piece(hl.overlay, x, 0.0, 0);
        let c = &w.castle;
        if c.max_hp > 0.0 && c.hp < c.max_hp {
            self.bar(x, UNDER_BOARD, px(240.0), c.hp / c.max_hp, HP_GREEN);
        }
        let from = self.top.len();
        if let Some(info) = info {
            self.castle_sign(w, info, x);
        }
        // B-1546: Ohne Ausbau-Schild (auch in der letzten Stufe) nennt die Burg vor dem Monarchen ihren Namen
        if self.top.len() == from
            && let Some((full, _)) = self.size(hl.main)
            && self.king_before(x, full)
        {
            self.sized_board(x, Kind::Name, castle_name(lv), GOLD);
        }
    }

    /// `castle_sign`: läuft der Ausbau, der Wartegrund; sonst am nächsten Preisschild das Angebot (B-591).
    pub fn castle_sign(&mut self, w: &World, info: &StageInfo, x: f64) {
        let hub = &info.hub;
        if !hub.has {
            return;
        }
        let r = wait_of(&hub.state, info.danger);
        if r != WaitReason::None {
            let mut need = hub.material;
            let m = missing_arr(hub.material, info.stock);
            if hub.state == "waitingNextIsland" && bits_arr(m) != 0 {
                need = m; // Material-Tor: nur nennen, was fehlt (sonst alle)
            }
            let mut key = TextKey::new(TextWhat::HubStatus);
            key.state.clone_from(&hub.state);
            key.n = info.hub_level * 10_000 + info.hub_step * 100 + hub.steps;
            key.m = i64::from(r as u8) * 100 + bits_arr(need);
            let mut texts = std::mem::take(&mut self.texts);
            let text = texts.get_or_insert_with(key, || {
                format!(
                    "{}: {}",
                    castle_title(info.hub_level, info.hub_step, hub.steps),
                    wait_text(r, &hub.state, &res_list(&hub_material(need)))
                )
            });
            let cost = hub_material(if bits_arr(m) == 0 { need } else { m });
            self.wait_board(x, r, text, materials(&cost).first().copied().unwrap_or(""));
            self.texts = texts;
            return;
        }
        if !self.tagged(w.castle.id) || !offers_hub_upgrade(hub.has, &hub.state, hub.gold, hub.paid) {
            return;
        }
        let mut key = TextKey::new(TextWhat::HubPrice);
        key.n = info.hub_step * 100 + hub.steps;
        key.m = info.hub_level;
        let mut texts = std::mem::take(&mut self.texts);
        let text = texts.get_or_insert_with(key, || castle_title(info.hub_level, info.hub_step, hub.steps));
        let cost = hub_material(hub.material);
        let offer = Offer {
            coins: (hub.gold, hub.paid),
            name: text,
            cost: &cost,
            clr: price_clr(covers_arr(info.stock, hub.material)),
            ware: "",
        };
        self.offer(x, &offer);
        self.texts = texts;
    }
}

/// Name der Burg je Hub-Stufe, nach dem Material, mit dem sie steht (B-1546).
fn castle_name(level: i64) -> &'static str {
    ["Holzburg", "Steinburg", "Kupferburg", "Eisenburg", "Kristallburg"][level.clamp(1, 5) as usize - 1]
}

/// Titel des Ausbaus: „Steinburg 1/3“.
fn castle_title(level: i64, step: i64, steps: i64) -> String {
    let name = castle_name(level);
    match hub_title(step, steps) {
        t if steps > 0 && step > 0 => format!("{name} {t}"),
        _ => format!("{name} ausbauen"),
    }
}

/// `bits_arr` kennzeichnet, welche Materialien eine Liste nennt (Schlüssel der Texte).
pub fn bits_arr(c: [i64; 5]) -> i64 {
    let mut n = 0;
    for (i, v) in c.iter().enumerate() {
        if *v > 0 {
            n |= 1 << i;
        }
    }
    n
}
