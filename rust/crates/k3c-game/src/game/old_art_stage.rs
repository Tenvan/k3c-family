//! Zustände einer Stufe für `old_art_tests.rs`: Bauten, Dinge, Wetter und Ereignisse. Sie sind gestellt, nicht gespielt; Arten
//! kommen aus den Daten, neue sind von selbst dabei.

use std::collections::BTreeSet;

use k3c_data::Data;
use k3c_sim::dev::{dev_build_all, dev_ready_to_sail};
use k3c_sim::island::Island;
use k3c_sim::island::houses::is_world_house;
use k3c_sim::state::cargo_view::{CargoBayState, CargoEntry};
use k3c_sim::state::common::event;
use k3c_sim::state::coop_view::CoopChest;
use k3c_sim::state::festival_view::FestivalState;
use k3c_sim::state::hermit_view::HermitPhase;
use k3c_sim::state::weather_view::{FloodZone, WeatherKind, WeatherPhase, WeatherState};
use k3c_sim::state::{
    ActiveEvent, Coin, Event, ItemDrop, Merchant, Pickup, ResourceNode, Site, SwitchState, SwitchTarget, World,
};
use k3c_sim::world::values_room::values;
use k3c_sim::world::vein::gather_of;
use serde_json::json;

use crate::view::frame::{Frame, RouteIsland, Seat};
use crate::view::input::{Action, DeviceID, DeviceInput, DeviceKind, Input};

/// Ein Zustand der Stufe samt den Ereignissen seines ersten Takts.
pub struct Take {
    pub name: String,
    pub world: World,
    pub events: Vec<Event>,
}

impl Take {
    pub fn new(name: impl Into<String>, world: World) -> Take {
        Take {
            name: name.into(),
            world,
            events: Vec::new(),
        }
    }
}

/// Beide Könige der Stufe, einer an der Tastatur, einer am Gamepad.
pub fn seats(w: &World) -> Vec<Seat> {
    let devices = [
        DeviceID::new(DeviceKind::Keyboard, 0),
        DeviceID::new(DeviceKind::Gamepad, 0),
    ];
    let both = w.players.iter().zip(devices).zip(0..);
    both.map(|((p, device), player)| Seat {
        player,
        device,
        monarch: p.index,
        stage: 0,
        lost: false,
    })
    .collect()
}

/// Beide drücken `action`.
pub fn both_press(f: &Frame, action: Action) -> Input {
    let devices = f.seats.iter().map(|s| DeviceInput {
        device: s.device,
        actions: vec![action],
        ..DeviceInput::default()
    });
    Input {
        devices: devices.collect(),
    }
}

/// Stellt beide Könige ans Schiff und öffnet den Wechselpunkt zu den übrigen Inseln; `false` ohne Schiff.
pub fn moor(w: &mut World, route: &[RouteIsland]) -> bool {
    let Some(ship) = w.sites.iter().find(|s| s.kind == "ship").map(|s| s.x) else {
        return false;
    };
    w.players.iter_mut().for_each(|p| p.x = ship);
    let target = |r: &RouteIsland| SwitchTarget {
        id: r.id.clone(),
        name: r.name.clone(),
        etappe: r.etappe,
    };
    w.island_switch = Some(SwitchState {
        open: true,
        manual: true,
        completed: vec![route[0].id.clone()],
        targets: route[1..].iter().take(2).map(target).collect(),
        ..SwitchState::default()
    });
    true
}

/// Verteilt `n` Dinge gleichmäßig über die Stufe und nennt die Stelle des `i`-ten.
#[allow(clippy::cast_precision_loss)]
pub fn spread(w: &World, i: usize, n: usize) -> f64 {
    w.width_units * (0.04 + 0.92 * i as f64 / n.max(2) as f64)
}

