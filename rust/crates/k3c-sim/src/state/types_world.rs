//! Zustand der Simulation, Teil 4: die Welt (Port von `engine/sim/types.go`, `World`).
//! Die Welt besitzt alle Dinge als `Vec` in Entstehungs-Reihenfolge; Verweise sind IDs (Vorentscheidungen 1 und 2). Rückverweise gibt es nicht: `island` (Go) fehlt, Funktionen bekommen die Insel als Parameter (Vorentscheidung 4).

use std::collections::BTreeMap;
use std::sync::Arc;

use k3c_data::bosses::BossData;
use k3c_data::hub::{HubData, Stock};
use k3c_level::types::{Biome, Layout, PlannedChunk};
use k3c_rng::Rng;
use serde::{Deserialize, Serialize};

use super::omit::is_zero_i64;
use super::shared::{ActiveEvent, CombatRuntime, CycleInfo, ItemDrop, Merchant, SwitchState, WorldValues};
use super::types::{Coin, Player, Troop};
use super::types_enemy::{Camp, Enemy, Event, Hazard, Pickup, Projectile, QueuedSpawn, Storm, Travel};
use super::types_things::{Castle, ResourceNode, Site};

/// Der vollständige Zustand einer Stufe.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct World {
    /// Seed der Stufe.
    pub seed: String,
    /// Biom der Stufe; ohne JSON.
    #[serde(skip)]
    pub biome: Biome,
    /// ID der Welt der Insel, leer ohne Insel: Danach richten sich die Breiten der Häuser (B-1437); ohne JSON.
    #[serde(skip)]
    pub world_id: String,
    /// Level der Stufe; ohne JSON.
    #[serde(skip)]
    pub level: Layout,
    /// Würfel der Stufe (Vorentscheidung 11); ohne JSON.
    #[serde(skip)]
    pub rng: Rng,
    /// Simulierte Sekunden seit Start.
    pub time: f64,
    /// Faktor für den Tag/Nacht-Zyklus.
    #[serde(rename = "cycleSpeed")]
    pub cycle_speed: f64,
    /// Nächste ID; `new_id` zählt wie Go.
    #[serde(rename = "nextId")]
    pub next_id: i64,
    #[serde(rename = "widthUnits")]
    pub width_units: f64,
    #[serde(rename = "hubX")]
    pub hub_x: f64,
    /// Hub-Stufe (Start 1); ohne JSON.
    #[serde(skip)]
    pub hub_level: i64,
    /// Laufender Ausbauschritt auf die nächste Hub-Stufe; ohne JSON.
    #[serde(skip)]
    pub hub_step: i64,
    #[serde(skip)]
    pub unfounded: bool,
    #[serde(skip)]
    pub reserved: Vec<Site>,
    #[serde(skip)]
    pub gold_pile: i64,
    #[serde(skip)]
    pub wood_pile: i64,
    #[serde(skip)]
    pub spill: [i64; 5],
    #[serde(skip)]
    pub heap_left: i64,
    #[serde(skip)]
    pub castle_gold: i64,
    /// Geplante Chunks der Erzeugung.
    #[serde(skip)]
    pub planned: Vec<PlannedChunk>,
    #[serde(skip)]
    pub chunk_count: i64,
    /// Rüstungsstufe der Kämpfer dieses Hubs (0 = keine).
    #[serde(rename = "armorLevel", skip_serializing_if = "is_zero_i64")]
    pub armor_level: i64,
    /// Zahlplatz für den Hub-Ausbau an der Burg (nicht in `sites`).
    #[serde(skip)]
    pub hub_site: Option<Site>,
    /// hub.json der Stufe: Kandidat oder mit je einem Lager (`hub_storages`); `None` = die des Wertesatzes.
    #[serde(skip)]
    pub hub_data: Option<Arc<HubData>>,
    /// Wertesatz der Welt dieser Stufe (Vorentscheidung 6), nie je Tick neu.
    #[serde(skip)]
    pub vals: Option<Arc<WorldValues>>,
    pub cycle: CycleInfo,
    /// Nur unter Tage (0..100), sonst `None` (null).
    #[serde(rename = "aggression")]
    pub aggression: Option<f64>,
    pub wave: i64,
    pub players: Vec<Player>,
    #[serde(skip_serializing_if = "crate::companion::Companions::is_empty")]
    pub companions: crate::companion::Companions, // Begleiter der Spieler 3 und 4 (B-1333)
    pub coins: Vec<Coin>,
    #[serde(rename = "troops", with = "super::types::go_troops")]
    pub troops: Vec<Troop>,
    pub nodes: Vec<ResourceNode>,
    #[serde(rename = "sites")]
    pub sites: Vec<Site>,
    /// Häuser ohne Platz oder unter ihrer Hub-Stufe (B-1437, `island/house_move.rs`): nicht zu sehen und ohne Wirkung; ohne JSON.
    #[serde(skip)]
    pub parked: Vec<Site>,
    /// Häuser aus Ruinen des Levels, mit nativen Regeln nur Kulisse (B-1448); ohne JSON.
    #[serde(skip)]
    pub scenery: Vec<Site>,
    /// x der Mauern und Türme, die seit dem letzten Morgen fielen: Bis dahin rückt kein Haus (B-1437); ohne JSON.
    #[serde(skip)]
    pub fallen: Vec<f64>,
    /// x der gefallenen Landstreicher-Lager (B-1448, nur native Regeln); ohne JSON.
    #[serde(skip)]
    pub camps_gone: Vec<f64>,
    #[serde(skip)]
    pub start: crate::island::founding::StartGear,
    #[serde(rename = "castle")]
    pub castle: Castle,
    pub enemies: Vec<Enemy>,
    pub projectiles: Vec<Projectile>,
    pub pickups: Vec<Pickup>,
    pub camps: Vec<Camp>,
    pub portals: Vec<f64>,
    /// Lebenspunkte je stehendem Portal (gleicher Index wie `portals`).
    #[serde(rename = "portalHp")]
    pub portal_hp: Vec<f64>,
    /// Startwert der Portal-Lebenspunkte.
    #[serde(rename = "portalMaxHp")]
    pub portal_max_hp: f64,
    /// X der zerstörten Portale; sind alle weg, ist die Stufe sicher.
    #[serde(rename = "portalsDown")]
    pub portals_down: Vec<f64>,
    #[serde(rename = "gates", skip_serializing_if = "Vec::is_empty")]
    pub gates: Vec<f64>, // B-1545
    /// Sekunden bis zur nächsten Verteidiger-Welle je Portal; ohne JSON.
    #[serde(skip)]
    pub portal_defense: Vec<f64>,
    /// Bezahlte Schilde, Auslöser, Banner; ohne JSON.
    #[serde(skip)]
    pub combat: CombatRuntime,
    #[serde(rename = "spawnQueue")]
    pub spawn_queue: Vec<QueuedSpawn>,
    /// Laufende Lightning Storms in Wirk-Reihenfolge.
    #[serde(rename = "storms", skip_serializing_if = "Vec::is_empty")]
    pub storms: Vec<Storm>,
    /// Bodenflächen in Entstehungs-Reihenfolge.
    #[serde(rename = "hazards", skip_serializing_if = "Vec::is_empty")]
    pub hazards: Vec<Hazard>,
    /// Baumaterial gehört allen (in einer Insel: allen Stufen, Vorentscheidung 5), Gold hat jeder Spieler selbst.
    #[serde(rename = "stock")]
    pub stock: Stock,
    #[serde(rename = "skillPoints")]
    pub skill_points: i64,
    #[serde(rename = "travel")]
    pub travel: Option<Travel>,
    /// Händler, nur in Tiefe 0.
    #[serde(rename = "merchant", skip_serializing_if = "Option::is_none")]
    pub merchant: Option<Merchant>,
    /// Ausrüstung am Boden.
    #[serde(rename = "drops", skip_serializing_if = "Vec::is_empty")]
    pub drops: Vec<ItemDrop>,
    #[serde(rename = "events")]
    pub events: Vec<Event>, // wird bei jedem Step geleert (Vorentscheidung 12)
    /// Spiegel für das Protokoll; fehlt, wenn es sie nicht gibt.
    #[serde(rename = "nightEvents", skip_serializing_if = "Vec::is_empty")]
    pub night_events: Vec<ActiveEvent>,
    /// Welt-Events der kommenden Nacht, nur in der Dämmerung (B-995): aus Nacht und Daten abgeleitet, `seconds_left` ist der Rest der Dämmerung in Zyklus-Sekunden; ohne JSON.
    #[serde(skip)]
    pub dusk_events: Vec<ActiveEvent>,
    #[serde(rename = "islandSwitch", skip_serializing_if = "Option::is_none")]
    pub island_switch: Option<SwitchState>,
    /// Fracht des Schiffs (RU62.1, B-967); fehlt auf Inseln ohne Fracht.
    #[serde(rename = "cargo", skip_serializing_if = "Option::is_none")]
    pub cargo: Option<super::cargo_view::CargoState>,
    /// Nutzbare Ladeplätze dieser Stufe (RU62.1); ohne JSON.
    #[serde(skip)]
    pub cargo_bays: Vec<super::cargo_view::CargoBay>,
    /// Der Wertesatz der Stufe trägt den Abschnitt Laderaum als 4. Schiffsstufe (RU62.1); ohne JSON.
    #[serde(skip)]
    pub cargo_hold: bool,
    /// Wirksame Doppel-Truhen der Stufe (RU62.3, B-968); fehlt ohne Koop-Aktion.
    #[serde(rename = "coop", skip_serializing_if = "super::coop_view::CoopState::is_empty")]
    pub coop: super::coop_view::CoopState,
    /// Die Koop-Regeln der Welt (RU62.3); `None` = Welt ohne Koop-Aktionen; ohne JSON.
    #[serde(skip)]
    pub coop_cfg: Option<std::sync::Arc<k3c_data::coop::CoopFile>>,
    /// Mindestens zwei gesteuerte Monarchen auf der Insel (RU62.3, die Insel setzt es je Takt); ohne JSON.
    #[serde(skip)]
    pub coop_active: bool,
    /// Das Reittier-Gatter der Stufe (RU62.8, B-1423).
    #[serde(rename = "mountGate", skip_serializing_if = "Option::is_none")]
    pub mount_gate: Option<super::mount_view::MountGate>,
    /// Glutspur des Höllenhunds (B-1423).
    #[serde(rename = "embers", skip_serializing_if = "Vec::is_empty")]
    pub embers: Vec<super::mount_view::Ember>,
    #[serde(skip)]
    pub ember_in: f64, // Sekunden bis zum nächsten Schaden der Glut
    /// Der Reittier-Katalog (RU62.8); `None` ohne native Regeln; ohne JSON.
    #[serde(skip)]
    pub mounts_cfg: Option<std::sync::Arc<k3c_data::mounts::MountsFile>>,
    /// Ausdauer des Galopps aus mounts.json, in jeder Welt (B-1388); beim Bau der Insel gesetzt; ohne JSON.
    #[serde(skip)]
    pub stamina: k3c_data::mounts::StaminaData,
    /// Zustand des Einsiedlers (RU62.10, B-972); nur in Welten mit Einsiedler.
    #[serde(rename = "hermit", skip_serializing_if = "Option::is_none")]
    pub hermit: Option<super::hermit_view::HermitState>,
    /// Der Einsiedler-Katalog der Welt (RU62.10); `None` = Welt ohne Einsiedler; ohne JSON.
    #[serde(skip)]
    pub hermit_cfg: Option<std::sync::Arc<k3c_data::hermits::HermitsFile>>,
    /// Das Fest nach dem Sieg über den Endboss (RU62.12, B-973); fehlt ohne Sieg und in Welten ohne Fest.
    #[serde(rename = "festival", skip_serializing_if = "Option::is_none")]
    pub festival: Option<super::festival_view::FestivalState>,
    /// Die Fest-Regel der Welt (RU62.12); `None` = Welt ohne Fest (Verhalten wie heute); ohne JSON.
    #[serde(skip)]
    pub festival_rule: Option<std::sync::Arc<super::festival_view::FestivalRule>>,
    /// Das Ziel der Insel ist der Endboss, nur dann gibt es Frieden und Fest (RU62.12); die Insel setzt es je Takt; ohne JSON.
    #[serde(skip)]
    pub festival_goal: bool,
    /// Friedliche Insel in diesem Schritt (RU62.12): Fest-Regel, Ziel Endboss und Endboss besiegt; `step` setzt es zu Beginn jedes Takts; ohne JSON.
    #[serde(skip)]
    pub peace: bool,
    /// Art und Phase des Wetters (RU62.5, B-969); fehlt, solange keine Wetternacht ansteht oder die Welt kein Wetter hat.
    #[serde(rename = "weather", skip_serializing_if = "Option::is_none")]
    pub weather: Option<super::weather_view::WeatherState>,
    /// Der Wetter-Plan der Insel (RU62.5); `None` = Welt ohne Wetter; ohne JSON.
    #[serde(skip)]
    pub weather_cfg: Option<std::sync::Arc<crate::weather::WeatherPlan>>,
    /// Tempo-Faktor des Wetters dieser Stufe (1.0 = keine Wirkung, Taifun an der Oberfläche < 1); je Takt gesetzt, ohne JSON.
    #[serde(skip)]
    pub weather_speed: f64,
    /// Reichweiten-Faktor der Fernkämpfer (1.0 = keine Wirkung); je Takt gesetzt, ohne JSON.
    #[serde(skip)]
    pub weather_range: f64,
    /// Reichweiten-Faktor nur der Verteidiger (Nebel, B-992; 1.0 = keine Wirkung); je Takt gesetzt, ohne JSON.
    #[serde(skip)]
    pub weather_range_def: f64,
    /// Gesperrte Bereiche der aktiven Flut (RU62.6), berechnet je Takt aus dem Wetter-Plan, nie im Spielstand; leer sonst.
    #[serde(rename = "floodZones", default, skip_serializing_if = "Vec::is_empty")]
    pub flood_zones: Vec<super::weather_view::FloodZone>,
    /// Verworfene Ereignisse dieses Steps (Obergrenze je Tick).
    #[serde(rename = "eventsDropped", skip_serializing_if = "is_zero_i64")]
    pub events_dropped: i64,
    /// Die Stufe gehört zu einer Insel, deren Spieler einzeln wechseln; der gemeinsame Stufenwechsel ist dort aus. Ohne JSON.
    #[serde(skip)]
    pub no_travel: bool,
    /// Sekunden bis zum nächsten Lava-Schaden; ohne JSON.
    #[serde(skip)]
    pub lava_in: f64,
    /// Der Endboss im Bau dieser Stufe; `None` = die Stufe trägt keinen Bau. Ohne JSON.
    #[serde(skip)]
    pub lair_boss: Option<BossData>,
    /// Bau nicht in der tiefsten Stufe (B-1419, nativ): Sein Sieg ist freiwillig, zählt nicht für die Insel; ohne JSON.
    #[serde(skip)]
    pub side_lair: bool,
    /// Spielzeit der letzten Welle; ohne JSON.
    #[serde(skip)]
    pub last_wave_at: f64,
    /// Letzte Nacht, in der die Burg fiel; nicht im Spielstand.
    #[serde(skip)]
    pub castle_fell_night: i64,
    /// Die Wachen der Planung sind aufgestellt (erster Tick); ohne JSON.
    #[serde(skip)]
    pub guards_spawned: bool,
    /// Geräumte Lager `kind@x` (Go: `map[string]bool`); ohne JSON.
    #[serde(skip)]
    pub guards_cleared: BTreeMap<String, bool>,
    /// Spiegel von `island.Dev.Pure` (Go: `w.pure()` liest `w.island`): reiner Stressmodus, gesetzt von `dev_set_pure`; ohne JSON.
    #[serde(skip)]
    pub pure: bool,
    /// Spiegel der Insel für die Ereignisse (Go: `w.island`); `None` = Kampagne, einzelne Welt; setzt `sync_stock`.
    #[serde(skip)]
    pub island_events: Option<super::island_ref::IslandEvents>,
    /// Lesende Sicht der Insel für HUD und Anzeige (B-1125); setzt `sync_stock`, `island_ref_view` liest sie; ohne JSON.
    #[serde(skip)]
    pub island_view: Option<super::island_ref::IslandView>,
    /// EQ1.4 (B-1208, nur native Regeln): Kämpfer aller anderen Stufen der Insel; das Truppen-Limit gilt für die ganze Insel. `Island::stage_ref` setzt sie je Takt, 0 ohne Insel oder mit Go-Regeln; ohne JSON.
    #[serde(skip)]
    pub fighters_elsewhere: i64,
    /// EQ1.4: Limit-Zuschlag der Kasernen aller anderen Stufen (ohne Basis, die zählt einmal je Insel); ohne JSON.
    #[serde(skip)]
    pub limit_elsewhere: i64,
    /// Zustand der besonderen Bauten (B-1418); nur an der Oberfläche einer Welt, die welche hat.
    #[serde(skip_serializing_if = "super::special::SpecialState::is_empty")]
    pub special: super::special::SpecialState,
}

