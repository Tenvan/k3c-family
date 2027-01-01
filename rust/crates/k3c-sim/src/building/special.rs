//! Besondere Bauten je Welt (B-1418, docs/rules/materialien-gebaeude.md § 3.5), nur native Regeln: acht Häuser im Hub, die
//! nur eine Welt hat (`overrides.buildings.<bau>.hubSite` der Welt-Datei) und die nur an der Oberfläche stehen. Hier liegen
//! die Liste, der Takt, der Druck der Zahltaste und gemeinsame Hilfen, jede Wirkung hat ihr eigenes Modul. Die Werte kommen
//! aus data/buildings.json › `special`, der Zustand steht in `World::special` (`state/special.rs`).

use serde_json::json;

use super::{drum_tower, king_sword, nile_gauge, round_table, sphinx, sun_temple, tea_house, wizard_tower};
use crate::economy::find_pay_target;
use crate::enemies::is_wave_enemy;
use crate::events::{emit, unit_x};
use crate::state::common::{event, outer_wall, sign};
use crate::state::island_ref::IslandRef;
use crate::state::special::SpecialData;
use crate::state::{Enemy, Player, Site, World, WorldValues};

pub const SPHINX: &str = "sphinx";
pub const NILE_GAUGE: &str = "nileGauge";
pub const SUN_TEMPLE: &str = "sunTemple";
pub const DRUM_TOWER: &str = "drumTower";
pub const TEA_HOUSE: &str = "teaHouse";
pub const SWORD_STONE: &str = "swordStone";
pub const ROUND_TABLE: &str = "roundTable";
pub const WIZARD_TOWER: &str = "wizardTower";

pub const SPECIALS: [&str; 8] = [
    SPHINX,
    NILE_GAUGE,
    SUN_TEMPLE,
    DRUM_TOWER,
    TEA_HOUSE,
    SWORD_STONE,
    ROUND_TABLE,
    WIZARD_TOWER,
];

pub fn is_special(kind: &str) -> bool {
    SPECIALS.contains(&kind)
}

/// Bedient ihn ein Monarch mit der Zahltaste?
pub fn takes_press(kind: &str) -> bool {
    matches!(kind, DRUM_TOWER | TEA_HOUSE | SWORD_STONE | ROUND_TABLE)
}

/// Ort und Werte des Baus `kind`, wenn er in dieser Stufe steht.
pub(super) fn standing<'a>(w: &World, v: &'a WorldValues, kind: &str) -> Option<(f64, &'a SpecialData)> {
    let s = w.sites.iter().find(|s| s.kind == kind && s.state == "built")?;
    Some((s.x, v.special.get(kind)?))
}

/// Die Tore beider Seiten (links, rechts): die äußerste Mauer, ohne Mauer der Rand der Burg.
pub(super) struct Gates {
    hub: f64,
    at: [f64; 2],
}

impl Gates {
    pub fn of(w: &World, v: &WorldValues) -> Self {
        let edge = |side: f64| outer_wall(w, side).map_or(w.hub_x + side * v.hub.castle_radius_units, |s| s.x);
        Self {
            hub: w.hub_x,
            at: [edge(-1.0), edge(1.0)],
        }
    }

    /// Seite von `x` und Abstand vor ihrem Tor, dahinter negativ.
    pub fn before(&self, x: f64) -> (f64, f64) {
        let side = if x < self.hub { -1.0 } else { 1.0 };
        (side, (x - self.at[usize::from(side > 0.0)]) * side)
    }
}

/// Ein Gegner einer Welle, der noch angreift.
pub(super) fn attacks(e: &Enemy) -> bool {
    e.hp > 0.0 && !e.fleeing && is_wave_enemy(e)
}

/// Der Takt aller besonderen Bauten einer Stufe, nach den Monarchen und vor Truppen und Gegnern.
pub fn step(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, dt: f64) {
    if !v.native_rules || w.biome.depth > 0 || !(w.sites.iter().chain(&w.parked)).any(|s| is_special(&s.kind)) {
        return;
    }
    drum_tower::step(w, v, dt);
    nile_gauge::step(w, v);
    wizard_tower::step(w, v, isl);
    tea_house::step(w, v, dt);
    sun_temple::step(w, v, dt);
    sphinx::step(w, v);
}

