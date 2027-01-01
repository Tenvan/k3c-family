//! Händler und seine zwei Stände (HB1.2, B-1187): Der Händler steht nur, solange die Sim ihn führt (`w.merchant`),
//! mit Kauf-Stand (Gold gegen Material) und Verkauf-Stand (Material gegen Gold) an den Orten der Sim (`merchant_x`).
//! Über jedem Stand steht das Icon seines Materials, über dem Händler sein Lebensbalken, wenn er verletzt ist.

use k3c_sim::merchant::merchant_x;
use k3c_sim::state::World;
use k3c_sim::world::values_room::values;

use super::buildings::Look;
use super::data::resource_name;
use super::plan::{GOLD, HP_GREEN, Item, Planner, Shape, px, visible};
use super::plan_cost::resource_icon;
use crate::view::cell::Camera;

/// Höhe des Material-Zeichens und des Lebensbalkens an einem Stand (px).
const SIGN_UP: f64 = 88.0;
const BAR_UP: f64 = 122.0;

impl Planner {
    /// `merchant`: beide Stände und der Händler dazwischen, wenn er anwesend ist.
    pub fn merchant(&mut self, w: &World, k: &Camera) {
        let Some(m) = &w.merchant else {
            return;
        };
        for side in ["buy", "sell"] {
            let x = merchant_x(w, side);
            if !visible(k, x, 3.0) {
                continue;
            }
            let stand = if side == "buy" {
                "objekte/haendlerstand-kauf"
            } else {
                "objekte/haendlerstand-verkauf"
            };
            self.piece(Look::new(stand, "idle"), x, 0.0, 0);
            // B-1552: was man hier abgibt und bekommt, unter dem Stand vor dem Monarchen
            if side == "sell" && self.king_before(x, 3.0) {
                let lang = self.lang;
                let deal = values(w).economy.merchant.clone();
                let text = format!(
                    "{} {} {}, {} {} {}",
                    lang.say("Gibt"),
                    deal.material,
                    resource_name(lang, &m.resource).unwrap_or_default(),
                    lang.say("bringt"),
                    deal.gold,
                    lang.say("Gold")
                );
                self.label_sized(x, -1.3, &text, GOLD, 0.5);
            }
            let icon = Look::new(resource_icon(&m.resource), "idle");
            if self.size(icon).is_some() {
                // das Zeichen hängt am Stand, hinter dem König davor
                self.body.push(Item {
                    shape: Shape::Sprite,
                    look: icon,
                    x,
                    y: px(SIGN_UP),
                    w: 0.7,
                    ..Default::default()
                });
            } else {
                self.lack(icon);
            }
            if side == "buy" {
                self.piece(Look::new("truppen/haendler", "idle"), x - 1.9, 0.0, 0);
            }
            if side == "buy" && m.hp < m.max_hp && m.max_hp > 0.0 {
                self.bar(x, px(BAR_UP), px(60.0), m.hp / m.max_hp, HP_GREEN);
            }
        }
    }
}
