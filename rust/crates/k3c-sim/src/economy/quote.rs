//! B-1472: Was eine Münze bezahlt, wo sonst keine Münzen stehen (Baum und Stein, Ausbildung, Schwert, Händler,
//! Einsiedlerhütte). Liest nur; Bauplätze, Burg und Kampf-Zahlstellen zeigen ihren Preis selbst.
use super::{PayTarget, find_pay_target, offer_target};
use crate::state::IslandRef;
use crate::state::{Player, World, WorldValues};
use crate::unit::professions::profession_of;
use crate::unit::warrior::sword_spot;
use crate::world::vein::gather_of;

/// Ein Preis über einem Ziel: Ort, Münzen (Summe, bezahlt) und was man damit kauft.
#[derive(Debug, Clone, PartialEq)]
pub struct Quote {
    pub x: f64,
    pub price: i64,
    pub paid: i64,
    pub what: QuoteKind,
}

#[derive(Debug, Clone, PartialEq)]
pub enum QuoteKind {
    Gather,
    Train(String),
    Sword,
    Buy,
    Hermit,
}

/// Der Preis, den der Monarch `p` an seinem Ort sehen soll; `None`, wenn dort schon Münzen stehen oder nichts nimmt.
pub fn hidden_quote(w: &World, v: &WorldValues, isl: Option<&IslandRef>, p: &Player) -> Option<Quote> {
    if let Some(q) = hut_quote(w, p) {
        return Some(q);
    }
    let quote = |x, price, paid, what| Some(Quote { x, price, paid, what });
    match find_pay_target(w, v, isl, p)? {
        PayTarget::Node(id) => {
            let n = w.nodes.iter().find(|n| n.id == id)?;
            let cost = gather_of(v, &n.kind)?.mark_cost;
            quote(n.x, cost, n.paid_gold, QuoteKind::Gather)
        }
        PayTarget::Offer { site, idx } => {
            let o = offer_target(w, v, site, idx)?;
            let cost = profession_of(&v.troops, o.kind())?.cost.gold;
            quote(o.x(w), cost, o.paid(w), QuoteKind::Train(o.kind().to_string()))
        }
        PayTarget::Sword(si) => {
            let cost = v.troops.get("warrior")?.cost.gold;
            quote(
                sword_spot(w, v, si)?,
                cost,
                w.sites.get(si)?.sword_paid_gold,
                QuoteKind::Sword,
            )
        }
        PayTarget::Merchant(side) if side == "buy" => {
            let paid = w.merchant.as_ref()?.buy_paid;
            let x = crate::merchant::merchant_x(w, &side);
            quote(x, v.economy.merchant.gold, paid, QuoteKind::Buy)
        }
        _ => None,
    }
}

/// Die Hütte des Einsiedlers nimmt den ganzen Preis auf einen Druck (`hermit/pay.rs`).
fn hut_quote(w: &World, p: &Player) -> Option<Quote> {
    let h = w.hermit.as_ref()?;
    let hut = h.hut.as_ref()?;
    let open = h.phase == crate::state::hermit_view::HermitPhase::Hut && !h.pending && h.open;
    let near = open && (p.x - hut.x).abs() <= hut.range;
    near.then_some(Quote {
        x: hut.x,
        price: h.price,
        paid: 0,
        what: QuoteKind::Hermit,
    })
}
