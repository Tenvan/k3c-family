//! Zeichenliste der Bauplätze (Gebäude, Gerüst, Bauschild, Preis) und der Hintergrundmauer. Wartegrund, Risse und Schutt
//! stehen in `plan_sites_marks.rs`.

use k3c_sim::hub::{next_level, site_cost};
use k3c_sim::state::{Site, World};

use super::buildings::{
    DAMAGE_SHADE, Look, Marker, back_wall_look, back_walls, damage_stage, scaffold_look, show_rubble, sign_variant,
    site_look, site_marker, site_stage, stairs_gate, wall_height,
};
use super::data::{build_cost, cost_of, site_name, values};
use super::listen::{SiteFlags, StageInfo, info_flag};
use super::nature::ship_drop;
use super::plan::{GOLD, HP_GREEN, Item, Planner, Shape, px, visible};
use super::plan_board::Kind;
use super::plan_cost::{Offer, price_clr};
use super::sites::{
    TextKey, TextWhat, WaitReason, can_afford, shelf_count, shelf_of, shelf_rack, site_text, site_wait,
};
use crate::view::cell::Camera;

/// `SITE_SIZE`: Größe der Baustelle je Platzart in Spiel-Pixeln (Breite, Höhe).
pub const SITE_SIZE: [(&str, [f64; 2]); 14] = [
    ("wall", [36.0, 150.0]),
    ("tower", [70.0, 260.0]),
    ("workshop", [150.0, 120.0]),
    ("bowyer", [130.0, 110.0]),
    ("storage", [130.0, 100.0]),
    ("stairsUp", [110.0, 110.0]),
    ("stairsDown", [110.0, 110.0]),
    ("nursery", [140.0, 90.0]),
    ("barracks", [150.0, 130.0]),
    ("tavern", [130.0, 120.0]),
    ("healer", [100.0, 100.0]),
    ("smithy", [120.0, 110.0]),
    ("armory", [130.0, 120.0]),
    ("ship", [190.0, 160.0]),
];

/// `site_size` liefert die Größe der Baustelle (Spiel-Pixel) der Platzart.
pub fn site_size(kind: &str) -> Option<[f64; 2]> {
    SITE_SIZE.iter().find(|(k, _)| *k == kind).map(|(_, s)| *s)
}

/// `placeholder` liefert Breite und Höhe der Baustelle (Units).
pub fn placeholder(kind: &str) -> (f64, f64) {
    let s = site_size(kind).unwrap_or([100.0, 100.0]);
    (px(s[0]), px(s[1]))
}

impl Planner {
    /// `with_text`: Text aus dem Puffer `texts`, während `f` den Planer verändert (der Puffer liegt dafür kurz außerhalb).
    pub fn with_text<R>(&mut self, key: TextKey, f: impl FnOnce(&mut Planner, &str) -> R) -> R {
        let mut texts = std::mem::take(&mut self.texts);
        let r = f(self, texts.get(&key, site_text));
        self.texts = texts;
        r
    }

    /// `back_walls`: gekachelte Hintergrundmauer hinter den Bauplätzen.
    /// Die Mauern einer Seite liegen als Indizes in `w.sites` im Puffer `self.walls` (keine Allokation je Bild).
    pub fn back_walls(&mut self, w: &World, k: &Camera) {
        let mut backs = std::mem::take(&mut self.backs);
        backs.clear();
        backs = back_walls(backs, &mut self.walls, &w.sites, w.hub_x);
        for b in &backs {
            let l = back_wall_look(b.stage);
            if !l.ok() || !visible(k, (b.from + b.to) / 2.0, (b.to - b.from) / 2.0 + 1.0) {
                continue;
            }
            if self.size(l).is_none() {
                self.lack(l);
            } else {
                self.body.push(Item {
                    shape: Shape::Tiles,
                    look: l,
                    x: b.from,
                    x2: b.to,
                    sy: wall_height(b.stage),
                    ..Default::default()
                });
            }
        }
        self.backs = backs;
    }

    /// `sites`: alle sichtbaren Bauplätze in der Reihenfolge der Welt, Mauern zuerst.
    pub fn sites(&mut self, w: &World, info: Option<&StageInfo>, k: &Camera) {
        self.sites_pass(w, info, k, true);
        self.ruined_houses(w, k);
        self.sites_pass(w, info, k, false);
    }

