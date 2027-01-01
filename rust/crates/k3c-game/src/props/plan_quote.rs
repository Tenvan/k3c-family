//! B-1472: das Preisschild an Zahlzielen ohne eigene Anzeige (`economy/quote.rs`), für den Monarchen der Ansicht.
use k3c_sim::economy::quote::{QuoteKind, hidden_quote};
use k3c_sim::state::World;

use super::data::resource_name;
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
        // B-1490: am Kauf-Stand steht, was man wie viel bekommt
        let deal = match (&q.what, w.vals.as_ref(), w.merchant.as_ref()) {
            (QuoteKind::Buy, Some(v), Some(m)) => format!(
                "{}: {} {}",
                self.lang.say("Kaufen"),
                v.economy.merchant.material,
                resource_name(self.lang, &m.resource).unwrap_or_default()
            ),
            _ => String::new(),
        };
        let name = match &q.what {
            // Ralf 27.12.: an Baum und Stein nur die Münzen, kein Text
            QuoteKind::Gather => "",
            QuoteKind::Train(kind) => match kind.as_str() {
                "miner" => self.lang.say("Bergmann"),
                "builder" => self.lang.say("Baumeister"),
                "craftsman" => self.lang.say("Geselle"),
                _ => self.lang.say("Ausbildung"),
            },
            QuoteKind::Sword => self.lang.say("Schwert"),
            QuoteKind::Buy => &deal,
            QuoteKind::Hermit => self.lang.say("Einsiedler"),
        };
        self.offer(q.x, &Offer::coins((q.price, q.paid), name, GOLD));
    }
}
