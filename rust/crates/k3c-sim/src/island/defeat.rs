//! Niederlage-Modi der Raum-Optionen (Port von `engine/sim/island_defeat.go`, B-102, docs/rules/stufen.md § 4, kampf.md § 6):
//! Fällt die Burg einer Stufe, wirkt der Modus der Insel (`Options.defeat`), das Spiel endet dadurch nie. Welten ohne Insel
//! (Campaign, Golden-Läufe) behalten den Stufenverlust. Das Spielende kommt nur durch Kronenraub (crown.go).
//!
//! Die Insel steht in Rust nicht in der Stufe (Zustandsmodell, Entscheidung 4): Die Funktionen bekommen den `IslandRef` der
//! Stufe. Der Vorrat liegt während ihres Schritts in der Stufe (Entscheidung 5), Gold der Spieler anderer Stufen erreicht
//! sie über `IslandRef::purses`: Die Insel schreibt es in `put_stage_ref` zurück, am selben Punkt der Reihenfolge wie in Go
//! (keine Stufe rechnet dazwischen).
//!
//! Mit nativen Regeln (B-1435) nennt `castleFallen` die gefallene Burg und den Verlust (`fall_event`), und jede andere Stufe
//! mit König bekommt dieselbe Meldung (`spread_news`), ebenso den Kronenraub, der die Partie beendet.

use k3c_data::hub::Stock;
use serde_json::Value;

use crate::state::island_ref::{Purse, protected_night};
use crate::state::links::{crowned, emit, values};
use crate::state::{Event, IslandRef, World};
use crate::world::castle_losses;

use super::Island;

/// Go: `defeatLosses` wählt die Verluste eines Burgfalls nach dem Niederlage-Modus.
pub fn defeat_losses(w: &mut World, isl: Option<&mut IslandRef>) {
    match isl {
        Some(i) if i.defeat_resources => resource_losses_in_stage(w, i),
        _ => castle_losses(w), // stage, ohne Insel (Campaign, Golden-Läufe) immer
    }
}

/// Go: `resourceLosses` (Insel ruht zwischen den Schritten): Gold aller Spieler der Insel und der Vorrat je −50 %; Bauten
/// und Truppen bleiben.
pub fn resource_losses(isl: &mut Island) {
    halve_stock(&mut isl.stock);
    for w in &mut isl.stages {
        w.players.iter_mut().for_each(|p| p.gold /= 2);
    }
}

/// Go: `resourceLosses` während des Schritts der Stufe `w`: Der Vorrat der Insel liegt in `w.stock`, `w.players` sind die
/// Spieler dieser Stufe; die der anderen Stufen halbiert `Island::put_stage_ref`.
pub fn resource_losses_in_stage(w: &mut World, isl: &mut IslandRef) {
    halve_stock(&mut w.stock);
    crate::economy::spill::halve_spill(&mut w.spill);
    w.players.iter_mut().for_each(|p| p.gold /= 2);
    isl.purses.iter_mut().for_each(|p| p.gold /= 2);
}

/// Das Ereignis `castleFallen`, vor den Verlusten gebaut. Mit nativen Regeln nennt es die Burg (`depth`, `biome`, `name`) und
/// was gleich verloren geht: `gold` die Könige, die Gold verlieren, `stock` den Vorrat, `hub` Bauten und Truppen.
pub fn fall_event(w: &World, isl: Option<&IslandRef>) -> Event {
    let mut ev = Event::new();
    ev.insert("type".to_string(), "castleFallen".into());
    if !values(w).native_rules {
        return ev;
    }
    let safe = protected_night(w, isl);
    let whole = isl.filter(|i| i.defeat_resources); // Gold der ganzen Insel statt des Hubs
    let mut gold: Vec<(i64, i64)> = w.players.iter().map(|p| (p.index, p.gold)).collect();
    gold.extend(whole.iter().flat_map(|i| &i.purses).map(|p| (p.player, p.gold)));
    gold.retain(|(_, n)| !safe && *n > 0);
    gold.sort_unstable();
    let losers: Vec<Value> = gold.into_iter().map(|(i, _)| i.into()).collect();
    ev.insert("depth".to_string(), w.biome.depth.into());
    ev.insert("biome".to_string(), w.biome.id.as_str().into());
    ev.insert("name".to_string(), w.biome.name.as_str().into());
    ev.insert("gold".to_string(), losers.into());
    ev.insert("stock".to_string(), (!safe && w.stock != Stock::default()).into());
    ev.insert("hub".to_string(), (!safe && whole.is_none()).into());
    ev
}

/// Ist das Ereignis nur die Meldung aus einer anderen Stufe (`far`)? Zähler und Protokolle überspringen sie.
pub fn is_far(ev: &Event) -> bool {
    ev.get("far").is_some_and(|v| v == true)
}

/// Meldet jeden Burgfall und jeden Kronenraub des Takts auch den Königen in den anderen Stufen, dort mit `far`.
pub(super) fn spread_news(isl: &mut Island) {
    let told = |ev: &&Event| {
        ev.get("type")
            .is_some_and(|t| t == "castleFallen" || t == "crownStolen")
    };
    let native = isl.stages.iter().enumerate().filter(|(_, w)| values(w).native_rules);
    let news: Vec<(usize, Event)> = native
        .flat_map(|(i, w)| w.events.iter().filter(told).map(move |ev| (i, ev.clone())))
        .collect();
    for (i, mut ev) in news {
        ev.remove("x"); // der Ort gilt nur in der eigenen Stufe
        ev.insert("far".to_string(), true.into());
        let others = isl.stages.iter_mut().enumerate().filter(|(j, _)| *j != i);
        for (_, w) in others.filter(|(_, w)| !w.players.is_empty()) {
            w.events.push(ev.clone());
        }
    }
}

impl Island {
    /// Die Beutel aller Könige außer denen der Stufe `i` (`IslandRef::purses`).
    pub(super) fn purses_except(&self, i: usize) -> Vec<Purse> {
        let others = self.stages.iter().enumerate().filter(|(j, _)| *j != i);
        others
            .flat_map(|(_, w)| &w.players)
            .map(|p| Purse {
                player: p.index,
                gold: p.gold,
                pays: crowned(p) && !p.free,
            })
            .collect()
    }

    /// Schreibt zurück, was die Stufe `i` von den Beuteln der anderen Stufen übrig ließ.
    pub(super) fn put_purses(&mut self, i: usize, purses: &[Purse]) {
        let others = self.stages.iter_mut().enumerate().filter(|(j, _)| *j != i);
        for p in others.flat_map(|(_, w)| &mut w.players) {
            if let Some(left) = purses.iter().find(|q| q.player == p.index) {
                p.gold = left.gold;
            }
        }
    }
}

/// Go: `gameOver`: Kronenraub, komplett verloren. Die Insel endet (`Island::over`), `step_island` rechnet danach nichts
/// mehr, damit Spieler in allen Stufen dasselbe Ende sehen. Dass der letzte Spielstand unverändert bleibt, sichert der
/// Raum (B-344).
pub fn game_over(w: &mut World, isl: Option<&mut IslandRef>) {
    if let Some(i) = isl {
        i.over = true;
    }
    let mut ev = Event::new();
    ev.insert("cause".to_string(), "crown".into());
    emit(w, "gameOver", ev);
}

/// Go: `halveStock` halbiert jeden Posten ganzzahlig (Rundung zur Null).
pub fn halve_stock(s: &mut Stock) {
    *s = Stock {
        wood: s.wood / 2,
        stone: s.stone / 2,
        copper: s.copper / 2,
        iron: s.iron / 2,
        crystal: s.crystal / 2,
    };
}
