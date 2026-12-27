//! B-1472: das Preisschild an Zahlzielen ohne eigene Anzeige (`economy/quote.rs`), für den Monarchen der Ansicht.
use k3c_sim::economy::quote::{QuoteKind, hidden_quote};
use k3c_sim::state::World;

use super::plan::{GOLD, Planner};
use super::plan_cost::Offer;

impl Planner {
    pub fn quote(&mut self, w: &World) {
        let Some(p) = self.viewer.and_then(|i| w.players.get(i)) else {
            return;
        };
        let Some(q) = w.vals.as_ref().and_then(|v| hidden_quote(w, v, None, p)) else {
            return;
        };
        let name = match &q.what {
            // Ralf 27.12.: an Baum und Stein nur die Münzen, kein Text
            QuoteKind::Gather => "",
            QuoteKind::Train(kind) => match kind.as_str() {
                "miner" => "Bergmann",
                "builder" => "Baumeister",
                "craftsman" => "Geselle",
                _ => "Ausbildung",
            },
            QuoteKind::Sword => "Schwert",
            QuoteKind::Buy => "Kaufen",
            QuoteKind::Hermit => "Einsiedler",
        };
        self.offer(q.x, &Offer::coins((q.price, q.paid), name, GOLD));
    }
}
