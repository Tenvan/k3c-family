//! Handgriffe der Bühne, die nur die Intros der Welten brauchen: Reittier, Stadt, einzelner Bau, Wetter und besondere Nächte.

use std::sync::Arc;

use k3c_sim::state::{Event, PlayerCommand};
use k3c_sim::weather::Schedule;

use crate::game::film::set::{Set, gate_x, site_x};
use crate::game::film::shots::{ride, still};

/// So weit rechts vor dem Tor bleibt kein Haus stehen: Dort kommen die Gegner.
const FIELD: f64 = 45.0;
/// Nacht, die kein Film erlebt; klein genug zum Weiterzählen.
const NEVER: i64 = 9_999;

impl Set<'_> {
    /// Setzt den König auf das Tier `id` (`data/mounts.json`).
    pub fn mount(&mut self, id: &str) {
        if let Some(p) = self.king_mut() {
            p.mount = id.to_string();
        }
    }

    /// Baut die Stadt bis zur Burgstufe `level` und räumt das Feld vor ihrem rechten Tor.
    pub fn town(&mut self, level: i64) {
        self.build(level);
        self.field();
    }

    /// Wie `town`, vor laufender Kamera mit Staub und Funken.
    pub fn grow(&mut self, level: i64) {
        self.raise(level, 26.0);
        self.field();
    }

    fn field(&mut self) {
        let gate = gate_x(self.world());
        self.raze(gate + 1.0, gate + FIELD);
        self.clear(gate - 4.0, gate + 30.0);
    }

    /// Stellt nur den Bau `kind` in das unbebaute Land; die Burg nebenan hat schon die Stufe, ab der er steht.
    pub fn alone(&mut self, kind: &str) {
        let before = self.world().clone();
        self.build(2);
        let w = self.world();
        let own = w.sites.iter().find(|s| s.kind == kind).cloned();
        let level = w.hub_level;
        *w = before;
        w.hub_level = level;
        w.sites.retain(|s| s.kind != kind);
        w.parked.retain(|s| s.kind != kind);
        w.sites.extend(own);
    }

    /// Jede Nacht der Insel bringt das Wetter der Welt; ohne Wetter geschieht nichts.
    pub fn storm(&mut self) {
        self.weather(1);
    }

    /// Kein Wetter im Bild.
    pub fn fair(&mut self) {
        self.weather(NEVER);
    }

    /// Wetter jede Nacht ab der Nacht `first`.
    fn weather(&mut self, first: i64) {
        let w = self.world();
        if let Some(plan) = w.weather_cfg.as_ref() {
            let mut plan = (**plan).clone();
            plan.schedule = Schedule::new(&w.seed, 1, first, Vec::new());
            w.weather_cfg = Some(Arc::new(plan));
        }
    }

    /// Diese Nacht ist die des Ereignisses `id` (`bloodMoon`, `fog`, `sandstorm`).
    pub fn omen_night(&mut self, id: &str) {
        let day = self.world().cycle.day;
        self.isl.dev.nights.insert(id.to_string(), day);
        self.isl.sync_stock();
    }

    /// Legt `n` Waffen in das Regal des Hauses `kind`.
    pub fn arm(&mut self, kind: &str, n: i64) {
        for s in self.world().sites.iter_mut().filter(|s| s.kind == kind) {
            s.swords = n;
        }
    }

    /// Meldet das Ereignis `typ` am Bau `kind`, damit seine Wirkung zu sehen ist.
    pub fn tell(&mut self, typ: &str, kind: &str) {
        let x = site_x(self.world(), kind);
        let mut e = Event::new();
        e.insert("type".to_string(), typ.into());
        e.insert("x".to_string(), x.into());
        e.insert("rich".to_string(), true.into());
        e.insert("side".to_string(), 1.into());
        self.world().events.push(e);
    }

    /// Reitet mit dem Tempo `pace` nach `goal` und bleibt dort stehen.
    pub fn go(&self, goal: f64, pace: f64) -> PlayerCommand {
        let way = goal - self.king_x();
        if way.abs() < 0.5 {
            still()
        } else {
            ride(pace * way.signum(), false)
        }
    }
}
