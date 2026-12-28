//! Zahlziele der Kampfvariante (Port des ersten Teils von `engine/sim/combat.go`, docs/rules/kampf.md § 3): Schild an der
//! Burg (Zahlziel `shield`), Auslöser am äußersten Tor (`trigger`, je Seite) und Banner (`banner`, je Monarch an jedem
//! Tor). Zahlziele laufen über `input.pay` (economy.go › findPayTarget). Kein rng.

use serde::{Deserialize, Serialize};

use super::data::{CombatMode, combat_mode};
use super::retinue::{any_free, banner_spot, both};
use super::squad::{free_warriors, leaders_of, recall_groups, send_groups, take_banner};
use super::{squad_target, troop_side};
use crate::economy::clear_pending;
use crate::state::common::outer_wall;
use crate::state::links::{count_fetching, crowned};
use crate::state::{Player, Site, Troop, World, WorldValues};

/// Die Art eines Zahlziels der Kampfvariante (Go: `CombatSpot.Kind` als Text).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum SpotKind {
    /// Schild an der Burg.
    #[default]
    #[serde(rename = "shield")]
    Shield,
    /// Auslöser am äußersten Tor.
    #[serde(rename = "trigger")]
    Trigger,
    /// Banner eines Monarchen.
    #[serde(rename = "banner")]
    Banner,
    /// B-1545: Bauplatz eines Schnellreiseportals.
    #[serde(rename = "gate")]
    Gate,
}

impl SpotKind {
    /// Der Text der Art wie in Go (`"shield"`, `"trigger"`, `"banner"`).
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Shield => "shield",
            Self::Trigger => "trigger",
            Self::Banner => "banner",
            Self::Gate => "gate",
        }
    }
}

/// Go: `CombatSpot`, ein Zahlziel der Kampfvariante; `side` -1 links, 1 rechts, 0 an der Burg.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct CombatSpot {
    #[serde(rename = "kind")]
    pub kind: SpotKind,
    #[serde(rename = "side")]
    pub side: i64,
    #[serde(rename = "x")]
    pub x: f64,
}

impl CombatSpot {
    /// Go: `CombatSpot.key`: der Zahl-Schlüssel des Ziels; das Banner gehört je Monarch (Anzahlungen vermischen sich
    /// nicht): `banner:<Index>:<Seite>`, sonst `<Art>:<Seite>`.
    pub fn key(&self, p: &Player) -> String {
        if self.kind == SpotKind::Banner {
            format!("banner:{}:{}", p.index, self.side)
        } else {
            format!("{}:{}", self.kind.as_str(), self.side)
        }
    }

    /// Go: `CombatSpot.NearOf`: Steht `p` in Zahl-Reichweite (+1 Unit) des Ziels? Das Spiel prüft es vor `state_for`.
    pub fn near_of(&self, v: &WorldValues, p: &Player) -> bool {
        (self.x - p.x).abs() <= v.economy.pay_range_units + 1.0
    }

    /// Go: `CombatSpot.StateFor`: der Zahlstand des Ziels für `p`; lesend, ändert die Welt nicht.
    pub fn state_for(&self, w: &World, v: &WorldValues, p: &Player) -> CombatSpotState {
        CombatSpotState {
            price: combat_cost(v, self.kind),
            paid: w.combat.paid.get(&self.key(p)).copied().unwrap_or(0),
            payable: combat_payable(w, v, p, self),
            near: self.near_of(v, p),
            recall: self.kind == SpotKind::Trigger && recalls(w, v, self.side as f64),
        }
    }
}

/// Go: `CombatSpotState`, der Zahlstand eines Zahlziels für den Monarchen `p` (Anzeige im Spiel, B-939): Preis in Münzen,
/// bereits gezahlter Betrag, ob `p` hier gerade zahlen kann (`combat_payable`) und ob `p` in Zahl-Reichweite plus einer
/// Unit Anzeige-Spielraum steht.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct CombatSpotState {
    pub price: i64,
    pub paid: i64,
    pub payable: bool,
    pub near: bool,
    /// Das Horn ruft gerade zurück, statt loszuschicken (NW10.1).
    pub recall: bool,
}

/// Go: `CombatSpots`: die Zahlziele der Kampfvariante der Stufe (Auslöser und Banner nur an einem gebauten Tor). Mit nativen
/// Regeln stehen in `groups` Horn und Banner nebeneinander (NW10.1).
pub fn combat_spots(w: &World, v: &WorldValues) -> Vec<CombatSpot> {
    let c = &v.economy.combat;
    let mut out = Vec::with_capacity(5);
    out.extend(crate::portal::gates::build_spots(w, v));
    let mut kind = SpotKind::Trigger;
    if combat_mode(v) == CombatMode::General {
        kind = SpotKind::Banner;
    } else if shields_unlocked(w, v) {
        out.push(CombatSpot {
            kind: SpotKind::Shield,
            side: 0,
            x: w.hub_x + c.shield_offset_units,
        });
    }
    for side in [-1.0, 1.0] {
        if let Some(wall) = outer_wall(w, side) {
            let x = gate_spot_x(w, v, wall, side);
            out.push(CombatSpot {
                kind,
                side: side as i64,
                x,
            });
            if both(v) {
                out.push(banner_spot(w, v, wall, side, x));
            }
        }
    }
    out
}

