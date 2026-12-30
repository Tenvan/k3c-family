//! Der Flug zwischen zwei Einstellungen (B-1462): Der Film ist eine durchlaufende Fahrt ohne Schnitt. Die Welt bleibt
//! dieselbe; die Kamera fliegt zur nächsten Stelle, unterwegs wird dort aufgebaut und der Tag läuft weiter.

use k3c_sim::state::{PlayerCommand, World};

use super::set::{self, Set};
use super::shots::{Anchor, ride};
use super::{Film, smooth};

/// Dauer eines Flugs: kürzester und längster in Takten (30 = 1 s) und Takte je Unit Strecke.
struct Pace {
    min: i64,
    max: i64,
    per_unit: f64,
}

const FILM: Pace = Pace {
    min: 60,
    max: 150,
    per_unit: 0.55,
};
/// Die Intros der Welten sind kurz, ihre Sätze folgen dichter aufeinander.
const TALE: Pace = Pace {
    min: 36,
    max: 75,
    per_unit: 0.45,
};
/// Bis zu diesem Abstand reitet der König selbst zum nächsten Platz, weiter weg steht er außer Sicht schon dort.
const WALK: f64 = 20.0;

/// Der laufende Flug.
pub(super) struct Flight {
    /// Kamerastelle, Maßstab und Stunde beim Abheben
    from: f64,
    zoom: f64,
    hour: f64,
    /// Ziel der Kamera, bis die nächste Einstellung aufgebaut ist
    to: f64,
    ticks: i64,
    done: i64,
}

/// Wo der Bezugspunkt `a` in der Welt `w` mit dem König bei `king` liegt.
pub(super) fn anchor_x(w: &World, king: f64, a: Anchor) -> f64 {
    match a {
        Anchor::Hub(dx) => w.hub_x + dx,
        Anchor::King(dx) => king + dx,
        Anchor::Camp(dx) => set::camp_x(w) + dx,
        Anchor::Portal(dx) => set::portal_x(w) + dx,
        Anchor::Wall(dx) => set::wall_x(w) + dx,
        Anchor::Glade(dx) => set::glade_x(w) + dx,
        Anchor::Lair(dx) => set::lair_x(w) + dx,
        Anchor::Gate(dx) => set::gate_x(w) + dx,
        Anchor::Site(kind, dx) => set::site_x(w, kind) + dx,
    }
}

impl Film {
    /// Hebt am Ende der Einstellung ab. Das Ziel zeigt ein Probeaufbau auf einer Kopie der Welt.
    pub(super) fn take_off(&mut self) {
        let next = &self.script[self.shot + 1];
        let king = Set::new(&mut self.isl, &self.data, self.king).king_x();
        let from = anchor_x(&self.isl.stages[0], king, self.shot().cam[1]);
        let mut trial = self.isl.clone();
        let mut set = Set::new(&mut trial, &self.data, self.king);
        (next.set)(&mut set);
        let at = set.king_x();
        let to = anchor_x(&trial.stages[0], at, next.cam[0]);
        let pace = if self.tale { TALE } else { FILM };
        #[allow(clippy::cast_possible_truncation)]
        let ticks = (((to - from).abs() * pace.per_unit) as i64).clamp(pace.min, pace.max);
        self.flight = Some(Flight {
            from,
            zoom: self.shot().zoom[1],
            hour: self.shot().hours[1],
            to,
            ticks,
            done: 0,
        });
    }

    /// Ein Takt des Flugs. Auf halbem Weg wird die nächste Einstellung aufgebaut; ihre Takte zählen von dort negativ
    /// auf 0 (Vorlauf).
    pub(super) fn fly(&mut self) {
        let Some(f) = self.flight.as_mut() else {
            return;
        };
        f.done += 1;
        let (done, ticks) = (f.done, f.ticks);
        if done == ticks / 2 {
            self.land_set(done - ticks);
        }
        if done >= ticks {
            self.flight = None;
            self.tick = 0;
        }
    }

    /// Baut die nächste Einstellung in der laufenden Welt auf. Ein naher König bleibt stehen und reitet hinüber.
    fn land_set(&mut self, tick: i64) {
        self.shot += 1;
        self.tick = tick;
        let shot = self.shot();
        let mut set = Set::new(&mut self.isl, &self.data, self.king);
        let was = set.king_x();
        set.hour(shot.hours[0]);
        (shot.set)(&mut set);
        let goal = set.king_x();
        self.walk = None;
        if (goal - was).abs() < WALK {
            set.king(was, if goal < was { -1 } else { 1 });
            self.walk = Some(goal);
        }
    }

    /// Befehl an den König, solange er noch unterwegs zu seinem Platz ist.
    pub(super) fn walking(&mut self) -> Option<PlayerCommand> {
        let goal = self.walk?;
        let x = Set::new(&mut self.isl, &self.data, self.king).king_x();
        if (goal - x).abs() < 0.6 {
            self.walk = None;
            return None;
        }
        Some(ride(if goal < x { -1.0 } else { 1.0 }, true))
    }

    /// Kamera im Flug: Stelle und Maßstab zwischen Start und Ziel, `to` ist das Ziel im Bild.
    pub(super) fn flight_view(&self, live: impl Fn(Anchor) -> f64, alpha: f64) -> Option<(f64, f64)> {
        let f = self.flight.as_ref()?;
        let p = smooth((f.done as f64 - 1.0 + alpha) / f.ticks as f64);
        let shot = self.shot();
        let (to, near) = if f.done < f.ticks / 2 {
            (f.to, self.script[self.shot + 1].zoom[0])
        } else {
            (live(shot.cam[0]), shot.zoom[0])
        };
        Some((f.from + (to - f.from) * p, f.zoom + (near - f.zoom) * p))
    }

    /// Die Stunde im Flug: läuft stetig vorwärts, über die Nacht hinaus in den Morgen.
    pub(super) fn flight_hour(&self) -> Option<f64> {
        let f = self.flight.as_ref()?;
        let next = if f.done < f.ticks / 2 {
            self.script[self.shot + 1].hours[0]
        } else {
            self.shot().hours[0]
        };
        let next = if next < f.hour - 1.0 { next + 4.0 } else { next };
        let p = smooth(f.done as f64 / f.ticks as f64);
        Some(f.hour + (next - f.hour) * p)
    }
}