/// Nimmt der Bau `kind` gerade einen Druck von `p`?
fn is_open(w: &World, v: &WorldValues, kind: &str, d: &SpecialData, p: &Player) -> bool {
    match kind {
        DRUM_TOWER => drum_tower::is_open(w, v, d),
        TEA_HOUSE => w.special.guest,
        SWORD_STONE => king_sword::is_open(w, p),
        ROUND_TABLE => round_table::is_open(w, d),
        _ => false,
    }
}

/// Der Bau, an dem `p` gerade etwas auslösen kann: Index in `w.sites` und Preis. Liegt ein freier Bauplatz näher, gilt
/// der; nur das Schwert im Stein geht vor, denn es wartet bloß eine Nacht (B-1418).
fn offer_at(w: &World, v: &WorldValues, p: &Player) -> Option<(usize, i64)> {
    if !v.native_rules || w.biome.depth > 0 {
        return None;
    }
    let away = |x: f64| (x - p.x).abs();
    let near = |x: f64| away(x) <= v.economy.pay_range_units;
    let own = |s: &Site| s.state == "built" && takes_press(&s.kind) && near(s.x);
    let si = w.sites.iter().position(own)?;
    let s = &w.sites[si];
    let d = v.special.get(&s.kind)?;
    let nearer = |o: &Site| s.kind != SWORD_STONE && o.state == "unpaid" && away(o.x) < away(s.x);
    (is_open(w, v, &s.kind, d, p) && !w.sites.iter().any(nearer)).then_some((si, d.price))
}

/// Ort und Preis, den die Münzen am Bau zeigen sollen; `None`, wenn er nichts nimmt oder nichts kostet.
pub fn quote(w: &World, v: &WorldValues, p: &Player) -> Option<(f64, i64)> {
    let (si, price) = offer_at(w, v, p)?;
    (price > 0).then(|| (w.sites[si].x, price))
}

/// Hält `p` die Taste an einem Bau fest, der gerade nichts nimmt? Dann fällt wie am vollen Bauplatz nichts zu Boden.
fn held_for_nothing(w: &World, v: &WorldValues, isl: Option<&IslandRef>, p: &Player) -> bool {
    let near = |s: &Site| s.state == "built" && takes_press(&s.kind) && (s.x - p.x).abs() <= v.economy.pay_range_units;
    v.native_rules && w.sites.iter().any(near) && find_pay_target(w, v, isl, p).is_none()
}

/// Der Zahl-Teil am Bau für den gekrönten Monarchen `pi`, wie an der Hütte des Einsiedlers: Nur der erste Takt des Drucks
/// (`pressed`) zählt, der ganze Preis geht auf einmal ab. `true`: Der Bau nimmt den Druck, es fällt keine Münze zu Boden.
pub fn step_press(
    w: &mut World,
    v: &WorldValues,
    isl: Option<&IslandRef>,
    pi: usize,
    (pay, pressed): (bool, bool),
) -> bool {
    let Some((si, price)) = offer_at(w, v, &w.players[pi]) else {
        return pay && !pressed && held_for_nothing(w, v, isl, &w.players[pi]);
    };
    if !pay || !pressed {
        return true;
    }
    let (kind, x) = (w.sites[si].kind.clone(), w.sites[si].x);
    let index = w.players[pi].index;
    let mut ev = event(json!({"player": index, "kind": kind, "x": unit_x(x), "price": price}));
    if w.players[pi].gold < price {
        ev.insert("reason".into(), json!("coins"));
        emit(w, "specialRejected", ev);
        return true;
    }
    w.players[pi].gold -= price;
    emit(w, "specialUsed", ev);
    match kind.as_str() {
        DRUM_TOWER => drum_tower::beat(w, v, x),
        TEA_HOUSE => tea_house::hire(w, v, x),
        SWORD_STONE => king_sword::attempt(w, v, pi),
        ROUND_TABLE => round_table::seat(w, v),
        _ => {}
    }
    true
}

/// Die Seite von `x` als Zahl für Ereignisse.
pub(super) fn side_of(w: &World, x: f64) -> f64 {
    sign(x - w.hub_x)
}
