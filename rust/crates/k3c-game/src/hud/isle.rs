//! Zeilen der Pause-Seite „Lage der Insel“: alles, was der knappe Modus (`lean.rs`) aus dem Bild nimmt. Muster wie
//! `game/keytable.rs`: `game` ruft `island_rows` und reicht fertige Zeilen an `menu`, das `hud` nicht kennt.

use super::foes::night_foes;
use super::kampf::{event_banner, new_events_key};
use super::radar::{RadarMarker, island_biomes, radar_markers};
use super::texts::{name_of, tf, tr};
use super::values::{
    ClockKey, HubKey, RESOURCE_ORDER, clock_text, hub_cost, new_clock_key, new_hub_key, res_name, stock_of,
};
use super::values_texts::profession_text;
use crate::props::pending::LiveSimView;
use crate::props::simview::SimView;
use crate::view::frame::{Frame, Stage};
use crate::view::seal::grade_seal;
use k3c_sim::monarch::available_points;
use k3c_sim::state::purse::purse_max_of;
use k3c_sim::state::{Player, World};

/// Eine Zeile der Seite: fester Schlüssel, Beschriftung, Wert und Icon ("" = keins). Der Vorrat hat eine Zeile je
/// Rohstoff, alle mit dem Schlüssel „stock“.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct IslandRow {
    pub key: &'static str,
    pub label: String,
    pub value: String,
    pub icon: &'static str,
}

/// Zeilen für den Spieler `player` in der Sprache `lang`; leer ohne Platz oder ohne Welt. Baut Texte neu, also einmal
/// beim Öffnen der Seite rufen (in der Pause steht die Welt), nicht je Bild.
pub fn island_rows(f: &Frame, player: usize, lang: &str) -> Vec<IslandRow> {
    rows_with(f, player, lang, &LiveSimView)
}

/// Marken der Inselkarte (Burg, Portale, Treppen, Gegner, Monarchen, Ziel), Lage 0 bis 1 über die Breite der Stufe.
pub fn island_marks(f: &Frame, player: usize) -> Vec<RadarMarker> {
    let mut out = Vec::new();
    if let Some((stage, w, m)) = seat_of(f, player) {
        radar_markers(&mut out, w, m.index);
        super::bottle::bottle_markers(&mut out, w, crate::view::bottle::goal_in(f, stage.index));
    }
    out
}

fn seat_of(f: &Frame, player: usize) -> Option<(&Stage, &World, &Player)> {
    let p = i64::try_from(player).ok()?;
    let stage = f.stage(f.seat(p)?.stage)?;
    Some((stage, stage.world.as_deref()?, f.monarch(p)?))
}

pub(super) fn rows_with(f: &Frame, player: usize, lang: &str, sv: &dyn SimView) -> Vec<IslandRow> {
    let Some((stage, w, m)) = seat_of(f, player) else {
        return Vec::new();
    };
    let e = sv.economy_of(w);
    let mut out = Rows { lang, out: Vec::new() };
    out.times(w);
    out.danger(w);
    out.add(
        "place",
        "isle.place",
        name_of(lang, "biome", &stage.level, &w.biome.name),
        "",
    );
    if f.stages.len() > 1 {
        out.add("stages", "isle.stages", island_biomes(lang, &f.stages), "");
    }
    let grade = if f.campaign.grade.is_empty() {
        "normal"
    } else {
        &f.campaign.grade
    };
    out.add(
        "grade",
        "isle.grade",
        name_of(lang, "grade", grade, grade),
        grade_seal(grade),
    );
    out.hub(&new_hub_key(lang, &e, w.merchant.as_ref()));
    out.jobs(w);
    out.goods(w, m, e.stock_max);
    out.out
}

struct Rows<'a> {
    lang: &'a str,
    out: Vec<IslandRow>,
}

