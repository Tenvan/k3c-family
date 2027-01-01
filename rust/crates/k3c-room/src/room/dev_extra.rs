//! Seltenere Dev-Aktionen des Raums: Lager, Baukosten, Ausbau, Tageszeit, reiner Stressmodus, Zeitraffer-Auto und
//! `gold`/`material` (Port von `devExtra` und `devStock` aus `dev.go`).
use k3c_sim::dev::{
    dev_add_stock, dev_build_all, dev_drop_gold, dev_fill_stock, dev_next_phase, dev_raise_max_stock,
    dev_ready_to_sail, dev_set_cheap_build, dev_set_pure,
};

use k3c_sim::island::houses::missing_houses;
use k3c_sim::monarch::grant_skill;
use k3c_sim::world::vals;

use super::dev::{Attrs, DEV_MAX_AMOUNT, DevAction, SlotMap, attr};
use super::env::Env;
use super::types::Room;

impl Room {
    /// Führt die Aktionen für Lager, Baukosten, Ausbau, Tageszeit und Kampf aus und liefert die Log-Felder; `None`:
    /// abgelehnt.
    pub(super) fn dev_extra(&mut self, env: &mut Env, who: &str, a: &DevAction, map: &SlotMap) -> Option<Attrs> {
        match a.action.as_str() {
            "maxStock" => dev_raise_max_stock(&mut self.isl).then(|| vec![attr("bonus", self.isl.dev.stock_bonus)]),
            "fillStock" => {
                dev_fill_stock(&mut self.isl, &env.data.difficulty);
                Some(Vec::new())
            }
            "cheapBuild" => {
                let on = a.on?;
                dev_set_cheap_build(&mut self.isl, on);
                Some(vec![attr("an", on)])
            }
            "buildAll" => dev_build_all(&mut self.isl, a.level).then(|| {
                let mut attrs = vec![attr("stufe", a.level)];
                attrs.extend(self.homeless().map(|text| attr("ohnePlatz", text)));
                attrs
            }),
            "readyToSail" => dev_ready_to_sail(&mut self.isl).then(Vec::new), // RU36.3, B-1157
            "nextPhase" => Some(vec![attr("phase", dev_next_phase(&mut self.isl))]),
            "pure" => {
                // reiner Stressmodus (B-921)
                let on = a.on?;
                dev_set_pure(&mut self.isl, on);
                Some(vec![attr("an", on)])
            }
            "timescaleAuto" => {
                let on = a.on?;
                let phase = self.isl.stages.get(self.start)?.cycle.phase.clone();
                self.auto_reset = on;
                self.reset_phase = phase;
                Some(vec![attr("an", on)])
            }
            "learn" => self.dev_learn(a, map),
            _ => self.dev_combat(env, who, a, map),
        }
    }

    /// Die Häuser, denen Mauern und Türme den Platz nehmen, je Tiefe (B-1437); `None`: Alle freigeschalteten stehen.
    fn homeless(&self) -> Option<String> {
        let per_stage = self.isl.stages.iter().filter_map(|w| {
            let gone = missing_houses(w);
            let names: Vec<&str> = gone.iter().map(|kind| house_name(kind)).collect();
            (!names.is_empty()).then(|| format!("Tiefe {}: {}", w.biome.depth, names.join(", ")))
        });
        let text = per_stage.collect::<Vec<_>>().join("; ");
        (!text.is_empty()).then_some(text)
    }

    /// `learn` (B-1588): gibt dem Monarchen den Skill `unit` (`all` = alle) ohne Punkte und Voraussetzungen.
    fn dev_learn(&mut self, a: &DevAction, map: &SlotMap) -> Option<Attrs> {
        let idx = map.index(a)?;
        let stage = self.isl.stage_of(idx)?;
        let w = &mut self.isl.stages[stage];
        let pi = w.players.iter().position(|p| p.index == idx)?;
        let v = vals(w);
        if a.unit == "all" {
            for s in &v.skills.list {
                grant_skill(w, &v, pi, &s.id).ok()?;
            }
        } else {
            grant_skill(w, &v, pi, &a.unit).ok()?;
        }
        Some(vec![attr("slot", a.slot?), attr("skill", &a.unit)])
    }

    /// `gold` und `material`: liefert die Log-Felder; `None`: abgelehnt.
    pub(super) fn dev_stock(&mut self, env: &Env, a: &DevAction, map: &SlotMap) -> Option<Attrs> {
        let idx = map.index(a)?;
        if a.amount < 1 || a.amount > DEV_MAX_AMOUNT {
            return None;
        }
        let mut attrs = vec![attr("slot", a.slot?), attr("amount", a.amount)];
        if a.action == "gold" {
            return dev_drop_gold(&mut self.isl, idx, a.amount).then_some(attrs);
        }
        let (taken, ok) = dev_add_stock(&mut self.isl, &env.data.difficulty, idx, &a.resource, a.amount);
        attrs.extend([attr("resource", &a.resource), attr("genommen", taken)]);
        ok.then_some(attrs)
    }
}

/// Der Name eines Hauses für das Log.
fn house_name(kind: &str) -> &str {
    match kind {
        "workshop" => "Werkstatt",
        "bowyer" => "Bogner",
        "storage" => "Lager",
        "tavern" => "Taverne",
        "barracks" => "Kaserne",
        "healer" => "Heilplatz",
        "smithy" => "Schmiede",
        "armory" => "Rüstkammer",
        other => other,
    }
}