    /// `ruined_houses`: Häuser aus Ruinen des Levels, dunkel und mit Trümmern; Kulisse ohne Balken und Schild (B-1448).
    pub(super) fn ruined_houses(&mut self, w: &World, k: &Camera) {
        for s in w.scenery.iter().filter(|s| visible(k, s.x, 5.0)) {
            let l = site_look(&s.kind, "built", 1);
            let Some((full, _)) = self.size(l) else {
                self.lack(l);
                continue;
            };
            self.body.push(Item {
                shape: Shape::Sprite,
                look: l,
                x: s.x,
                shade: DAMAGE_SHADE[3],
                ..Default::default()
            });
            self.rubble(s.x, full);
        }
    }

    /// `sites_pass`: nur die Mauern (`walls`) oder nur die übrigen Bauplätze. `plan` zeichnet die Mauern vor der Burg,
    /// damit sie hinter der Burg und allen Gebäuden stehen (LA1.5, 🧑 2026-11-21).
    pub fn sites_pass(&mut self, w: &World, info: Option<&StageInfo>, k: &Camera, walls: bool) {
        for (i, s) in w.sites.iter().enumerate() {
            let fl = info_flag(info, i);
            if (s.kind == "wall") != walls || !fl.visible || !visible(k, s.x, 5.0) {
                continue;
            }
            if Planner::is_hall(w, s) {
                self.hall_site(w, s, info, fl);
            } else if s.state == "built" {
                self.built_site(w, s, info, fl);
            } else {
                self.open_site(w, s, info, fl);
            }
        }
    }

    /// `built_site`: Gebäude der Stufe mit Schaden, Ruine, Treppen-Schild, Lebensbalken, Bögen und Bogen-Preis,
    /// Wartegrund.
    pub fn built_site(&mut self, w: &World, s: &Site, info: Option<&StageInfo>, fl: SiteFlags) {
        self.built_site_look(w, s, info, fl, None);
    }

    /// `built_site_look`: wie `built_site`, mit eigener Grafik (Bauwerk des Einsiedlers, RU62.11).
    pub fn built_site_look(&mut self, w: &World, s: &Site, info: Option<&StageInfo>, fl: SiteFlags, own: Option<Look>) {
        let hub_level = w.hub_level.max(1);
        let want = own
            .or_else(|| stairs_gate(&s.kind, &w.biome.id))
            .unwrap_or_else(|| site_look(&s.kind, &s.state, site_stage(&s.kind, s.level, hub_level)));
        // Fehlt das Treppentor der Ebene, steht das gemeinsame da
        let sized = [want, site_look(&s.kind, &s.state, 1)]
            .into_iter()
            .find_map(|l| Some((l, self.size(l)?)));
        let Some((l, (full, h))) = sized else {
            return self.lack(want);
        };
        let stage = damage_stage(&s.state, s.hp, s.max_hp);
        self.body.push(Item {
            shape: Shape::Sprite,
            look: l,
            x: s.x,
            y: -ship_drop(&s.kind, s.level),
            sy: if s.kind == "wall" {
                wall_height(site_stage(&s.kind, s.level, hub_level))
            } else {
                0.0
            },
            shade: DAMAGE_SHADE[stage as usize],
            ..Default::default()
        });
        self.damage(s, l, stage);
        self.wall_upgrade(w, s, info, fl);
        if show_rubble(s.ruin, &s.state, s.hp, s.max_hp) {
            self.rubble(s.x, full);
        }
        let labeled = self.built_signs(s, info, fl, h);
        let (r, st) = site_wait(&s.state, &s.upgrade, s.build_progress, info.is_some_and(|i| i.danger));
        if r != WaitReason::None && !labeled {
            self.site_status(s, r, st, s.level);
        }
        if self.king_before(s.x, full) {
            self.sized_board(s.x, Kind::Name, &site_name(&s.kind), GOLD);
            self.effect_note(s.x, &s.kind, s.level);
        }
    }

