//! Preis-Anzeige der Bauplätze (HB1.1, B-1186): Münz-Plätze in Reihen, darüber die Kosten als Rohstoff-Icons mit Zahl
//! (statt „20 Holz“) und der kleine Name (bei der Burg „x/n“ des Ausbaus). Fehlt ein Icon-Sheet, steht der Kurztext.

use k3c_data::buildings::Cost;
use k3c_sim::state::Site;

use super::buildings::Look;
use super::data::{cost_of, materials, resource_name};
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

/// SMALL ist die Texthöhe der Baustellen in Units (vorher 1: 32 Spiel-Pixel).
pub const SMALL: f64 = 0.55;
/// ICON ist die Kantenlänge der Kosten-Icons in Units (das Icon-Bild ist 1 Unit groß).
const ICON: f64 = 0.55;
/// GAP ist der Abstand zwischen Icon und Zahl und zwischen zwei Kosten.
const GAP: f64 = 0.12;
/// DIGIT ist die Breite einer Ziffer in Units bei der Texthöhe `SMALL`.
const DIGIT: f64 = 0.3;
/// Maße des gemalten Preisschilds in Units, lesbar aus drei Metern: Zahl, Icon, Name.
const GILT_TEXT: f64 = 0.7;
const GILT_ICON: f64 = 0.74;
const GILT_NAME: f64 = 0.82;
/// Abstand zweier Münzplätze im gemalten Bogen.
const COIN_STEP: f64 = 0.8;
/// So nah am Ziel (Units, `data/economy.json › payRangeUnits`) nimmt es die nächste Münze.
const PAY_REACH: f64 = 2.0;

/// Ein gemaltes Preisschild: Münzen (Summe, bezahlt), Name, Material, Farbe und die Ware fürs Icon („“ = keine).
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

impl Planner {
    /// `coin_rows`: Münz-Plätze in Reihen zu zehn (gefüllt = bezahlt); liefert die Höhe der Zeile darüber.
    pub fn coin_rows(&mut self, x: f64, y: f64, total: i64, paid: i64) -> f64 {
        const PER_ROW: i64 = 10;
        if self.art.is_some() {
            return self.coin_bow(x, y, total, paid);
        }
        let (step, r) = (px(22.0), px(8.0));
        for i in 0..total {
            let row = i / PER_ROW;
            let in_row = PER_ROW.min(total - row * PER_ROW);
            let cx = x + (i % PER_ROW) as f64 * step - (in_row - 1) as f64 * step / 2.0;
            let cy = y + row as f64 * step;
            let coin = if i < paid { "voll" } else { "idle" };
            if self.top_icon(Look::new("icons/muenze-platz", coin), cx, cy - r, 0.9) {
                continue;
            }
            if i < paid {
                self.top.push(Item {
                    shape: Shape::Circle,
                    x: cx,
                    y: cy,
                    w: r,
                    clr: GOLD,
                    ..Default::default()
                });
            }
            self.top.push(Item {
                shape: Shape::Ring,
                x: cx,
                y: cy,
                w: r,
                size: px(2.0),
                clr: GOLD,
                ..Default::default()
            });
        }
        y + ((total + PER_ROW - 1) / PER_ROW) as f64 * step
    }

