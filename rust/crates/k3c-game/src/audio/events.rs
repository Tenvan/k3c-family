//! Port von `native/k3c-game/audio/events.go`: Ereignis → Klang und Lautstärke je Spielerhälfte.

use k3c_sim::state::{Player, World};

use super::omen::WINDUP_EVENT;
use crate::view::frame::{CueKind, Event};

/// Klang eines Ereignisses: Slot im Register und ob er überall gleich laut klingt (Warnung).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct SoundCue {
    pub slot: &'static str,
    pub global: bool,
}

const fn cue(slot: &'static str, global: bool) -> SoundCue {
    SoundCue { slot, global }
}

/// Ein Spieler kommt auf einer anderen Ebene an.
pub const ARRIVED_EVENT: &str = "arrived";

/// Ein Spieler reitet über die Treppe auf eine andere Ebene (`game::loading_beside`); die Stufe des Ereignisses ist die
/// tiefere der beiden, in ihrem Raum hallt der Galopp.
pub const STAIRS_DOWN_EVENT: &str = "stairsDown";
pub const STAIRS_UP_EVENT: &str = "stairsUp";

/// Eine Münze verlässt den Beutel; `to` nennt, wofür.
pub const COIN_GIVE_EVENT: &str = "coinGive";

/// Zuordnung Ereignis → Klang wie src/audio/events.ts › CUES; Warnungen (global) senken die Musik.
pub const EVENT_CUES: [(&str, SoundCue); 43] = [
    ("coinPickup", cue("sfx:coin", false)),
    ("hit", cue("sfx:hit", false)),
    ("kill", cue("sfx:kill", false)),
    ("arrow", cue("sfx:arrow", false)),
    ("strike", cue("sfx:strike", false)),
    // B-1431: der Hieb des Ninjas aus dem Versteck klingt wie der des Monarchen
    ("ambush", cue("sfx:strike", false)),
    ("built", cue("sfx:build", false)),
    ("crownFallen", cue("sfx:death", false)),
    ("skillPoint", cue("sfx:skill", false)),
    // an der Oberfläche; unter Tage hat jede Ebene ihren Klang (`depths::LEVELS`)
    (ARRIVED_EVENT, cue("sfx:arrived", false)),
    // Schild, Markierung, Händler; Bau und Anwerben haben ihren eigenen Klang (`give_slot`)
    (COIN_GIVE_EVENT, cue("sfx:coinGive", false)),
    ("coinDrop", cue("sfx:coinDrop", false)),
    ("mountBought", cue("sfx:coinPile", false)),
    // B-1579: Rücktausch ohne Münzen
    ("mountSwapped", cue("sfx:uiConfirm", false)),
    ("hermitPaid", cue("sfx:coinPile", false)),
    ("bannerTaken", cue("sfx:bannerTaken", false)),
    ("bannerReturned", cue("sfx:bannerBack", false)),
    ("attackOrdered", cue("sfx:attackCall", false)),
    (STAIRS_DOWN_EVENT, cue("sfx:stairsDown", false)),
    (STAIRS_UP_EVENT, cue("sfx:stairsUp", false)),
    ("buildProgress", cue("sfx:buildProgress", false)),
    ("bossSpawned", cue("sfx:boss", true)),
    ("bossDefeated", cue("sfx:bossFallen", false)),
    // B-1370: tiefer Vorbote, solange ein Gegner ausholt; `omen` hält ihn selten
    (WINDUP_EVENT, cue("sfx:windup", false)),
    ("dusk", cue("sfx:warn", true)),
    ("wave", cue("sfx:warn", true)),
    ("castleFallen", cue("sfx:warn", true)),
    // RU62.2: abgelehnter Einwurf bei vollem Schiff, nur beim Zuhörer in der Nähe
    ("cargoFull", cue(SLOT_UI_DENIED, false)),
    // B-1333: Begleiter kommt oder springt, heilt, darf nicht wechseln
    ("companionArrived", cue("sfx:arrived", false)),
    ("companionHeal", cue("sfx:skill:groupHeal", false)),
    ("companionSwapDenied", cue(SLOT_UI_DENIED, false)),
    // B-1418: die besonderen Bauten, alle aus vorhandenen Klängen; das Königsschwert unterscheidet `pull_slot`
    ("sphinxRoar", cue("sfx:skill:taunt", false)),
    ("sunBeam", cue("sfx:skill:fireball", false)),
    ("drumCall", cue("sfx:attackCall", false)),
    ("drumEnded", cue("sfx:bannerBack", false)),
    ("nileGauge", cue("sfx:skill:heal", false)),
    ("masterArrived", cue("sfx:arrived", false)),
    ("heroJoined", cue("sfx:bannerTaken", false)),
    ("heroFell", cue("sfx:death", false)),
    (SWORD_PULL_EVENT, cue("sfx:skill:divineShield", false)),
    ("omen", cue("sfx:skill:mage", false)),
    ("specialUsed", cue("sfx:coinPay", false)),
    ("specialRejected", cue(SLOT_UI_DENIED, false)),
];

