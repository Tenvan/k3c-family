//! Kauf des Welt-Reittiers am Gatter (RU62.8, B-970): Der Monarch wirft mit der Zahlen-Taste `price` Münzen auf einmal ein
//! und reitet danach das Welt-Reittier. Zu wenig Münzen oder schon gekauft: abgelehnt, nichts wird abgezogen. Das Gatter
//! bleibt für den anderen Monarchen offen. Das alte Tier bleibt im Gatter stehen, der Rücktausch kostet nichts (B-1579); im selben Takt kaufen beide in der Reihenfolge der Spieler-Indizes.
use serde_json::json;

use crate::events::emit;
use crate::state::World;
use crate::state::common::event;

/// Der Zahl-Teil am Gatter für den lebenden Monarchen `pi`. `pay` ist die gehaltene Taste, `pressed` ihr erster Takt (nur
/// dann kommt die Ablehnung als Ereignis, einmal je Druck). Liefert `true`, wenn der Monarch in Reichweite des Gatters
/// steht: dann wirft die normale Zahlung keine Münze (sie fiele sonst auf den Boden). Ohne Gatter immer `false`.
pub fn step_gate(w: &mut World, pi: usize, pay: bool, pressed: bool) -> bool {
    let Some(g) = w.mount_gate.as_ref() else {
        return false;
    };
    let (gx, range) = (g.x, g.range);
    let p = &w.players[pi];
    let (mount, price) = g.stands_for(p.index);
    if (p.x - gx).abs() > range {
        return false;
    }
    // Nur der Tastendruck am Gatter zählt: wer die Taste gehalten hineinläuft, kauft nicht ungewollt.
    if !pay || !pressed {
        return true;
    }
    let (index, x) = (p.index, p.x);
    if p.mount == mount {
        if pressed {
            emit(
                w,
                "mountRejected",
                event(json!({"player": index, "x": x, "reason": "owned"})),
            );
        }
    } else if p.gold < price {
        if pressed {
            emit(
                w,
                "mountRejected",
                event(json!({"player": index, "x": x, "reason": "coins"})),
            );
        }
    } else {
        let id = mount.to_string();
        let p = &mut w.players[pi];
        p.gold -= price;
        let old = std::mem::replace(&mut p.mount, id.clone());
        if let Some(g) = w.mount_gate.as_mut() {
            g.left.insert(index, old);
        }
        let what = if price > 0 { "mountBought" } else { "mountSwapped" };
        emit(
            w,
            what,
            event(json!({"player": index, "x": x, "mount": id, "price": price})),
        );
    }
    true
}