    /// Münz-Plätze der gemalten Welt: bis zwölf in einem flachen Bogen, mehr als eine Münze mit Zahl und Goldstrich.
    fn coin_bow(&mut self, x: f64, y: f64, total: i64, paid: i64) -> f64 {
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

    /// `top_icon`: Bild über den Bauten in der Größe `k`; `false`, wenn es fehlt.
    pub(super) fn top_icon(&mut self, look: Look, x: f64, y: f64, k: f64) -> bool {
        let known = self.size(look).is_some();
        if known {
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

    /// `offer`: das Preisschild der gemalten Welt, unten die Münzen, darüber der Name dessen, was man kauft, mit dem Material.
    pub(super) fn offer(&mut self, x: f64, o: &Offer) {
        let here = self.boards.king.is_some_and(|k| (k - x).abs() <= PAY_REACH);
        self.board(x, Kind::Price(here), |p| {
            let (total, paid) = o.coins;
            let y = p.coin_rows(x, OVER_KING, total, paid);
            let half = COIN_STEP * (total.min(12) - 1).max(0) as f64 / 2.0;
            p.top_icon(Look::new(item_icon(o.ware), ICON_ANIM), x - half - 1.1, OVER_KING, 0.95);
            let mats = materials(o.cost);
            // Name und Material in einer Zeile: So bleibt das Schild im geteilten Bild unter der Zeile des Tages
            let (name, cost) = (wide(o.name) * GILT_NAME, p.cost_width(o.cost, &mats));
            let gap = if mats.is_empty() { 0.0 } else { 0.4 };
            let left = x - (name + gap + cost) / 2.0;
            p.label_sized(left + name / 2.0, y, o.name, o.clr, GILT_NAME);
            if !mats.is_empty() {
                p.costs(left + name + gap + cost / 2.0, y + 0.06, o.cost, &mats, o.clr);
            }
        });
    }

    /// Breite der Materialzeile in Units.
    fn cost_width(&self, cost: &Cost, mats: &[&str]) -> f64 {
        let (icon, digit, _) = self.cost_sizes();
        let one = |r: &&str| icon + GAP + digit * cost_of(cost, r).to_string().len() as f64;
        mats.iter().map(one).sum::<f64>() + GAP * mats.len().saturating_sub(1) as f64
    }

    /// Icon, Ziffernbreite und Schrifthöhe der Materialzeile.
    fn cost_sizes(&self) -> (f64, f64, f64) {
        if self.gilded() {
            (GILT_ICON, DIGIT * GILT_TEXT / SMALL, GILT_TEXT)
        } else {
            (ICON, DIGIT, SMALL)
        }
    }

    /// `price`: Münz-Plätze, darüber ein Text; rot, wenn Material fehlt (Papierschnitt).
    pub fn price(&mut self, x: f64, y: f64, total: i64, paid: i64, text: &str, enough: bool) {
        let ty = self.coin_rows(x, y, total, paid);
        self.label(x, ty, text, if enough { WHITE } else { POOR_RED });
    }

    /// `price_cost`: Münz-Plätze (`coins` = Summe, bezahlt), darüber die Kosten als Icons mit Zahl und der kleine Name.
    pub fn price_cost(&mut self, x: f64, y: f64, coins: (i64, i64), name: &str, cost: &Cost, enough: bool) {
        let clr = if enough { WHITE } else { POOR_RED };
        if self.gilded() {
            let clr = if enough { GOLD } else { POOR_RED };
            let ware = "";
            #[rustfmt::skip]
            return self.offer(x, &Offer { coins, name, cost, clr, ware });
        }
        let ty = self.coin_rows(x, y, coins.0, coins.1);
        let mats = materials(cost);
        self.costs(x, ty, cost, &mats, clr);
        self.label_sized(x, ty + ICON + GAP, name, clr, SMALL);
    }

    /// `price_ware`: Preis am Regal eines Herstellers mit dem Icon der Ware daneben (EQ1.2).
    pub(super) fn price_ware(&mut self, s: &Site, y: f64, coins: (i64, i64), name: &str, cost: &Cost, enough: bool) {
        if self.gilded() {
            let (clr, ware) = (if enough { GOLD } else { POOR_RED }, s.kind.as_str());
            #[rustfmt::skip]
            return self.offer(s.x, &Offer { coins, name, cost, clr, ware });
        }
        self.price_cost(s.x, y, coins, name, cost, enough);
        self.item_tag(s.x, y, &s.kind);
    }

    /// `sized_board`: ein Text der Baustellen, gemalt als Schild über der Krone.
    pub(super) fn sized_board(&mut self, x: f64, y: f64, kind: Kind, text: &str, clr: [u8; 4]) {
        if !self.gilded() {
            return self.label_sized(x, y, text, clr, SMALL);
        }
        let size = if kind == Kind::Name { GILT_NAME } else { GILT_TEXT };
        self.board(x, kind, |p| p.label_sized(x, OVER_KING, text, clr, size));
    }

    /// `costs`: das Material als Icons mit Zahl, ohne Icon-Bilder als Kurztext.
    fn costs(&mut self, x: f64, ty: f64, cost: &Cost, mats: &[&str], clr: [u8; 4]) {
        let looks: Vec<Look> = mats.iter().map(|r| Look::new(resource_icon(r), ICON_ANIM)).collect();
        if looks.iter().all(|l| self.size(*l).is_some()) {
            self.cost_row(x, ty, cost, (mats, &looks), clr);
        } else {
            let short: Vec<String> = mats
                .iter()
                .map(|r| format!("{} {}", cost_of(cost, r), resource_name(r).unwrap_or("")))
                .collect();
            self.label_sized(x, ty, &short.join(", "), clr, SMALL);
        }
    }

    /// `shelf_icons`: je Stück im Regal ein Icon des Gegenstands (EQ1.2), links beginnend bei `x - 40`, Abstand 30 Spiel-
    /// Pixel; `false`, wenn das Icon-Sheet fehlt (dann bleibt der Rückfall des Aufrufers).
    pub fn shelf_icons(&mut self, x: f64, kind: &str, count: i64) -> bool {
        let look = Look::new(item_icon(kind), ICON_ANIM);
        if self.size(look).is_none() {
            return false;
        }
        for i in 0..count {
            // gemalt liegt die Ware im Regal, also hinter den Figuren und im Licht der Szene
            let buf = if self.art.is_some() {
                &mut self.body
            } else {
                &mut self.top
            };
            buf.push(Item {
                shape: Shape::Sprite,
                look,
                x: x - px(40.0) + i as f64 * px(30.0),
                y: px(46.0),
                w: px(30.0),
                ..Default::default()
            });
        }
        true
    }

    /// `item_tag`: das Icon des Gegenstands links neben dem Preisschild am Regal (EQ1.2).
    pub fn item_tag(&mut self, x: f64, y: f64, kind: &str) {
        let look = Look::new(item_icon(kind), ICON_ANIM);
        if self.size(look).is_some() {
            self.top.push(Item {
                shape: Shape::Sprite,
                look,
                x: x - px(56.0),
                y,
                w: px(26.0),
                ..Default::default()
            });
        }
    }

    /// `cost_row`: Icon und Zahl je Rohstoff, die Reihe mittig um x, Unterkante y.
    fn cost_row(&mut self, x: f64, y: f64, cost: &Cost, (mats, looks): (&[&str], &[Look]), clr: [u8; 4]) {
        let (icon, digit, text) = self.cost_sizes();
        let nums: Vec<String> = mats.iter().map(|r| cost_of(cost, r).to_string()).collect();
        let width = |n: &str| icon + GAP + digit * n.len() as f64;
        let mut cx = x - self.cost_width(cost, mats) / 2.0;
        for (n, look) in nums.iter().zip(looks) {
            self.top.push(Item {
                shape: Shape::Sprite,
                look: *look,
                x: cx + icon / 2.0,
                y,
                w: icon,
                ..Default::default()
            });
            self.label_sized(cx + icon + GAP + digit * n.len() as f64 / 2.0, y, n, clr, text);
            cx += width(n) + GAP;
        }
    }
}