impl Rows<'_> {
    fn add(&mut self, key: &'static str, label: &str, value: String, icon: &'static str) {
        if !value.is_empty() {
            let label = tr(self.lang, label).to_string();
            self.out.push(IslandRow {
                key,
                label,
                value,
                icon,
            });
        }
    }

    /// Uhr mit Restzeit, unter Tage dazu die Aggression.
    fn times(&mut self, w: &World) {
        let clock = new_clock_key(self.lang, &w.cycle, w.cycle_speed, w.aggression, false);
        if clock.aggression >= 0 {
            let value = tf(self.lang, "isle.percent", &[("n", clock.aggression.into())]);
            self.add("aggression", "isle.aggression", value, "");
        }
        let clock = clock_text(&ClockKey {
            aggression: -1,
            ..clock
        });
        self.add("time", "isle.time", clock, "");
        self.out.reverse(); // Zeit zuerst
    }

    /// Welle mit Restgegnern, Ereignisse mit Restzeit, Überfall auf den Händler und die Gegner der kommenden Nacht: wie
    /// `fight_s` und `ev_s` der vollen Anzeige.
    fn danger(&mut self, w: &World) {
        let n = (w.enemies.len() + w.spawn_queue.len()) as i64;
        if w.wave > 0 || n > 0 {
            let text = if n > 0 { "isle.waveFoes" } else { "isle.waveDone" };
            let kv = [("wave", w.wave.into()), ("n", n.into())];
            self.add("wave", "isle.wave", tf(self.lang, text, &kv), "");
        }
        let key =
            new_events_key(self.lang, &w.night_events, w.cycle_speed, None).with_dusk(&w.dusk_events, w.cycle_speed);
        for line in event_banner(&key).lines() {
            self.add("event", "isle.event", line.to_string(), "");
        }
        if w.merchant.as_ref().is_some_and(|m| m.raid) {
            let raid = tr(self.lang, "event.merchantRaid").to_string();
            self.add("raid", "isle.event", raid, "");
        }
        self.add("foes", "isle.foes", night_foes(w), "");
    }

    /// Hub-Ausbau, Truppen-Limit und Händler.
    fn hub(&mut self, k: &HubKey) {
        let n = ("n", k.level.into());
        let hub = match (k.level > 0, k.has, k.steps > 0) {
            (false, ..) => String::new(),
            (_, false, _) => tf(self.lang, "isle.hubLevel", &[n]),
            (_, _, false) => tf(self.lang, "isle.hubUp", &[n, ("cost", hub_cost(k).into())]),
            _ => {
                let (step, steps) = (("step", k.step.into()), ("steps", k.steps.into()));
                tf(
                    self.lang,
                    "isle.hubStep",
                    &[n, step, steps, ("cost", hub_cost(k).into())],
                )
            }
        };
        self.add("hub", "isle.castle", hub, "");
        let limit = if k.fighters >= k.limit {
            "isle.limitFull"
        } else {
            "isle.limit"
        };
        let kv = [("n", k.fighters.into()), ("max", k.limit.into())];
        self.add("fighters", "isle.fighters", tf(self.lang, limit, &kv), "");
        if k.merchant {
            let kv = [
                ("res", res_name(self.lang, &k.m_resource).into()),
                ("day", k.m_leaves.into()),
                ("paid", k.m_paid.into()),
            ];
            let text = if k.m_paid > 0 { "isle.tradePaid" } else { "isle.trade" };
            self.add("merchant", "isle.merchant", tf(self.lang, text, &kv), "");
        }
    }

    /// Bürger mit Beruf: „Bergmann 2, Baumeister 1“.
    fn jobs(&mut self, w: &World) {
        let mut parts: Vec<String> = Vec::new();
        for job in ["miner", "builder", "craftsman"] {
            let n = w.troops.iter().filter(|t| t.profession == job).count();
            if n > 0 {
                parts.push(format!("{} {n}", profession_text(self.lang, job, false)));
            }
        }
        self.add("jobs", "isle.jobs", parts.join(", "), "");
    }

    /// Gold, Vorrat und freie Skill-Punkte.
    fn goods(&mut self, w: &World, m: &Player, stock_max: i64) {
        let of = |n: i64, max: i64| {
            if max > 0 { format!("{n}/{max}") } else { n.to_string() }
        };
        let mut max = purse_max_of(w, m, w.island_ref_view().as_ref());
        if max <= 0 {
            max = super::data::purse_max_gold();
        }
        self.add("gold", "isle.gold", of(m.gold, max), super::icons::GOLD_ICON);
        for (r, n) in RESOURCE_ORDER.iter().zip(stock_of(Some(&w.stock))) {
            if n > 0 || *r == w.biome.primary_resource {
                let value = format!("{} {}", res_name(self.lang, r), of(n, stock_max));
                self.add("stock", "isle.stock", value, super::icons::resource_icon(r));
            }
        }
        let points = w
            .players
            .iter()
            .position(|p| p.index == m.index)
            .map_or(0, |i| available_points(w, i));
        self.add("points", "isle.points", points.to_string(), "");
    }
}

#[cfg(test)]
#[path = "isle_tests.rs"]
mod isle_tests;