/// Go: `shieldsUnlocked`: Schilde (Zahlstelle und Gestell) gibt es erst ab Hub-Stufe `shieldMinHubLevel` (B-942); nur in
/// groups.
pub fn shields_unlocked(w: &World, v: &WorldValues) -> bool {
    combat_mode(v) == CombatMode::Groups && w.hub_level >= v.economy.combat.shield_min_hub_level
}

/// Go: `ShieldRack`: Das Gestell neben der Burg ist sichtbar (Schilde sind baubar) und trägt `stack` gebaute, noch nicht
/// abgeholte Schilde (höchstens `shieldStackMax`); `x` ist die Zahlstelle des Schilds (B-942, Anzeige). Ergebnis
/// `(x, stack, visible)`.
pub fn shield_rack(w: &World, v: &WorldValues) -> (f64, i64, bool) {
    if !shields_unlocked(w, v) {
        return (0.0, 0, false);
    }
    let c = &v.economy.combat;
    (
        w.hub_x + c.shield_offset_units,
        w.combat.shields.min(c.shield_stack_max),
        true,
    )
}

/// Go: `gateSpotX`: Ort von Auslöser und Banner, `gateOutUnits` außerhalb (vor) dem äußersten Tor der Seite; liegt dort ein
/// Bauplatz näher als `spotClearUnits`, rückt das Ziel hinter ihn nach außen (B-941).
pub fn gate_spot_x(w: &World, v: &WorldValues, wall: &Site, side: f64) -> f64 {
    clear_of_sites(w, v, wall, side, wall.x + side * v.economy.combat.gate_out_units)
}

/// Rückt den Ort `x` vor dem Tor `wall` nach außen, bis kein Bauplatz näher als `spotClearUnits` liegt.
pub(super) fn clear_of_sites(w: &World, v: &WorldValues, wall: &Site, side: f64, mut x: f64) -> f64 {
    let c = &v.economy.combat;
    for _ in &w.sites {
        let mut moved = false;
        for s in &w.sites {
            if s.id != wall.id && !s.ruin && (s.x - x).abs() < c.spot_clear_units && (s.x - wall.x) * side >= 0.0 {
                x = s.x + side * c.spot_clear_units;
                moved = true;
            }
        }
        if !moved {
            break;
        }
    }
    x.min(w.width_units).max(0.0) // am Levelrand bleibt das Ziel erreichbar (Review KS7)
}

/// Go: `combatSpotNear`: das Zahlziel in Zahl-Reichweite von `x`, auch wenn es gerade nichts nimmt.
pub fn combat_spot_near(w: &World, v: &WorldValues, x: f64) -> bool {
    combat_spots(w, v)
        .iter()
        .any(|s| (s.x - x).abs() <= v.economy.pay_range_units)
}

/// Go: `combatTarget`: das Zahlziel, das für den Monarchen `p` gerade Münzen nimmt, sonst `None`.
pub fn combat_target(w: &World, v: &WorldValues, p: &Player) -> Option<CombatSpot> {
    let mut best: Option<CombatSpot> = None;
    for s in combat_spots(w, v) {
        if (s.x - p.x).abs() > v.economy.pay_range_units || !combat_payable(w, v, p, &s) {
            continue;
        }
        if best.is_none_or(|b| (s.x - p.x).abs() < (b.x - p.x).abs()) {
            best = Some(s);
        }
    }
    best
}

/// Go: `combatPayable`: Schild nur, solange ein freier Soldat da ist; Auslöser nur mit einer Gruppe der Seite; Banner nur
/// ohne Banner, mit nativen Regeln in `groups` nur, wenn die Seite einen freien Kämpfer hat.
pub fn combat_payable(w: &World, v: &WorldValues, p: &Player, s: &CombatSpot) -> bool {
    match s.kind {
        SpotKind::Shield => {
            w.combat.shields < v.economy.combat.shield_stack_max
                && w.combat.shields + count_fetching(w) < free_warriors(w).len() as i64
        }
        SpotKind::Trigger if both(v) && horn_locked(w, v, s.side as f64) => false,
        SpotKind::Trigger => recalls(w, v, s.side as f64) || trigger_useful(w, v, s),
        SpotKind::Gate => true,
        SpotKind::Banner => p.banner == 0 && crowned(p) && (!both(v) || any_free(w, v, s.side as f64)),
    }
}

/// Go: `triggerUseful`: Eine Gruppe der Seite steht am Tor und hat ein Ziel (gegen Gegner oder Portal voraus).
pub fn trigger_useful(w: &World, v: &WorldValues, s: &CombatSpot) -> bool {
    leaders_of(w, s.side as f64)
        .into_iter()
        .any(|li| w.troops[li].sortie == 0.0 && squad_target(w, v, s.x, s.side as f64, true).is_some())
}