impl Default for World {
    #[allow(clippy::too_many_lines)] // eine Zeile je Feld der Stufe
    fn default() -> Self {
        World {
            seed: Default::default(),
            biome: Default::default(),
            world_id: String::new(),
            level: Default::default(),
            rng: Rng::new(""),
            time: Default::default(),
            cycle_speed: Default::default(),
            next_id: Default::default(),
            width_units: Default::default(),
            hub_x: Default::default(),
            hub_level: Default::default(),
            hub_step: Default::default(),
            unfounded: false,
            reserved: Vec::new(),
            gold_pile: 0,
            wood_pile: 0,
            spill: [0; 5],
            heap_left: 0,
            castle_gold: 0,
            planned: Default::default(),
            chunk_count: Default::default(),
            armor_level: Default::default(),
            hub_site: Default::default(),
            hub_data: Default::default(),
            vals: Default::default(),
            cycle: Default::default(),
            aggression: Default::default(),
            wave: Default::default(),
            players: Default::default(),
            companions: Default::default(),
            coins: Default::default(),
            troops: Default::default(),
            nodes: Default::default(),
            sites: Default::default(),
            parked: Vec::new(),
            scenery: Vec::new(),
            fallen: Vec::new(),
            camps_gone: Vec::new(),
            start: Default::default(),
            castle: Default::default(),
            enemies: Default::default(),
            projectiles: Default::default(),
            pickups: Default::default(),
            camps: Default::default(),
            portals: Default::default(),
            portal_hp: Default::default(),
            portal_max_hp: Default::default(),
            portals_down: Default::default(),
            gates: Default::default(),
            portal_defense: Default::default(),
            combat: Default::default(),
            spawn_queue: Default::default(),
            storms: Default::default(),
            hazards: Default::default(),
            stock: Default::default(),
            skill_points: Default::default(),
            travel: Default::default(),
            merchant: Default::default(),
            drops: Default::default(),
            events: Default::default(),
            night_events: Default::default(),
            dusk_events: Vec::new(),
            island_switch: Default::default(),
            cargo: None,
            cargo_bays: Vec::new(),
            cargo_hold: false,
            coop: Default::default(),
            coop_cfg: None,
            coop_active: false,
            mount_gate: None,
            embers: Vec::new(),
            ember_in: 0.0,
            mounts_cfg: None,
            stamina: Default::default(),
            hermit: None,
            hermit_cfg: None,
            festival: None,
            festival_rule: None,
            festival_goal: false,
            peace: false,
            weather: None,
            weather_cfg: None,
            weather_speed: 1.0,
            weather_range: 1.0,
            weather_range_def: 1.0,
            flood_zones: Vec::new(),
            events_dropped: Default::default(),
            no_travel: Default::default(),
            lava_in: Default::default(),
            lair_boss: Default::default(),
            side_lair: Default::default(),
            last_wave_at: Default::default(),
            castle_fell_night: Default::default(),
            guards_spawned: Default::default(),
            guards_cleared: Default::default(),
            pure: false,
            island_events: None,
            island_view: None,
            fighters_elsewhere: 0,
            limit_elsewhere: 0,
            special: Default::default(),
        }
    }
}

impl World {
    /// Go: `newID`, vergibt die nächste ID.
    pub fn new_id(&mut self) -> i64 {
        let id = self.next_id;
        self.next_id += 1;
        id
    }
}