/// Stellt jede Gebäudeart auf, für die der Bauplan der Stufe keinen Platz hat. Die Häuser einer anderen Welt fehlen: Ihre Bilder lädt
/// nur diese (B-1431); in den Tiefen fehlen die Bauten, die nach den Regeln nur oben stehen (`topOnly`, Baumschule).
fn complete(w: &mut World, data: &Data) {
    let top = |k: &str| k == "nursery" || data.hub.sites.iter().any(|s| s.top_only && s.kind == k);
    let deep = w.biome.depth > 0;
    let missing: Vec<&String> = data
        .buildings
        .keys()
        // das Bauschild der Gründung (B-1469) ist nie gebaut oder im Ausbau
        .filter(|k| !is_world_house(k) || w.parked.iter().any(|s| s.kind == **k))
        .filter(|k| !deep || !top(k))
        .filter(|k| *k != "castle" && *k != "foundation" && w.sites.iter().all(|s| s.kind != **k))
        .collect();
    for (i, kind) in missing.iter().enumerate() {
        w.sites.push(Site {
            id: 90_000 + i as i64,
            kind: (*kind).clone(),
            x: spread(w, i, missing.len()),
            state: "unpaid".into(),
            max_hp: 100.0,
            ..Site::default()
        });
    }
}

/// Der Platz des Hub-Ausbaus zählt zu den Plätzen.
fn all_sites(w: &mut World) -> impl Iterator<Item = &mut Site> {
    w.sites.iter_mut().chain(w.hub_site.as_mut())
}

/// Vom leeren Platz über Baustelle und jede Stufe bis zum Schaden.
pub fn buildings(isl: &Island, at: usize, data: &Data) -> Vec<Take> {
    let mut bare = isl.stages[at].clone();
    complete(&mut bare, data);
    let mut out = Vec::new();
    for state in [
        "unpaid",
        "waitingMaterial",
        "waitingWorker",
        "waitingNextIsland",
        "ruin",
    ] {
        let mut w = bare.clone();
        for s in all_sites(&mut w) {
            (s.state, s.build_progress, s.ruin) = (state.into(), 0.5, state == "ruin");
        }
        out.push(Take::new(format!("Plätze {state}"), w));
    }
    for level in 1.. {
        let mut isl = isl.clone();
        complete(&mut isl.stages[at], data);
        if !dev_build_all(&mut isl, level) {
            break;
        }
        let mut w = isl.stages.swap_remove(at);
        let soon = w.time + 5.0;
        for s in all_sites(&mut w) {
            s.state = "built".into();
            (s.bows, s.hammers, s.swords, s.armors) = (2, 2, 2, 2);
            s.craft_done = soon;
        }
        let mut hurt = w.clone();
        for (s, state) in all_sites(&mut hurt).zip(["waitingMaterial", "waitingWorker"].iter().cycle()) {
            (s.hp, s.upgrade, s.build_progress) = (s.max_hp * 0.2, (*state).into(), 0.4);
        }
        hurt.castle.hp *= 0.2;
        out.push(Take::new(format!("Ausbau Burg {level}"), hurt));
        out.push(Take::new(format!("Burg {level}"), w));
    }
    out
}

/// Eine Stufe mit fertigen Bauten für alles, was dort steht, liegt und fliegt.
pub fn grown(isl: &Island, at: usize) -> World {
    let mut isl = isl.clone();
    dev_build_all(&mut isl, 3);
    dev_ready_to_sail(&mut isl);
    isl.stages.swap_remove(at)
}