/// Der Klang des Ereignisses `name` (None = still).
pub fn event_cue(name: &str) -> Option<SoundCue> {
    EVENT_CUES.iter().find(|(n, _)| *n == name).map(|(_, c)| *c)
}

/// Klang einer gegebenen Münze nach ihrem Ziel (B-1430): in den Bau, zum Landstreicher, sonst hingelegt.
pub fn give_slot(e: &Event) -> &'static str {
    match e.data.get("to").and_then(|v| v.as_str()) {
        Some("site") => "sfx:coinPay",
        Some("recruit") => "sfx:coinRecruit",
        _ => "sfx:coinGive",
    }
}

/// Ein König zieht am Schwert im Stein; `won` sagt, ob es sich löst.
pub const SWORD_PULL_EVENT: &str = "swordPull";

/// Klang des Versuchs: Das Schwert löst sich hell, oder es schlägt dumpf im Stein an.
pub fn pull_slot(e: &Event) -> &'static str {
    match e.data.get("won").and_then(|v| v.as_bool()) {
        Some(true) => "sfx:skill:divineShield",
        _ => "sfx:skill:shieldBash",
    }
}

/// Ereignis eines gewirkten Skills; sein Slot kommt aus `Register::skill_slot` (skills.ts).
pub const SKILL_CAST_EVENT: &str = "skillCast";

/// Klänge der Bedienung (B-1386), Rezepte in `tools/soundpaint/cues/menu.ts`.
pub const SLOT_UI_SELECT: &str = "sfx:uiSelect";
pub const SLOT_UI_CONFIRM: &str = "sfx:uiConfirm";
pub const SLOT_UI_BACK: &str = "sfx:uiBack";
pub const SLOT_UI_DENIED: &str = "sfx:uiDenied";
pub const SLOT_UI_PAUSE: &str = "sfx:uiPause";
pub const SLOT_UI_RESUME: &str = "sfx:uiResume";

/// Ob der Slot ein Klang der Bedienung ist: Er antwortet auf eine Taste, darum dämpft ihn die Nacht nicht, und er klingt
/// weiter, während das Spiel steht.
pub fn is_ui(slot: &str) -> bool {
    slot.starts_with("sfx:ui")
}

pub const SLOT_HUB: &str = "sfx:hub";
/// Wetter-Ambient (RU62.7): Sturm für den Taifun, strömendes Wasser für die Flut; als Schleife, solange die Wetternacht wirkt.
pub const SLOT_STORM: &str = "ambient:sturm";
pub const SLOT_FLOOD: &str = "ambient:flut";
/// Schleifen-Schlüssel des Wetters (darunter liegt der Hufschlag, darüber die Landschaft).
pub const WEATHER_LOOP_KEY: i64 = 1000;