    /// `built_signs`: Treppen-Schild, Lebensbalken, Bögen im Regal und Bogen-Preis; `true`, wenn ein Text am Platz steht.
    pub fn built_signs(&mut self, s: &Site, info: Option<&StageInfo>, fl: SiteFlags, h: f64) -> bool {
        if s.max_hp > 0.0 && s.hp < s.max_hp {
            self.bar(s.x, h + px(22.0), px(80.0), s.hp / s.max_hp, HP_GREEN);
        }
        self.shelf_icons(s.x, &s.kind, shelf_count(s));
        let full = info.and_then(|i| army_note(s, i));
        if shelf_rack(&s.kind) == 0 {
            return self.army_board(s.x, full);
        }
        // Bogner: Bogen, Werkstatt: Hammer (B-951)
        // B-1497: das Spiel läuft mit nativen Regeln, die Werkstatt baut den Gürtel (wie `place_product`)
        let price = if s.kind == "workshop" {
            k3c_sim::unit::hammer::belt_cost()
        } else {
            values().archer_cost.clone()
        };
        // B-1500: ist das Regal samt dem Stück in Arbeit voll, steht nichts mehr da
        let held = shelf_of(s) + i64::from(s.craft_done > 0.0);
        let Some(info) = info.filter(|_| self.tagged(s.id) && held < shelf_rack(&s.kind)) else {
            return self.army_board(s.x, full);
        };
        let mut total = cost_of(&price, "gold");
        if fl.payable {
            total = fl.gold_left + s.bow_paid_gold;
        }
        let key = TextKey {
            kind: s.kind.clone(),
            ..TextKey::new(TextWhat::Bow)
        };
        let note = full.map(army_text);
        self.with_text(key, |p, name| {
            let offer = Offer {
                coins: (total, s.bow_paid_gold),
                // B-1512: der Preis bleibt stehen, das Schild nennt das volle Limit
                name: note.as_deref().unwrap_or(name),
                cost: &price,
                clr: price_clr(can_afford(info.stock, &price)),
                ware: &s.kind, // das Icon der Ware (EQ1.2)
            };
            p.offer(s.x, &offer);
        });
        true
    }

    /// B-1512: Bei vollem Limit holt niemand die Waffen aus dem Regal; das steht am Haus.
    fn army_board(&mut self, x: f64, full: Option<(i64, i64)>) -> bool {
        let Some((have, limit)) = full else {
            return false;
        };
        let key = TextKey {
            state: "armyFull".to_string(),
            n: have,
            m: limit,
            ..TextKey::new(TextWhat::Status)
        };
        let mut texts = std::mem::take(&mut self.texts);
        let text = texts.get_or_insert_with(key, || army_text((have, limit)));
        self.sized_board(x, Kind::Note, text, GOLD);
        self.texts = texts;
        true
    }

    /// `open_site`: Bauschild oder Gerüst, Fortschritt, Preis bzw. „erst roden“ am nächsten Platz, Wartegrund.
    pub fn open_site(&mut self, w: &World, s: &Site, info: Option<&StageInfo>, fl: SiteFlags) {
        let mut top = placeholder(&s.kind).1;
        // B-1469: Das Bauschild der Burg steht immer da, sonst wäre der Anfang leer
        let founds = s.kind == k3c_sim::island::founding::FOUNDATION;
        if s.fallen > 0 {
            let full = placeholder(&s.kind).1;
            self.rubble(s.x, full); // B-1513: die Trümmer der eingerissenen Mauer
        }
        match site_marker(&s.state, fl.payable || founds) {
            Marker::Sign => self.build_sign(s.x, sign_variant(&s.kind)),
            Marker::Scaffold => top = self.scaffold(&s.kind, s.x),
            Marker::None => {}
        }
        if s.build_progress > 0.0 {
            self.bar(s.x, top + px(4.0), px(80.0), s.build_progress, [221, 161, 94, 255]);
        }
        if s.state == "unpaid"
            && self.tagged(s.id)
            && let Some(info) = info
        {
            self.site_price(w, s, info, fl);
        }
        let (r, st) = site_wait(&s.state, &s.upgrade, s.build_progress, info.is_some_and(|i| i.danger));
        if r != WaitReason::None {
            self.site_status(s, r, st, w.biome.depth);
        }
    }

