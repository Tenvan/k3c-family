//! Was auf der Tafel am Schild steht (B-1432): Name, Zweck und Stufe des Gebäudes, dazu was die nächste Stufe bringt und
//! kostet (`board_next.rs`). Regeln und Preise kommen aus der Simulation, Namen und Zwecke aus `data/building-texts.json`,
//! die übrigen Worte aus `words.rs`. Das HUD klappt die Tafel auf und zeichnet sie (`view/board.rs`).

use k3c_data::buildings::Cost;
use k3c_sim::island::houses::is_house;
use k3c_sim::state::{Player, Site, World};
use k3c_sim::world::vals;

use super::board_mount::mount_board;
use super::board_next::{castle_next, site_next};
use super::building_texts::{BuildingText, castle_name, site_name, text_of};
use super::buildings::{Look, is_hub_building};
use super::data::{RESOURCE_ORDER, cost_of};
use super::signs;
use super::signs_gate::GATE;
use super::words::Lang;
use crate::art::skins::world_skins;
use crate::view::board::{Board, Boards, Price, Readings, Sign};
use crate::view::simview::SimView;

/// Die Tafeln der Gebäude und Gatter; `game` reicht sie dem HUD. Was der König liest, hinterlegen sie in `readings`: Die Bauten
/// zeichnen danach ihre Schilder, ohne selbst zu suchen.
#[derive(Default)]
pub struct SiteBoards {
    pub readings: Readings,
}

impl Boards for SiteBoards {
    fn read(&self, w: &World, p: &Player, seen: (f64, f64), view: &dyn SimView) -> Option<Sign> {
        signs::read(w, p, seen, view)
    }

    fn shown(&self, monarch: i64, sign: Option<Sign>) {
        self.readings.set(monarch, sign);
    }
    fn board(&self, lang: &str, w: &World, id: i64, p: &Player, view: &dyn SimView) -> Option<Board> {
        board_of(Lang::of(lang), w, id, p, view)
    }
}

/// `text` mit der Zahl `n` an der Stelle „{n}“.
pub(super) fn fill(text: &str, n: i64) -> String {
    text.replace("{n}", &n.to_string())
}

/// `text` mit den Zahlen „{n}“ und „{m}“.
pub(super) fn fill2(text: &str, n: i64, m: i64) -> String {
    fill(text, n).replace("{m}", &m.to_string())
}

/// Wofür und in welcher Sprache die Tafel spricht.
pub(super) struct Reader<'a> {
    pub words: Lang,
    pub w: &'a World,
    pub p: &'a Player,
    pub view: &'a dyn SimView,
}

impl Reader<'_> {
    /// Der deutsche Text `de` in der Sprache des Spielers.
    pub fn say<'t>(&self, de: &'t str) -> &'t str {
        self.words.say(de)
    }

    /// Preis aus den Kosten `c`, von dessen Gold `paid` schon bezahlt ist; Material zuerst.
    pub fn price(&self, c: &Cost, paid: i64) -> Vec<Price> {
        let st = &self.w.stock;
        let have = [st.wood, st.stone, st.copper, st.iron, st.crystal];
        let goods = RESOURCE_ORDER
            .iter()
            .zip(have)
            .map(|(res, have)| (*res, cost_of(c, res), have));
        let mut all: Vec<Price> = goods
            .filter(|(_, n, _)| *n > 0)
            .map(|(res, n, have)| Price {
                res,
                text: n.to_string(),
                lacks: n > have,
            })
            .collect();
        if c.gold > 0 {
            all.push(Price {
                res: "gold",
                text: if paid > 0 {
                    format!("{paid}/{}", c.gold)
                } else {
                    c.gold.to_string()
                },
                lacks: c.gold - paid > self.p.gold,
            });
        }
        all
    }

    /// Das Bild `l`, wie es in dieser Welt aussieht.
    pub fn picture(&self, l: Look) -> (String, &'static str) {
        let own = world_skins(self.w).get(l.asset);
        (own.map_or(l.asset, String::as_str).to_string(), l.anim)
    }

    /// Was der Bau der Art `kind` bringt.
    pub fn gain(&self, kind: &str) -> String {
        let Some(t) = text_of(kind) else {
            return String::new();
        };
        let n = gain_of(self.w, kind);
        fill(t.gain.of(self.words), n)
    }
}

/// Der Wert zu `gain` aus den Daten.
#[allow(clippy::cast_possible_truncation)]
fn gain_of(w: &World, kind: &str) -> i64 {
    let v = vals(w);
    let Some(b) = v.buildings.get(kind) else {
        return 0;
    };
    match kind {
        "barracks" => b.troop_limit.per_building,
        "nursery" => b.plantation.slots,
        "healer" => b.heal.hp_per_second.round() as i64,
        "tavern" => b.vagrants.per_dawn,
        _ => b.levels.first().map_or(b.hp, |l| l.hp).round() as i64,
    }
}

/// Art, unter der die Texte des Platzes stehen: das Bauwerk des Einsiedlers heißt nach sich selbst.
pub fn text_kind<'a>(w: &'a World, s: &'a Site) -> &'a str {
    if text_of(&s.kind).is_some() {
        return &s.kind;
    }
    w.hermit.as_ref().map_or(&s.kind, |h| &h.building)
}

/// Stufe eines gebauten Platzes und wie viele er haben kann; Häuser steigen mit der Burg.
pub(super) fn level_of(w: &World, s: &Site) -> (i64, i64) {
    let v = vals(w);
    let hub_top = i64::try_from(k3c_sim::world::hub_of(w).levels.len()).unwrap_or(0);
    let own = v.buildings.get(&s.kind).map_or(0, |b| b.levels.len());
    let own = i64::try_from(own).unwrap_or(0);
    let level = if s.state == "built" { s.level.max(1) } else { 0 };
    if is_hub_building(&s.kind) && is_house(&s.kind) {
        return (
            if level > 0 {
                w.hub_level.clamp(1, hub_top.max(1))
            } else {
                0
            },
            hub_top,
        );
    }
    if own > 1 { (level.min(own), own) } else { (0, 0) }
}

/// Die Tafel zum Schild `id` für den König `p`.
pub fn board_of(words: Lang, w: &World, id: i64, p: &Player, view: &dyn SimView) -> Option<Board> {
    let r = Reader { words, w, p, view };
    let purpose = |t: Option<&BuildingText>| t.map_or(String::new(), |t| t.purpose.of(r.words).to_string());
    if id == w.castle.id && !w.unfounded {
        let top = i64::try_from(k3c_sim::world::hub_of(w).levels.len()).unwrap_or(0);
        return Some(Board {
            title: castle_name(r.words, w.hub_level).to_string(),
            level: fill(r.say("Stufe {n}"), w.hub_level.max(1)),
            steps: (w.hub_level.max(1), top),
            purpose: purpose(text_of("castle")),
            next: castle_next(&r),
            steed: None,
        });
    }
    if id == GATE {
        return mount_board(&r, w.mount_gate.as_ref()?);
    }
    let s = w.sites.iter().find(|s| s.id == id)?;
    let kind = text_kind(w, s);
    let (level, top) = level_of(w, s);
    Some(Board {
        title: site_name(r.words, kind).to_string(),
        level: match s.state.as_str() {
            "built" if level > 0 => fill(r.say("Stufe {n}"), level),
            "built" => r.say("gebaut").to_string(),
            _ => r.say("Bauplatz").to_string(),
        },
        steps: (level, top),
        purpose: purpose(text_of(kind)),
        next: site_next(&r, s, level, top),
        steed: None,
    })
}
