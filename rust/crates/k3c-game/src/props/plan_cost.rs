//! Preisschild (HB1.1, B-1186): unten die Münz-Plätze im Bogen, darüber der Name dessen, was man kauft, und die Kosten als
//! Rohstoff-Icons mit Zahl.

use k3c_data::buildings::Cost;

use super::buildings::Look;
use super::data::{cost_of, materials};
use super::plan::{GOLD, Item, POOR_RED, Planner, Shape, WHITE, px};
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
const PAY_REACH: f64 = 2.0;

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
    /// Münz-Plätze (gefüllt = bezahlt): bis zwölf in einem flachen Bogen, mehr als eine Münze mit Zahl und Goldstrich; liefert
    /// die Höhe der Zeile darüber.
    pub(super) fn coin_bow(&mut self, x: f64, y: f64, total: i64, paid: i64) -> f64 {
        const MOST: i64 = 12;
        if total > MOST {
            let share = paid as f64 / total as f64;
            Planner::rect(&mut self.top, x, y, 3.0, 0.07, [0, 0, 0, 120]);
            Planner::rect(&mut self.top, x - 1.5 * (1.0 - share), y, 3.0 * share, 0.07, GOLD);
            let text = format!("{paid} / {total}");
            let wide = 0.32 * text.len() as f64;
            self.top_icon(
                Look::new("icons/muenze-platz", "voll"),
                x - wide / 2.0 - 0.1,
                y + 0.17,
                1.0,
            );
            self.label_sized(x + 0.45, y + 0.24, &text, WHITE, 0.72);
            return y + 1.15;
        }
        let half = (total - 1) as f64 / 2.0;
        for i in 0..total {
            let d = i as f64 - half;
            let bow = 0.022 * (half * half - d * d);
            let coin = if i < paid { "voll" } else { "idle" };
            self.top_icon(Look::new("icons/muenze-platz", coin), x + COIN_STEP * d, y + bow, 1.0);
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

    /// `shelf_icons`: je Stück im Regal ein Icon des Gegenstands (EQ1.2), links beginnend bei `x - 40`, Abstand 30 Spiel-
    /// Pixel. Die Ware liegt im Regal, also hinter den Figuren und im Licht der Szene.
    pub fn shelf_icons(&mut self, x: f64, kind: &str, count: i64) {
        let look = Look::new(item_icon(kind), ICON_ANIM);
        for i in 0..count {
            if self.size(look).is_none() {
                return self.lack(look);
            }
            self.body.push(Item {
                shape: Shape::Sprite,
                look,
                x: x - px(40.0) + i as f64 * px(30.0),
                y: px(46.0),
                w: px(30.0),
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