    /// `scaffold`: Gerüst der Größenklasse; liefert die Höhe für Balken darüber.
    pub fn scaffold(&mut self, kind: &str, x: f64) -> f64 {
        let l = scaffold_look(kind);
        self.piece(l, x, 0.0, 0);
        self.size(l).map_or_else(|| placeholder(kind).1, |(_, h)| h)
    }

    /// `build_sign`: Brett am Stock ohne Text (B-584), Fuß bei x.
    pub fn build_sign(&mut self, x: f64, variant: i64) {
        let id = match variant {
            1 => "objekte/bauschild-wehr",
            2 => "objekte/bauschild-treppe",
            _ => "objekte/bauschild-siedlung",
        };
        self.piece(Look::new(id, "idle"), x, 0.0, 0);
    }

    /// `site_price`: Preis am unbezahlten Platz; stehen Bäume oder Felsen im Freiraum, „erst roden“ (B-636, B-652).
    pub fn site_price(&mut self, w: &World, s: &Site, info: &StageInfo, fl: SiteFlags) {
        if fl.clearing {
            let key = TextKey {
                kind: s.kind.clone(),
                ..TextKey::new(TextWhat::Clearing)
            };
            self.with_text(key, |p, text| p.sized_board(s.x, Kind::Note, text, GOLD));
            return;
        }
        let c = match s.fallen {
            0 => build_cost(&s.kind, w.biome.depth),
            _ => site_cost(w, None, s), // halber Preis der alten Stufe (B-1513)
        };
        let mut total = cost_of(&c, "gold");
        if fl.payable {
            total = fl.gold_left + s.paid_gold;
        }
        let key = TextKey {
            kind: s.kind.clone(),
            n: w.biome.depth,
            ..TextKey::new(TextWhat::Price)
        };
        self.with_text(key, |p, name| {
            let offer = Offer {
                coins: (total, s.paid_gold),
                name,
                cost: &c,
                clr: price_clr(can_afford(info.stock, &c)),
                ware: "",
            };
            p.offer(s.x, &offer);
        });
    }
}

impl Planner {
    /// B-1514, B-1534, B-1557: Ausbau von Mauer, Turm und Kaserne: während er läuft ein Gerüst, davor die Münzen der nächsten Stufe über ihr.
    fn wall_upgrade(&mut self, w: &World, s: &Site, info: Option<&StageInfo>, fl: SiteFlags) {
        if !matches!(s.kind.as_str(), "wall" | "tower" | "barracks") {
            return;
        }
        if !s.upgrade.is_empty() {
            self.scaffold(&s.kind, s.x);
            return;
        }
        let (Some(info), true) = (info, fl.payable && self.tagged(s.id)) else {
            return;
        };
        let Some(c) = next_level(w, None, s).map(|l| l.cost) else {
            return;
        };
        let key = TextKey {
            kind: s.kind.clone(),
            n: w.biome.depth,
            ..TextKey::new(TextWhat::Price)
        };
        self.with_text(key, |p, name| {
            let offer = Offer {
                coins: (cost_of(&c, "gold"), s.upgrade_paid),
                name,
                cost: &c,
                clr: price_clr(can_afford(info.stock, &c)),
                ware: "",
            };
            p.offer(s.x, &offer);
        });
    }
}

fn army_text((have, limit): (i64, i64)) -> String {
    format!("Soldatenlimit {have}/{limit}: Kaserne bauen")
}

/// Waffen liegen im Regal, aber das Limit der Insel ist voll.
fn army_note(s: &Site, info: &StageInfo) -> Option<(i64, i64)> {
    info.army_full
        .filter(|_| matches!(s.kind.as_str(), "bowyer" | "smithy") && shelf_count(s) > 0)
}

#[cfg(test)]
mod army_tests {
    use super::*;

    #[test]
    fn hinweis_nur_bei_vollem_limit_und_waffen_im_regal() {
        let mut s = Site {
            kind: "bowyer".into(),
            bows: 2,
            ..Site::default()
        };
        let mut info = StageInfo::default();
        assert_eq!(army_note(&s, &info), None);
        info.army_full = Some((16, 10));
        assert_eq!(army_note(&s, &info), Some((16, 10)));
        s.bows = 0;
        assert_eq!(army_note(&s, &info), None);
    }
}