/// Was am Horn zum Signal fehlt (B-1243, nur für die Anzeige).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TriggerNeed {
    /// Kein Führer, Schilde gibt es erst ab dieser Hub-Stufe.
    HubLevel(i64),
    /// Kein Führer, aber ein Krieger holt sein Schild.
    Fetching,
    /// Kein Führer und kein freier Krieger auf dieser Seite.
    Warrior,
    /// Kein Führer, aber ein freier Krieger.
    Shield,
    /// Alle Gruppen der Seite sind gerade ausgerückt.
    Away,
    /// Eine Gruppe steht bereit, hat aber kein Ziel.
    Target,
}

/// Der erste fehlende Schritt am Horn `s`; `None`, wenn es Münzen nimmt oder nach dem Rückruf nur kurz gesperrt ist.
/// Rein lesend.
pub fn trigger_need(w: &World, v: &WorldValues, s: &CombatSpot) -> Option<TriggerNeed> {
    let side = s.side as f64;
    let locked = both(v) && horn_locked(w, v, side);
    if s.kind != SpotKind::Trigger || (!locked && (recalls(w, v, side) || trigger_useful(w, v, s))) {
        return None;
    }
    let leaders = leaders_of(w, side);
    if leaders.is_empty() {
        // Führer wird, wer hier wacht: Krieger der anderen Seite helfen diesem Horn nicht
        let here = |t: &Troop| troop_side(w, t) == side;
        let free = free_warriors(w).into_iter().any(|ti| here(&w.troops[ti]));
        return Some(if !shields_unlocked(w, v) {
            TriggerNeed::HubLevel(v.economy.combat.shield_min_hub_level)
        } else if w.troops.iter().any(|t| t.shield_fetch && here(t)) || (free && w.combat.shields > 0) {
            TriggerNeed::Fetching
        } else if free {
            TriggerNeed::Shield
        } else {
            TriggerNeed::Warrior
        });
    }
    if leaders.iter().all(|&li| w.troops[li].sortie != 0.0) {
        return Some(TriggerNeed::Away);
    }
    squad_target(w, v, s.x, side, true)
        .is_none()
        .then_some(TriggerNeed::Target)
}

/// NW10.1: Ruft das Horn der Seite zurück? Ja, solange dort eine Gruppe unterwegs ist (nur native Regeln).
pub fn recalls(w: &World, v: &WorldValues, side: f64) -> bool {
    both(v) && leaders_of(w, side).into_iter().any(|li| w.troops[li].sortie != 0.0)
}

/// Das letzte Signal des Horns ist noch keine `recallSeconds` her.
fn horn_locked(w: &World, v: &WorldValues, side: f64) -> bool {
    w.combat.horn_at[side_index(side)].is_some_and(|at| w.time - at < v.folk.recall_seconds)
}

/// Stelle der Seite in `CombatRuntime::horn_at`.
pub(super) fn side_index(side: f64) -> usize {
    usize::from(side > 0.0)
}

/// Go: `combatCost`: der Preis des Zahlziels dieser Art in Münzen.
pub fn combat_cost(v: &WorldValues, kind: SpotKind) -> i64 {
    let c = &v.economy.combat;
    match kind {
        SpotKind::Shield => c.shield_cost,
        SpotKind::Trigger => c.trigger_cost,
        SpotKind::Banner => c.banner_cost,
        SpotKind::Gate => c.gate_cost,
    }
}

/// Go: `payCombat`: nimmt eine Münze am Zahlziel `s` von Monarch `pi`; ist der Preis voll, wirkt es (Schild vergeben,
/// Gruppen los, Banner aufnehmen).
pub fn pay_combat(w: &mut World, v: &WorldValues, pi: usize, s: &CombatSpot) {
    let key = s.key(&w.players[pi]);
    let paid = w.combat.paid.entry(key.clone()).or_insert(0);
    *paid += 1;
    if *paid < combat_cost(v, s.kind) {
        return;
    }
    w.combat.paid.remove(&key);
    clear_pending(&mut w.players[pi]);
    match s.kind {
        SpotKind::Shield => w.combat.shields += 1,
        SpotKind::Trigger if recalls(w, v, s.side as f64) => recall_groups(w, s.side as f64),
        SpotKind::Trigger => send_groups(w, v, s.side as f64),
        SpotKind::Banner => take_banner(w, pi, s.side),
        SpotKind::Gate => w.gates.push(s.x),
    }
}

/// Go: `refundCombat`: zieht bis zu `amount` Münzen vom Zahlziel `key` (`"trigger:-1"`) zurück und liefert die Anzahl.
pub fn refund_combat(w: &mut World, key: &str, amount: i64) -> i64 {
    let back = amount.min(w.combat.paid.get(key).copied().unwrap_or(0));
    if back > 0
        && let Some(paid) = w.combat.paid.get_mut(key)
    {
        *paid -= back;
    }
    back
}
