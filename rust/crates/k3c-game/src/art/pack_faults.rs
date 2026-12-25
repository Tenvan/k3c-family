//! Kaputte Pakete: Was die Ebene in jeder Welt braucht, lässt sie für den Rest des Programms beim Papierschnitt; ein Stück, das
//! nur die laufende Welt zeigt, sperrt sie nur dort. Ein eigener Fluss weicht dem bisherigen.

use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_platform::log;

use super::{Need, Packs};

/// Ebenen, die nicht laden, und die Welt, an der es liegt (`None`: an der Ebene selbst).
#[derive(Default)]
pub(super) struct Broken(BTreeMap<String, Option<Rc<str>>>);

impl Broken {
    /// Ob die Ebene in der verlangten Welt kaputt ist; in einer anderen Welt gilt ein Fehler der letzten nicht mehr.
    pub(super) fn holds(&mut self, n: &Need) -> bool {
        if self.0.get(&n.level).is_some_and(|w| w.is_some() && *w != n.world) {
            self.0.remove(&n.level);
        }
        self.has(&n.level)
    }

    pub(super) fn has(&self, level: &str) -> bool {
        self.0.contains_key(level)
    }
}

impl Packs {
    /// Der eigene Fluss der Ebene ist kaputt: Für den Rest des Programms lädt sie den bisherigen.
    pub(super) fn run_dry(&mut self, level: &str, err: &str) {
        log::warn(
            "🤒 Eigener Fluss der Ebene ist kaputt, der bisherige statt dessen",
            &[("ebene", &level), ("err", &err)],
        );
        self.dry.insert(level.to_string());
        self.dirty = true;
        let Some(at) = self.levels.iter().position(|l| l.need.level == level) else {
            return;
        };
        match self.pick(&self.levels[at].need) {
            Ok((ids, river)) => {
                let l = &mut self.levels[at];
                (l.ids, l.river, l.ready) = (ids, river, None);
            }
            Err(e) => self.give_up(level, None, &e),
        }
    }

    /// Diese Ebene bleibt beim Papierschnitt: in der Welt `world`, mit `None` überall für den Rest des Programms.
    pub(super) fn give_up(&mut self, level: &str, world: Option<Rc<str>>, err: &str) {
        let place = world.as_deref().unwrap_or("alle");
        log::warn(
            "🤒 Gemalte Ebene fehlt, Papierschnitt statt dessen",
            &[("ebene", &level), ("welt", &place), ("err", &err)],
        );
        self.levels.retain(|l| l.need.level != level);
        self.broken.0.insert(level.to_string(), world);
        self.dirty = true;
    }

    /// Die Welt, an der ein Fehler liegt: Ohne sie braucht die Ebene keines der kaputten Stücke `bad`.
    pub(super) fn blamed(&self, need: &Need, bad: &[String]) -> Option<Rc<str>> {
        let world = need.world.clone()?;
        let plain = Need {
            skins: Rc::default(),
            world: None,
            ..need.clone()
        };
        let (ids, _) = self.pick(&plain).ok()?;
        (!bad.is_empty() && !bad.iter().any(|id| ids.contains(id))).then_some(world)
    }
}

#[cfg(test)]
#[path = "pack_faults_tests.rs"]
mod pack_faults_tests;
