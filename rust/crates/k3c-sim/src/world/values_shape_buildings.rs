//! Formtabelle (Teil buildings.json und economy.json) zu `values_shape.rs`; Lese-Typen in `k3c_data::buildings` und
//! `k3c_data::economy`.

use super::values_shape::{Field, Shape, cost, float, int, int_pair, level_data, text, texts};

// buildings.json

const BUILDING: &[Field] = &[
    ("HP", float),
    ("BuildSeconds", float),
    ("Cost", cost),
    ("CostByDepth", || Shape::List(cost)),
    ("ArcherSlots", int),
    ("RangeBonus", int),
    ("BowRack", int),
    ("SwordRack", int),
    ("HammerRack", int),
    ("HammerCost", cost),
    ("ArmorRack", int),
    ("ArmorCost", cost),
    ("Offers", || Shape::List(offer)),
    ("CraftSeconds", || Shape::Map(float)),
    ("Levels", || Shape::List(level_data)),
    ("Plantation", plantation),
    ("TroopLimit", || Shape::Struct(&[("Base", int), ("PerBuilding", int)])),
    ("Vagrants", vagrants),
    ("Heal", || {
        Shape::Struct(&[("HPPerSecond", float), ("RadiusUnits", float)])
    }),
    ("Spell", spell),
    ("Armor", || Shape::List(armor_stage)),
    ("HubSite", hub_site),
    ("Special", || Shape::Struct(SPECIAL)),
];

/// B-1418: Werte der besonderen Bauten; liest nur die Sim (`state/special.rs`).
const SPECIAL: &[Field] = &[
    ("Price", int),
    ("NearUnits", float),
    ("PackUnits", float),
    ("ChargeSeconds", float),
    ("BossDamage", float),
    ("Seconds", float),
    ("SpeedFactor", float),
    ("CooldownSeconds", float),
    ("RestFactor", float),
    ("EveryDays", int),
    ("Heroes", int),
    ("HpFactor", float),
    ("DamageFactor", float),
    ("HeroBonus", float),
    ("Chance", float),
    ("HarvestFactor", float),
];

/// B-1431: Hub-Platz eines Hauses, das nur diese Welt hat; liest nur die Sim (`state/ninja.rs`).
fn hub_site() -> Shape {
    Shape::Struct(&[("OffsetUnits", float), ("HubLevel", int), ("TopOnly", || Shape::Bool)])
}

/// Go: `BuildingData`.
pub fn buildings() -> Shape {
    Shape::Struct(BUILDING)
}

fn offer() -> Shape {
    Shape::Struct(&[("Kind", text), ("DX", float)])
}

fn plantation() -> Shape {
    Shape::Struct(&[("Slots", int), ("GrowSeconds", float), ("StripUnits", float)])
}

fn vagrants() -> Shape {
    Shape::Struct(&[("PerDawn", int), ("Max", int), ("WanderUnits", float), ("Cost", int)])
}

fn spell() -> Shape {
    Shape::Struct(&[
        ("FromLevel", int),
        ("Damage", float),
        ("RadiusUnits", float),
        ("RangeUnits", float),
        ("IntervalSeconds", float),
    ])
}

fn armor_stage() -> Shape {
    Shape::Struct(&[("HubLevel", int), ("HPBonus", float), ("Cost", cost)])
}

// economy.json

