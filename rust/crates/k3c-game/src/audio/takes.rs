//! Fassungen eines Klangs: Neben dem Grund-Klang `<slot>` nennt das Register `<slot>:2` bis `<slot>:5`. Sie klingen reihum,
//! damit schnelles Blättern und viele Münzen nicht rattern; ohne Zufall, damit derselbe Ablauf immer gleich klingt.

use std::collections::BTreeMap;

/// Die höchste Nummer einer Fassung.
const MOST: usize = 5;

/// Ein Grund-Klang mit weiteren Fassungen.
#[derive(Debug, Default)]
struct Round {
    /// Slots ab `:2` ohne Lücke; für einen, den es nicht gibt, spielt das Gerät den Grund-Klang
    more: Vec<String>,
    /// was als Nächstes dran ist, 0 = Grund-Klang
    next: usize,
}

/// Wer in jeder Reihe dran ist. Die Namen stehen fertig da, im Takt entsteht kein neuer.
#[derive(Debug, Default)]
pub struct Takes(BTreeMap<String, Round>);

impl Takes {
    /// Die Reihen aus den Effekt-Slots des Registers.
    pub fn new(effects: &BTreeMap<String, String>) -> Takes {
        let mut rounds: BTreeMap<String, Round> = BTreeMap::new();
        for slot in effects.keys() {
            let Some((base, nr)) = slot.rsplit_once(':') else {
                continue;
            };
            let Some(nr) = nr.parse().ok().filter(|n| (2..=MOST).contains(n)) else {
                continue;
            };
            let more = &mut rounds.entry(base.to_string()).or_default().more;
            for n in more.len() + 2..=nr {
                more.push(format!("{base}:{n}"));
            }
        }
        Takes(rounds)
    }

    /// Der Slot, der für den Grund-Klang `slot` jetzt dran ist.
    pub fn due<'a>(&'a self, slot: &'a str) -> &'a str {
        let round = self.0.get(slot);
        round
            .and_then(|r| r.more.get(r.next.checked_sub(1)?))
            .map_or(slot, String::as_str)
    }

    /// Der Klang ist gestartet: die nächste Fassung ist dran.
    pub fn played(&mut self, slot: &str) {
        if let Some(r) = self.0.get_mut(slot) {
            r.next = (r.next + 1) % (r.more.len() + 1);
        }
    }
}