/// Vorkommen, Truhen, Münzen, Waren, Fracht und Händler.
pub fn goods(w: &World, data: &Data) -> Vec<Take> {
    let mut all = w.clone();
    veins(&mut all, data);
    for i in 0..12 {
        let kind = if i % 3 == 0 { "skillPoint" } else { "chest" };
        all.pickups.push(Pickup {
            id: 91_000 + i,
            kind: kind.into(),
            x: spread(w, i as usize, 12),
        });
        all.coins.push(Coin {
            id: 92_000 + i,
            x: spread(w, i as usize, 12) + 1.0,
            loot: i % 2 == 0,
            ..Coin::default()
        });
    }
    all.coop.chests.push(CoopChest {
        id: 91_001,
        x: spread(w, 1, 12),
        double: true,
        waiting: Some(0),
    });
    let wares = [
        "wood", "stone", "copper", "iron", "crystal", "bow", "sword", "hammer", "shield", "armor",
    ];
    for (i, kind) in wares.iter().enumerate() {
        all.drops.push(ItemDrop {
            id: 93_000 + i as i64,
            kind: (*kind).into(),
            x: spread(w, i, wares.len()) + 3.0,
            work_site: 0,
        });
    }
    let mut out = vec![Take::new("Dinge", all)];
    for raid in [false, true] {
        let mut w = w.clone();
        w.merchant = Some(Merchant {
            resource: "wood".into(),
            raid,
            hp: 50.0,
            max_hp: 100.0,
            ..Merchant::default()
        });
        cargo(&mut w, raid, data);
        out.push(Take::new(format!("Händler, Überfall {raid}"), w));
    }
    out
}

/// Jede Art von Vorkommen der Ebene, unberührt, bezahlt und in Arbeit.
fn veins(w: &mut World, data: &Data) {
    let biome = data.biomes.iter().find(|b| b.id == w.biome.id).unwrap();
    let rolled = biome
        .resources_per_chunk
        .0
        .iter()
        .flat_map(|c| c.value.0.iter().map(|r| &r.key));
    let placed = w.nodes.iter().map(|n| &n.kind);
    let kinds: BTreeSet<&String> = rolled.chain(placed).chain([&biome.veins.kind]).collect();
    let kinds: Vec<String> = kinds.into_iter().filter(|k| !k.is_empty()).cloned().collect();
    // Wer sich nicht abbauen lässt (Busch), trägt auch nie ein Schild
    let vals = values(w);
    let looks = ["", "blau", "violett", "gruen", "tanne", "pappel", "birke"];
    let n = kinds.len() * looks.len();
    for i in 0..n {
        let kind = kinds[i % kinds.len()].clone();
        w.nodes.push(ResourceNode {
            id: 94_000 + i as i64,
            x: spread(w, i, n),
            marked: i % 3 > 0 && gather_of(&vals, &kind).is_some(),
            marked_by: Some((i % 2) as i64),
            progress: if i % 3 == 2 { 0.5 } else { 0.0 },
            variant: looks[i % looks.len()].into(),
            kind,
            ..ResourceNode::default()
        });
    }
}

/// Volles oder leeres Schiff mit seinen Ladeplätzen.
fn cargo(w: &mut World, full: bool, data: &Data) {
    let ship = w.sites.iter().find(|s| s.kind == "ship").map_or(w.hub_x, |s| s.x);
    let Some(c) = w.cargo.as_mut() else { return };
    let bays = &data.cargo.bays;
    c.bays = [("coins", bays.coins), ("troops", bays.troops), ("crates", bays.crates)]
        .map(|(kind, dx)| CargoBayState {
            kind: kind.into(),
            x: ship + dx,
            price: 5,
            state: if full { "full" } else { "ready" }.into(),
        })
        .to_vec();
    let load = [
        ("coins", ""),
        ("troop", "archer"),
        ("crate", "wood"),
        ("crate", "stone"),
    ];
    c.load = (0..)
        .zip(load)
        .map(|(index, (kind, id))| CargoEntry {
            kind: kind.into(),
            id: id.into(),
            amount: 10,
            index,
        })
        .collect();
    (c.slots, c.used, c.hold) = (10, 4, full);
}