const ECONOMY: &[Field] = &[
    ("Purse", || Shape::Struct(&[("StartGold", int), ("MaxGold", int)])),
    ("MarkableEdgeTrees", int),
    ("NativeVeinWorkers", int),
    ("SecondBuilderSeconds", float),
    ("ThirdBuilderSeconds", float),
    ("PayRangeUnits", float),
    ("PayIntervalSeconds", float),
    ("PickupRangeUnits", float),
    ("DropPickupDelaySeconds", float),
    ("DawnGoldPerPlayer", int),
    ("DawnGoldPerDepth", int),
    ("ChestGold", int_pair),
    ("ChestFountain", chest_fountain),
    ("TreeGold", int_pair),
    ("EnemyGoldFactor", float),
    ("EnemyResourceDrop", || {
        Shape::Struct(&[("Chance", float), ("Amount", int)])
    }),
    ("MaxMarkedStones", int), // B-1252: liest nur die Sim (`state/node_mark.rs`)
    ("Gatherables", || Shape::Map(gatherable)),
    ("Veins", || Shape::Map(vein)),
    ("Storage", || Shape::Struct(&[("BasePerHub", int), ("PerStorage", int)])),
    ("RecruitCamp", recruit_camp),
    ("Merchant", merchant),
    ("Combat", combat),
    ("Folk", || Shape::Struct(FOLK)), // NW10: liest nur die Sim (`state/folk.rs`)
];

/// Go: `economyData`.
pub fn economy() -> Shape {
    Shape::Struct(ECONOMY)
}

fn chest_fountain() -> Shape {
    Shape::Struct(&[
        ("FlightSeconds", float),
        ("SpreadUnits", float),
        ("StaggerSeconds", float),
    ])
}

const GATHERABLE: &[Field] = &[
    ("Resource", text),
    ("Amount", int),
    ("WorkSeconds", float),
    ("MarkCost", int),
];

/// Go: `Gatherable`.
pub fn gatherable() -> Shape {
    Shape::Struct(GATHERABLE)
}

/// Go: `VeinData` bettet `Gatherable` ein; Gos `t.Fields()` kennt das eingebettete Feld nur unter seinem Typnamen, die
/// Felder von `Gatherable` (`amount` …) sind darum kein Feld von `VeinData` (wie in Go, siehe `values_shape_tests.rs`).
fn vein() -> Shape {
    Shape::Struct(&[("Gatherable", gatherable), ("MaxWorkers", int)])
}

fn recruit_camp() -> Shape {
    Shape::Struct(&[
        ("MaxVagrants", int),
        ("RespawnSeconds", float),
        ("WanderUnits", float),
        ("PerDay", int), // B-1246: liest nur die Sim (`unit/arrivals.rs`)
    ])
}

const MERCHANT: &[Field] = &[
    ("HP", float),
    ("EveryDays", int),
    ("EveryDaysWithTavern", int),
    ("StayDays", int),
    ("Material", int),
    ("Gold", int),
    ("Materials", texts),
];

fn merchant() -> Shape {
    Shape::Struct(MERCHANT)
}

const COMBAT: &[Field] = &[
    ("ShieldCost", int),
    ("TriggerCost", int),
    ("BannerCost", int),
    ("TroopSoldiers", int),
    ("TroopArchers", int),
    ("EngageUnits", float),
    ("ShieldOffsetUnits", float),
    ("GateOutUnits", float),
    ("SpotClearUnits", float),
    ("ShieldMinHubLevel", int),
    ("ShieldStackMax", int),
    ("GateCost", int),
    ("GateTravelMin", int),
    ("GateTravelMax", int),
    ("GateOffsetUnits", float),
    ("BehindUnits", float),
    ("StandRangeFactor", float),
    ("FollowUnits", float),
    ("ShieldArriveUnits", float),
];

const FOLK: &[Field] = &[
    ("BannerOffsetUnits", float),
    ("BannerOutUnits", float),
    ("RecallSeconds", float),
    ("StairsUnits", float),
    ("HomeWarriors", int),
    ("EscortEndSeconds", float),
    ("SallyUnits", float),
    ("SallyFrontUnits", float),
    ("SallySafeUnits", float),
    ("SallyHoldUnits", float),
    ("CoverMarginUnits", float),
    ("CoverSpeed", float),
    ("RestBelow", float),
    ("RestShare", float),
    ("WatchWarriors", int),
    ("WatchArchers", int),
    ("WatchSurfaceMin", int),
];

fn combat() -> Shape {
    Shape::Struct(COMBAT)
}
