//! Welche Blätter ein Effekt in gemalten Stufen zeigt, wie lange und wie viele davon dicht beieinander; reine Rechnung.

use super::effects::{Effect, Kind};
use super::painted_ambush::TRAIL;
use crate::art::{Clip, Painted};

pub const IDLE: &str = "idle";
pub const SWING: &str = "effekte/schwung";
/// Sekunden, bis der letzte Lichtfunke über einem fertigen Bau verglüht.
pub const SPARK_SECONDS: f64 = 1.9;
/// Sekunden, die Münzen aus dem Geldsack zu sehen sind.
const COIN_SECONDS: f64 = 1.0;

/// Was ein Blatt zeigt: Staub und Splitter, Licht oder beides.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Part {
    Dust,
    Light,
}

/// Ein Blatt eines Ereignisses: Kennung, Spielarten, Höhe über der Gehlinie und Größe, Verzögerung, größte Neigung.
#[derive(Debug, PartialEq)]
pub struct Leaf {
    pub id: &'static str,
    pub anims: &'static [&'static str],
    pub part: Part,
    /// Höhe in Units; `None` = Höhe des Effekts
    pub up: Option<f32>,
    pub size: f32,
    pub delay: f64,
    pub lean: f32,
}

const fn leaf(id: &'static str, part: Part, up: Option<f32>, size: f32, delay: f64) -> [Leaf; 1] {
    [Leaf {
        id,
        anims: &[IDLE],
        part,
        up,
        size,
        delay,
        lean: 0.0,
    }]
}

const fn sparks(part: Part) -> [Leaf; 1] {
    [Leaf {
        id: "effekte/funken",
        anims: &["schlag-1", "schlag-2"],
        part,
        up: None,
        size: 1.0,
        delay: 0.0,
        lean: 0.55,
    }]
}

const HIT: [Leaf; 1] = sparks(Part::Light);
const CHIPS: [Leaf; 1] = sparks(Part::Dust);
const FALL: [Leaf; 1] = leaf("effekte/sturz", Part::Dust, Some(0.0), 1.25, 0.4);
const DOWN: [Leaf; 1] = leaf("effekte/sturz", Part::Dust, Some(0.0), 1.8, 0.25);
const WORK: [Leaf; 1] = leaf("effekte/baustaub", Part::Dust, Some(0.0), 1.0, 0.0);
const DONE: [Leaf; 1] = leaf("effekte/baufertig", Part::Dust, Some(0.0), 1.15, 0.0);
const COIN: [Leaf; 1] = leaf("effekte/muenzglanz", Part::Light, Some(0.45), 1.0, 0.0);
const GIVE: [Leaf; 1] = leaf("effekte/muenzglanz", Part::Light, Some(1.7), 0.7, 0.0);

/// Die Blätter eines Effekts. Der Treffer teilt sich: Funken blitzen höchstens dreimal je Sekunde (`Kind::Hit`), Splitter
/// fliegen bei jedem Treffer (`Kind::Damage`).
pub fn leaves(k: Kind) -> &'static [Leaf] {
    match k {
        Kind::Hit => &HIT,
        Kind::Damage => &CHIPS,
        Kind::Kill => &FALL,
        Kind::Down => &DOWN,
        Kind::Build => &WORK,
        Kind::Built => &DONE,
        Kind::Coin => &COIN,
        Kind::CoinGive => &GIVE,
        Kind::Swing | Kind::NoTarget | Kind::Skill | Kind::CoinLoss | Kind::Ambush => &[],
    }
}

/// So viele gleiche Effekte leben höchstens dicht beieinander, damit Licht und Staub nicht zu einem Klumpen werden.
fn crowd(k: Kind) -> usize {
    match k {
        Kind::Hit | Kind::Built | Kind::Build => 1,
        Kind::Coin | Kind::CoinGive => 2,
        _ => 3,
    }
}

/// Abstand in Units, bis zu dem zwei Effekte als „dieselbe Stelle“ zählen.
const NEAR: f64 = 0.9;

/// Macht aus dem Effekt `e` den der gemalten Welt: Dauer des Blatts, ein Teil statt vieler. `None`, wenn an der Stelle schon
/// genug davon zu sehen ist. Was noch auf den Einschlag eines Zaubers wartet, zählt nur gegen anderes Wartendes.
pub fn dress(mut e: Effect, art: &Painted, living: &[Effect]) -> Option<Effect> {
    let same = |o: &&Effect| o.kind == e.kind && o.waits() == e.waits() && (o.x - e.x).abs() < NEAR;
    let near = living.iter().filter(same).count();
    if e.kind == Kind::Skill || e.kind == Kind::NoTarget {
        return Some(e);
    }
    if near >= crowd(e.kind) {
        return None;
    }
    e.nth = u32::try_from(near).unwrap_or(0);
    let clip = |l: &Leaf| Some(l.delay + art.clip(l.id, l.anims.first()?)?.seconds());
    let sheet = leaves(e.kind).iter().filter_map(clip).fold(0.0, f64::max);
    e.look.duration = match e.kind {
        Kind::Built => sheet.max(SPARK_SECONDS),
        Kind::CoinLoss => COIN_SECONDS,
        Kind::Ambush => art.clip(TRAIL, IDLE).map_or(e.look.duration, Clip::seconds),
        Kind::Swing => art.clip(SWING, IDLE).map_or(e.look.duration, Clip::seconds),
        _ if sheet > 0.0 => sheet,
        _ => e.look.duration,
    };
    if e.kind != Kind::CoinLoss {
        e.look.particles = 0;
    }
    Some(e)
}

/// Höhe der Körpermitte in Welt-px für einen Treffer am Ziel der Art `target`.
pub fn body_px(target: &str) -> f64 {
    match target {
        "player" => 60.0,
        "site" | "castle" | "merchant" => 36.0,
        _ => 30.0,
    }
}