/// Einsiedler in jeder Phase, Fest, gefallene Portale und das Wetter `own` der Welt; die Bilder eines fremden sind nicht geladen.
pub fn seasons(w: &World, own: Option<&str>, data: &Data) -> Vec<Take> {
    let mut out = Vec::new();
    for phase in [
        HermitPhase::Hut,
        HermitPhase::Walking,
        HermitPhase::Built,
        HermitPhase::Fallen,
    ] {
        let mut w = w.clone();
        let Some(h) = w.hermit.as_mut() else { break };
        (h.phase, h.progress, h.open) = (phase, 0.5, true);
        out.push(Take::new(format!("Einsiedler {phase:?}"), w));
    }
    let mut feast = w.clone();
    feast.portals_down.clone_from(&feast.portals);
    for effect in k3c_data::festival::EFFECTS {
        feast.festival = Some(FestivalState { effect: effect.into() });
        out.push(Take::new(format!("Fest {effect}"), feast.clone()));
    }
    let kinds = [("taifun", WeatherKind::Taifun), ("flut", WeatherKind::Flut)];
    for (_, kind) in kinds.into_iter().filter(|(id, _)| own == Some(*id)) {
        for phase in [WeatherPhase::Forecast, WeatherPhase::Active] {
            let mut w = w.clone();
            w.weather = Some(WeatherState { kind, phase });
            if (kind, phase) == (WeatherKind::Flut, WeatherPhase::Active) {
                let zone = |from: f64, to: f64| FloodZone { from, to };
                w.flood_zones = vec![zone(0.0, 24.0), zone(w.width_units - 24.0, w.width_units)];
            }
            out.push(Take::new(format!("Wetter {kind:?} {phase:?}"), w));
        }
    }
    // Welt-Ereignisse sind in der Basis aus; wo die Welt sie nicht einschaltet, kommen sie nie
    let (all, own) = (&data.events.events, &values(w).events);
    let comes = |id: &str| own.iter().any(|e| e.id == id && e.every_nights + e.every_visits > 0);
    for e in all.iter().filter(|e| comes(&e.id)) {
        let mut w = w.clone();
        let event = ActiveEvent {
            id: e.id.clone(),
            seconds_left: 60.0,
        };
        (w.night_events, w.dusk_events) = (vec![event.clone()], vec![event]);
        out.push(Take::new(format!("Nachtereignis {}", e.id), w));
    }
    out
}

/// Alle Ereignisse der Simulation, die etwas zeigen, und jede Fertigkeit.
pub fn happenings(w: &World, data: &Data) -> Vec<Take> {
    let mut all = Take::new("Ereignisse", w.clone());
    let (hub, king) = (w.hub_x, w.players[0].id);
    for (i, typ) in [
        "hit",
        "kill",
        "coinPickup",
        "coinGive",
        "buildProgress",
        "built",
        "upgraded",
        "crownFallen",
        "strike",
        "splash",
        "castFailed",
        "cargoFull",
        "arrow",
        "wave",
        "summon",
        "destroyed",
        "chest",
        "armed",
        "repaired",
        "recruited",
        "goldStolen",
        "campDestroyed",
        "stairsLeave",
        "stairsArrive",
        "gathered",
        "bossDefeated",
    ]
    .iter()
    .enumerate()
    {
        all.events.push(event(json!({
            "type": typ, "x": hub - 26.0 + 2.0 * i as f64, "from": king, "to": king, "player": 0, "kind": "wall",
            "damage": 12, "target": "player", "r": 4.0, "at": hub, "ability": "aoe", "bay": "coins", "resource": "wood",
        })));
    }
    let mut out = vec![all];
    for id in data.monarch.skills.keys() {
        let mut t = Take::new(format!("Zauber {id}"), w.clone());
        for p in &mut t.world.players {
            (p.skills, p.slots) = (vec![id.clone()], vec![id.clone()]);
        }
        let cast = json!({"type": "skillCast", "from": king, "skill": id, "x": w.players[0].x + 5.0, "radius": 5.0});
        t.events.push(event(cast));
        out.push(t);
    }
    out
}
