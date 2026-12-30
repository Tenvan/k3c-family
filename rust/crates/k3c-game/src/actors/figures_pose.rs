//! Zweiter Teil von `native/k3c-game/actors/figures.go` (ab `figure`): Figuren anlegen, Pose einstellen, Melden. Eigene
//! Datei, damit `figures.rs` unter 400 Zeilen bleibt (Leitfaden § 2).

use super::Actors;
use super::anim::{Pose, Want, next, shift};
use super::call::Caller;
use super::catalog::Look;
use super::figures::{Figure, Key, WarnKey};

/// defaultOnce ist die Länge einer Einmal-Animation, wenn kein Blatt sie nennt (ohne Grafik, Tests).
pub const DEFAULT_ONCE: f64 = 0.5;

impl Actors {
    /// figure liefert die Figur zu k (aus der Liste genommen; der Aufrufer legt sie zurück) und legt sie an, wenn sie
    /// neu ist oder sich ihr Look geändert hat (Landstreicher wird Bauer).
    pub fn figure(&mut self, k: Key, look: Look) -> Figure {
        let mut fg = match self.figs.remove(&k) {
            Some(f) if f.look == look => f,
            old => Figure {
                alpha: look.alpha,
                look,
                pose: Pose::default(),
                left: false,
                shift: shift(k.id),
                lift: 0.0,
                ui: 1.0,
                generation: 0,
                known: false,
                x: 0.0,
                cd: 0.0,
                phase: 0.0,
                cloth: k3c_platform::Cloth::Plain,
                axe: false,
                rest: super::graze::Rest::default(),
                extra: "",
                arm: None,
                entry: None,
                wind: None,
                side: 0.0,
                swarm: None,
                caller: Caller::default(),
                turn: None,
                lurk: old.map(|f| f.lurk).unwrap_or_default(), // sein Busch vergeht noch
                walk: super::walk::Walk::default(),
            },
        };
        fg.generation = self.generation;
        fg
    }

    /// apply setzt den Wunsch w als Pose; eine Einmal-Animation bekommt die Länge ihres Blatts.
    pub fn apply(&mut self, fg: &mut Figure, w: &Want) {
        let (mut p, changed) = next(&fg.pose, w, self.now);
        if !changed {
            return;
        }
        if w.once {
            p.dur = self.duration(fg, &p);
        }
        fg.pose = p;
    }

    /// duration: Länge der eingestellten Einmal-Animation ab ihrem Einstieg.
    pub fn duration(&self, fg: &Figure, p: &Pose) -> f64 {
        let s = match fg.entry {
            Some(entry) => self.seconds_from(&fg.look.asset, &p.anim, entry),
            None => self.painted_seconds(&fg.look.asset, &p.anim),
        };
        s.unwrap_or(DEFAULT_ONCE)
    }

    /// warn meldet einen Fehler einmal je Schlüssel.
    pub fn warn(&mut self, k: WarnKey, err: &dyn std::fmt::Display) {
        if self.warned.get(&k).copied().unwrap_or(false) {
            return;
        }
        let (what, name) = (k.what.clone(), k.name.clone());
        self.warned.insert(k, true);
        k3c_platform::log::error(
            "❌ Figur ohne Grafik, sie bleibt unsichtbar",
            &[("art", &what), ("name", &name), ("err", &err)],
        );
    }
}
