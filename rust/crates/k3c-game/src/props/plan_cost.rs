//! Preisschild (HB1.1, B-1186): unten die Münz-Plätze im Bogen, darüber der Name dessen, was man kauft, und die Kosten als
//! Rohstoff-Icons mit Zahl.

use k3c_data::buildings::Cost;

use super::buildings::Look;
use super::data::{cost_of, materials};
use super::plan::{GOLD, Item, POOR_RED, Planner, Shape, px};
use super::plan_board::{Kind, OVER_KING, wide};

/// ICON_ANIM ist die Animation der Icons; `RESOURCE_ICONS` ordnet jedem Rohstoff sein Icon zu (wie `hud/icons.rs`;
/// `props` darf `hud` nicht importieren, die Icons meldet das HUD für jedes Level).
const ICON_ANIM: &str = "idle";
const RESOURCE_ICONS: [(&str, &str); 5] = [
    ("wood", "icons/icon-holz"),
    ("stone", "icons/icon-stein"),
    ("copper", "icons/icon-kupfer"),
    ("iron", "icons/icon-eisen"),
    ("crystal", "icons/icon-kristall"),
];

/// `item_icon` ist das Icon des Gegenstands, den der Hersteller `kind` ins Regal legt (EQ1.2; wie `ITEM_ICONS` im HUD,
/// `props` darf `hud` nicht importieren): Werkstatt Gürtel, Bogner Bogen, Waffenschmied Schwert, Rüstungsschmied
/// Rüstung; "" für jeden anderen Platz.
pub(super) fn item_icon(kind: &str) -> &'static str {
    match kind {
        "workshop" => "icons/icon-guertel",
        "bowyer" => "icons/icon-bogen",
        "smithy" => "icons/icon-schwert",
        "armory" => "icons/icon-ruestung",
        _ => "",
    }
}

pub(super) fn resource_icon(res: &str) -> &'static str {
    RESOURCE_ICONS.iter().find(|(r, _)| *r == res).map_or("", |(_, a)| a)
}

/// Regal eines Herstellers: Abstand und Größe der Icons in Units, Unterkante in Spiel-Pixeln.
const SHELF_STEP: f64 = 0.72;
const SHELF_ICON: f64 = 0.68;
const SHELF_Y: f64 = 52.0;

/// GAP ist der Abstand zwischen Icon und Zahl und zwischen zwei Kosten.
const GAP: f64 = 0.12;
/// Maße des Schilds in Units, lesbar aus drei Metern: Zahl, Icon, Name.
pub(super) const TEXT: f64 = 0.7;
const ICON: f64 = 0.74;
pub(super) const NAME: f64 = 0.82;
/// DIGIT ist die Breite einer Ziffer in Units bei der Texthöhe `TEXT`.
const DIGIT: f64 = 0.3 * TEXT / 0.55;
/// Abstand zweier Münzplätze im Bogen.
const COIN_STEP: f64 = 0.8;
/// So nah am Ziel (Units, `data/economy.json › payRangeUnits`) nimmt es die nächste Münze.
pub(super) const PAY_REACH: f64 = 2.0;

/// Ein Preisschild: Münzen (Summe, bezahlt), Name, Material, Farbe und die Ware fürs Icon („“ = keine).
pub(super) struct Offer<'a> {
    pub coins: (i64, i64),
    pub name: &'a str,
    pub cost: &'a Cost,
    pub clr: [u8; 4],
    pub ware: &'a str,
}

const FREE: Cost = Cost {
    gold: 0,
    wood: 0,
    stone: 0,
    copper: 0,
    iron: 0,
    crystal: 0,
};

impl<'a> Offer<'a> {
    /// Ein Preis nur in Münzen.
    pub fn coins(coins: (i64, i64), name: &'a str, clr: [u8; 4]) -> Offer<'a> {
        Offer {
            coins,
            name,
            cost: &FREE,
            clr,
            ware: "",
        }
    }
}

/// Farbe eines Preises: rot, wenn Material fehlt.
pub(super) fn price_clr(enough: bool) -> [u8; 4] {
    if enough { GOLD } else { POOR_RED }
}

impl Planner {
    /// Münz-Plätze (gefüllt = bezahlt): bis zwölf in einem flachen Bogen, mehr in mittigen Reihen zu zehn, unten zuerst gefüllt
    /// (B-1499: jeder Preis steht als Münzen da); liefert die Höhe der Zeile darüber.
    pub(super) fn coin_bow(&mut self, x: f64, y: f64, total: i64, paid: i64) -> f64 {
        const BOW_MOST: i64 = 12;
        const PER_ROW: i64 = 10;
        const ROW_STEP: f64 = 0.7;
        let coin = |i: i64| Look::new("icons/muenze-platz", if i < paid { "voll" } else { "idle" });
        if total > BOW_MOST {
            for i in 0..total {
                let (row, col) = (i / PER_ROW, (i % PER_ROW) as f64);
                // die kürzere letzte Reihe steht mittig
                let half = ((total - row * PER_ROW).min(PER_ROW) - 1) as f64 / 2.0;
                self.top_icon(coin(i), x + COIN_STEP * (col - half), y + ROW_STEP * row as f64, 1.0);
            }
            let rows = (total + PER_ROW - 1) / PER_ROW;
            return y + ROW_STEP * (rows - 1) as f64 + 0.95;
        }
        let half = (total - 1) as f64 / 2.0;
        for i in 0..total {
            let d = i as f64 - half;
            let bow = 0.022 * (half * half - d * d);
            self.top_icon(coin(i), x + COIN_STEP * d, y + bow, 1.0);
        }
        y + 0.022 * half * half + 0.95
    }