/// Menü-Klang eines Cues ("" = still).
pub fn cue_slot(k: CueKind) -> &'static str {
    match k {
        CueKind::Move => SLOT_UI_SELECT,
        CueKind::Confirm | CueKind::ChartOpened => SLOT_UI_CONFIRM,
        CueKind::Back | CueKind::ChartShut | CueKind::SkillsShut => SLOT_UI_BACK,
        CueKind::Denied => SLOT_UI_DENIED,
        CueKind::Pause => SLOT_UI_PAUSE,
        CueKind::Resume => SLOT_UI_RESUME,
        CueKind::Joined
        | CueKind::Left
        | CueKind::Saved
        | CueKind::SaveFailed
        | CueKind::Error
        | CueKind::DeviceConnected
        | CueKind::DeviceLost
        | CueKind::Rebound
        | CueKind::CompanionJoined
        | CueKind::CompanionLeft => "",
    }
}

/// Pegel wie events.ts: Rand des sichtbaren Bereichs, Nacht leise; Hufschlag ab diesem Tempo.
pub const EDGE_GAIN: f64 = 0.5;
pub const NIGHT_GAIN_VAL: f64 = 0.6;
pub const RIDE_MIN_SPEED: f64 = 0.3;

/// Pegelfaktor der Effekte zur Tageszeit (events.ts › nightGain).
pub fn night_gain(phase: &str) -> f64 {
    if phase == "night" { NIGHT_GAIN_VAL } else { 1.0 }
}

/// Sichtbarer Ausschnitt eines lokalen Spielers in Units (events.ts › Listener).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ear {
    pub center: f64,
    pub span: f64,
}

/// Lautstärke 0 … 1 einer Quelle bei x wie events.ts › attenuation: im Ausschnitt eines Ohrs 1, darüber hinaus ab
/// `EDGE_GAIN` fallend bis 0 nach einer Bildschirmbreite; das lauteste Ohr gilt.
pub fn attenuation(x: f64, has_x: bool, ears: &[Ear], global: bool) -> f64 {
    if global || ears.is_empty() || !has_x {
        return 1.0;
    }
    let best = ears
        .iter()
        .map(|e| ((x - e.center).abs() - e.span / 2.0).max(0.0) / e.span.max(1.0))
        .fold(f64::INFINITY, f64::min);
    if best == 0.0 {
        return 1.0;
    }
    (EDGE_GAIN * (1.0 - best)).max(0.0)
}

/// Ort eines Ereignisses in Units: Feld x, sonst der Ort des genannten Spielers (player) in `w`; ohne beides
/// `(0, false)` (keine Dämpfung). Vorbild events.ts › eventX mit dem Ort des Effekts als Rückfall.
pub fn event_x(e: &Event, w: Option<&World>) -> (f64, bool) {
    if let Some(x) = number(e.data.get("x")) {
        return (x, true);
    }
    let Some(p) = number(e.data.get("player")) else {
        return (0.0, false);
    };
    let Some(w) = w else {
        return (0.0, false);
    };
    match w.players.iter().find(|m| m.index as f64 == p) {
        Some(m) => (m.x, true),
        None => (0.0, false),
    }
}

/// Liest eine Zahl aus einem Ereignis-Feld (JSON-Zahl, ganz oder gebrochen).
pub fn number(v: Option<&serde_json::Value>) -> Option<f64> {
    v?.as_f64()
}

/// Meldet, ob man den Hufschlag eines Monarchen hört (events.ts › rideLoops): lebt und bewegt sich.
pub fn riding(p: Option<&Player>) -> bool {
    p.is_some_and(|p| p.crown.is_none() && p.vx.abs() >= RIDE_MIN_SPEED)
}

/// Wetter-Ambient der Stufe `w`: Schlüssel und Slot, solange die Wetternacht wirkt (Phase `active`) und die Stufe an
/// der Oberfläche liegt; Vorboten, Morgen und Tiefe: still (RU62.7).
pub fn weather_ambient(w: &World) -> Option<(i64, &'static str)> {
    use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase};
    if w.biome.depth != 0 {
        return None;
    }
    let s = w.weather?;
    if s.phase != WeatherPhase::Active {
        return None;
    }
    Some(match s.kind {
        WeatherKind::Taifun => (WEATHER_LOOP_KEY, SLOT_STORM),
        WeatherKind::Flut => (WEATHER_LOOP_KEY + 1, SLOT_FLOOD),
    })
}
