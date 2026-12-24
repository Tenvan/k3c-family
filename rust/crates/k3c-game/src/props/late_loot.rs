//! Beute eines Zaubers: Die Simulation legt Münzen und Funde sofort beim Wirken ab, im Bild fliegt der Zauber noch. Was bis
//! dahin durch ihn in seinem Umkreis neu entsteht, erscheint darum erst beim Einschlag (`art::spelltime`), in beiden Bildhälften
//! zugleich. Nur Darstellung: Aufheben darf ein König es vorher.

use k3c_sim::state::World;

use crate::art::spelltime::Blasts;
use crate::view::frame::Event;

/// So weit über den Umkreis des Zaubers hinaus streut die Beute (Units, `scatter_coins` der Simulation).
const SCATTER: f64 = 1.6;

/// Verborgene Beute einer Stufe.
#[derive(Clone, Debug, Default)]
pub struct LateLoot {
    /// Nummer und Darstellungszeit (`ShowClock`), ab der sie zu sehen ist
    list: Vec<(i64, f64)>,
    /// Erste freie Nummer nach dem letzten Takt; alles darüber ist neu. `None` vor dem ersten.
    next: Option<i64>,
    blasts: Blasts,
}

impl LateLoot {
    /// Merkt die neue Beute der Zauber dieses Takts und vergisst, was erschienen ist.
    pub fn update<'a>(&mut self, w: &World, clock: f64, events: impl Iterator<Item = &'a Event>) {
        let first = self.next.replace(w.next_id).unwrap_or(w.next_id);
        if first > w.next_id {
            self.list.clear(); // anderer Spielstand
            self.blasts.clear();
        }
        self.list.retain(|(_, until)| *until > clock);
        self.blasts.note(events.map(|e| &e.data), clock);
        if self.blasts.is_empty() {
            return;
        }
        let coins = w.coins.iter().map(|c| (c.id, c.x));
        let finds = w.pickups.iter().map(|p| (p.id, p.x));
        for (id, x) in coins.chain(finds).filter(|(id, _)| *id >= first) {
            let wait = self.blasts.wait(x, SCATTER, clock);
            if wait > 0.0 {
                self.list.push((id, clock + wait));
            }
        }
    }

    /// Nummern der Beute, die zur Zeit `clock` noch verborgen ist.
    pub fn hidden(&self, clock: f64) -> impl Iterator<Item = i64> + '_ {
        self.list.iter().filter(move |(_, until)| *until > clock).map(|l| l.0)
    }
}