    /// `top_icon`: Bild über den Bauten in der Größe `k`; `false`, wenn es keins gibt.
    pub(super) fn top_icon(&mut self, look: Look, x: f64, y: f64, k: f64) -> bool {
        let known = self.size(look).is_some();
        if look.ok() && !known {
            self.lack(look);
        } else if known {
            self.top.push(Item {
                shape: Shape::Sprite,
                look,
                x,
                y,
                w: k,
                ..Default::default()
            });
        }
        known
    }

    /// `offer`: das Preisschild, unten die Münzen, darüber der Name dessen, was man kauft, mit dem Material.
    pub(super) fn offer(&mut self, x: f64, o: &Offer) {
        let here = self.boards.king.is_some_and(|k| (k - x).abs() <= PAY_REACH);
        self.board(x, Kind::Price(here), |p| {
            let (total, paid) = o.coins;
            let y = p.coin_bow(x, OVER_KING, total, paid);
            let half = COIN_STEP * (total.min(12) - 1).max(0) as f64 / 2.0;
            p.top_icon(Look::new(item_icon(o.ware), ICON_ANIM), x - half - 1.1, OVER_KING, 0.95);
            let mats = materials(o.cost);
            // Name und Material in einer Zeile: So bleibt das Schild im geteilten Bild unter der Zeile des Tages
            let (name, cost) = (wide(o.name) * NAME, cost_width(o.cost, &mats));
            let gap = if mats.is_empty() { 0.0 } else { 0.4 };
            let left = x - (name + gap + cost) / 2.0;
            p.label_sized(left + name / 2.0, y, o.name, o.clr, NAME);
            if !mats.is_empty() {
                p.cost_row(left + name + gap + cost / 2.0, y + 0.06, o.cost, &mats, o.clr);
            }
        });
    }

    /// `sized_board`: ein Text der Baustellen als Schild über der Krone.
    pub(super) fn sized_board(&mut self, x: f64, kind: Kind, text: &str, clr: [u8; 4]) {
        let size = if kind == Kind::Name { NAME } else { TEXT };
        self.board(x, kind, |p| p.label_sized(x, OVER_KING, text, clr, size));
    }

    /// `shelf_icons`: je Stück im Regal ein Icon des Gegenstands (EQ1.2), mittig um `x`. Die Ware liegt in der Ebene des
    /// Baus, vor dem Gebäude und hinter Monarch und Figuren, mit Abstand zueinander, damit man sie zählen kann (B-1519).
    pub fn shelf_icons(&mut self, x: f64, kind: &str, count: i64) {
        let look = Look::new(item_icon(kind), ICON_ANIM);
        let half = (count - 1) as f64 / 2.0;
        for i in 0..count {
            if self.size(look).is_none() {
                return self.lack(look);
            }
            self.body.push(Item {
                shape: Shape::Sprite,
                look,
                x: x + SHELF_STEP * (i as f64 - half),
                y: px(SHELF_Y),
                w: SHELF_ICON,
                ..Default::default()
            });
        }
    }

    /// `cost_row`: Icon und Zahl je Rohstoff, die Reihe mittig um x, Unterkante y.
    fn cost_row(&mut self, x: f64, y: f64, cost: &Cost, mats: &[&str], clr: [u8; 4]) {
        let mut cx = x - cost_width(cost, mats) / 2.0;
        for r in mats {
            let look = Look::new(resource_icon(r), ICON_ANIM);
            self.top_icon(look, cx + ICON / 2.0, y, ICON);
            let n = cost_of(cost, r).to_string();
            let wide = DIGIT * n.len() as f64;
            self.label_sized(cx + ICON + GAP + wide / 2.0, y, &n, clr, TEXT);
            cx += ICON + GAP + wide + GAP;
        }
    }
}

/// Breite der Materialzeile in Units.
fn cost_width(cost: &Cost, mats: &[&str]) -> f64 {
    let one = |r: &&str| ICON + GAP + DIGIT * cost_of(cost, r).to_string().len() as f64;
    mats.iter().map(one).sum::<f64>() + GAP * mats.len().saturating_sub(1) as f64
}
