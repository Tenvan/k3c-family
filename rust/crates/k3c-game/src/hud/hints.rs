//! Port von `native/k3c-game/hud/hints.go`.
//!
//! Hinweise über der Welt (Spiegel von src/scenes/hints/actionHints.ts, B-319, W11.4, und guideHints.ts, S6.3, B-148):
//! je Spieler höchstens ein Aktions-Hinweis über seinem Monarchen (Ausbilden, Tauschen, Bau des Endbosses; Tasten-
//! Aktionen stehen im Pause-Menü › Tasten, B-741, B-807) und der nächste ungesehene Hinweis der geführten ersten Nacht.
//!
//! Abweichung von Go (Leitfaden § 3): `sim.AtLair` und `sim.SitePayable` kommen über die Sim-Naht `props::SimView`
//! (`action_hint` und `offers_price` nehmen `&dyn SimView`); Go-`[...]`-Tabellen sind Funktionen mit `match`.

use super::data::building_info;
use super::kampf::boss_display_name;
use super::seekarte_input::{at_harbor, hold_open};
use super::sitehints::{combat_hint, missing_step, need_text};
use super::texts::{tf, tr};
use super::values::res_name;
use super::values_texts::profession_text;
use crate::view::simview::SimView;
use k3c_sim::combat::TriggerNeed;
use k3c_sim::state::action_view::{trade_at, train_at};
use k3c_sim::state::{Player, Site, World};
use k3c_sim::world::travel::stairs_at;

/// viewRules.ts › PRICE_TAG_RANGE
pub const PRICE_TAG_RANGE_UNITS: f64 = 6.0;

/// HintKind ist die Art des Aktions-Hinweises.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum HintKind {
    #[default]
    None,
    Train,
    Buy,
    Sell,
    Lair,
    /// B-1385: an einer gebauten Treppe, die Aktionstaste führt hinab bzw. hinauf.
    StairsDown,
    StairsUp,
    /// B-1381: am fertigen Schiff, die Aktionstaste öffnet die Seekarte.
    SeaChart,
    /// B-1434: wie `SeaChart`, Halten bezahlt den Laderaum.
    SeaChartHold,
    /// NW10.6: am Horn bzw. Banner, wenn genau dort die Aktionstaste wirkt.
    Attack,
    Recall,
    Follow,
    /// NW16.1: Das Horn wirkt noch nicht, der erste fehlende Schritt; bzw. das Gold reicht nicht.
    HornNeeds(TriggerNeed),
    HornGold,
    /// NW16.2: Turm oder Mauer, der nächste Ausbau braucht die Hub-Stufe `n`.
    NeedsHub,
    /// B-1475: vor einem Lager, wie viele Landstreicher heute geholt wurden (`n` abgeholt, `name` zusammen).
    Camp,
}

impl HintKind {
    /// Bewirkt die Aktionstaste hier etwas? Nur dann steht sie vor dem Hinweis.
    pub fn acts(self) -> bool {
        !matches!(
            self,
            Self::None | Self::Lair | Self::HornNeeds(_) | Self::HornGold | Self::NeedsHub
        )
    }
}

/// HintKey ist der gewählte Aktions-Hinweis mit seinem Namen (Beruf bzw. Rohstoff) und seiner Zahl (voller Preis bzw. Hub-Stufe).
#[derive(Clone, Debug, Default, PartialEq)]
pub struct HintKey {
    pub lang: String,
    pub kind: HintKind,
    pub name: String,
    pub n: i64,
}

/// choose_hint wählt den Hinweis (playerHint): gefallen keiner; Ausbilden und Tauschen (Gewicht wie Bezahlen) auch am
/// Preisschild; der Bau des Endbosses (Gewicht 1) nur abseits eines Preisschilds.
pub fn choose_hint(
    down: bool,
    train: &str,
    side: &str,
    resource: &str,
    at_tag: bool,
    at_lair: bool,
) -> (HintKind, String) {
    if down {
        return (HintKind::None, String::new());
    }
    if !train.is_empty() {
        return (HintKind::Train, train.to_string());
    }
    if side == "sell" {
        return (HintKind::Sell, resource.to_string());
    }
    if !side.is_empty() {
        return (HintKind::Buy, resource.to_string());
    }
    if at_lair && !at_tag {
        return (HintKind::Lair, String::new());
    }
    (HintKind::None, String::new())
}

/// action_hint liest die Aktionen des Monarchen p an seinem Ort (`train_at`, `trade_at`, `SimView::at_lair` wie die
/// Aktionsliste des Servers, engine/net/actions.go).
pub fn action_hint(lang: &str, w: &World, p: &Player, sv: &dyn SimView) -> HintKey {
    if p.crown.is_some() {
        return HintKey {
            lang: lang.to_string(),
            ..Default::default()
        };
    }
    // Insel-Sicht wie Go `w.island` (B-1125): volles Lager am Händler, Dev-Bonus; ohne Insel `None` (Standbild, Replay).
    let isl = w.island_ref_view();
    if w.island_switch.as_ref().is_some_and(|s| s.manual) && at_harbor(w, p) {
        return HintKey {
            lang: lang.to_string(),
            kind: if hold_open(w, p, sv) {
                HintKind::SeaChartHold
            } else {
                HintKind::SeaChart
            },
            ..Default::default()
        };
    }
    if let Some(key) = stairs_key(lang, w, isl.as_ref(), p) {
        return key;
    }
    let site_hint = |(kind, n)| HintKey {
        lang: lang.to_string(),
        kind,
        n,
        ..Default::default()
    };
    if let Some(h) = combat_hint(w, p, isl.as_ref()) {
        return site_hint(h);
    }
    let (side, res) = trade_at(w, p, isl.as_ref());
    let (kind, name) = choose_hint(
        false,
        &train_at(w, p, isl.as_ref()),
        &side,
        &res,
        at_price_tag(w, p.x, sv),
        sv.at_lair(w, p),
    );
    if matches!(kind, HintKind::None | HintKind::Lair)
        && let Some(h) = missing_step(w, p, isl.as_ref())
    {
        return site_hint(h);
    }
    if kind == HintKind::None
        && let Some(key) = camp_key(lang, w, p.x)
    {
        return key;
    }
    // Der Bau-Hinweis nennt den Endboss, der in diesem Bau wartet (B-993).
    let name = match (kind, &w.lair_boss) {
        (HintKind::Lair, Some(b)) => b.id.clone(),
        _ => name,
    };
    HintKey {
        lang: lang.to_string(),
        kind,
        name,
        n: 0,
    }
}

/// hint_text ist der Text des Aktions-Hinweises ohne Tastennamen ("" = keiner).
pub fn hint_text(k: &HintKey) -> String {
    let lang = k.lang.as_str();
    match k.kind {
        HintKind::Train => {
            // B-1456: der Satz sagt, was die Ausbildung bringt
            let effect = format!("hint.trainFx.{}", k.name);
            tf(
                lang,
                "hint.train",
                &[
                    ("name", profession_text(lang, &k.name).into()),
                    ("effect", tr(lang, &effect).to_string().into()),
                ],
            )
        }
        HintKind::Buy => tf(lang, "hint.buy", &[("name", res_name(lang, &k.name).into())]),
        HintKind::Sell => tf(lang, "hint.sell", &[("name", res_name(lang, &k.name).into())]),
        HintKind::Lair if k.name.is_empty() => tr(lang, "hint.lair").to_string(),
        HintKind::Lair => tf(
            lang,
            "hint.lairBoss",
            &[("name", boss_display_name(lang, &k.name).into())],
        ),
        HintKind::StairsDown => tr(lang, "hint.stairsDown").to_string(),
        HintKind::StairsUp => tr(lang, "hint.stairsUp").to_string(),
        HintKind::SeaChart => tr(lang, "hint.sea").to_string(),
        HintKind::SeaChartHold => tr(lang, "hint.seaHold").to_string(),
        HintKind::Attack => tf(lang, "hint.attack", &[("n", k.n.into())]),
        HintKind::Recall => tf(lang, "hint.recall", &[("n", k.n.into())]),
        HintKind::Follow => tr(lang, "hint.follow").to_string(),
        HintKind::HornNeeds(need) => need_text(lang, need),
        HintKind::HornGold => tf(lang, "hint.hornGold", &[("n", k.n.into())]),
        HintKind::NeedsHub => tf(lang, "hint.needsHub", &[("n", k.n.into())]),
        HintKind::Camp if k.name == "0" => tr(lang, "hint.campEmpty").to_string(),
        HintKind::Camp => tf(
            lang,
            "hint.camp",
            &[("taken", k.n.into()), ("total", k.name.clone().into())],
        ),
        HintKind::None => String::new(),
    }
}

/// at_price_tag: Steht bei x ein Preisschild in Reichweite (unbezahlter, bezahlbarer Bauplatz oder Werkstatt mit freiem
/// Bogen-Regal, priceTagRules.ts › offersPrice)?
pub fn at_price_tag(w: &World, x: f64, sv: &dyn SimView) -> bool {
    w.sites
        .iter()
        .any(|s| (s.x - x).abs() < PRICE_TAG_RANGE_UNITS && offers_price(w, s, sv))
}

pub fn offers_price(w: &World, s: &Site, sv: &dyn SimView) -> bool {
    if s.state == "unpaid" {
        return sv.site_payable(w, s);
    }
    let info = building_info();
    let bow_rack = info.get("bowyer").map_or(0, |b| b.bow_rack);
    let hammer_rack = info.get("workshop").map_or(0, |b| b.hammer_rack);
    s.state == "built"
        && ((s.kind == "bowyer" && s.bows < bow_rack) || (s.kind == "workshop" && s.hammers < hammer_rack))
}

/// GuideId ist ein Hinweis der geführten ersten Nacht; am Bauplatz steht keiner mehr (🧑, 2026-11-05).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum GuideId {
    #[default]
    None = 0,
    Coin = 1,
    Dusk = 2,
    Recruit = 3,
}

/// GUIDE_ORDER ist die Reihenfolge, wenn mehrere passen.
pub const GUIDE_ORDER: [GuideId; 3] = [GuideId::Coin, GuideId::Dusk, GuideId::Recruit];

/// guide_keys sind die Text-Schlüssel der Hinweise (`None`: keiner).
pub fn guide_keys(id: GuideId) -> &'static str {
    match id {
        GuideId::None => "",
        GuideId::Coin => "guide.coin",
        GuideId::Dusk => "guide.dusk",
        GuideId::Recruit => "guide.recruit",
    }
}

/// GuideIcon ist das Bild vor dem Hinweistext (guideHints.ts › guideImage, B-811): Münze, Mond oder keins. hud zeichnet
/// beide aus eigenen Formen (Scheibe, Sichel), ohne Asset.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum GuideIcon {
    #[default]
    None,
    Coin,
    Moon,
}

/// guide_image ist das Bild eines Hinweises; ready false (keine Vorlagen zum Zeichnen) = keins, der Text steht allein.
pub fn guide_image(id: GuideId, ready: bool) -> GuideIcon {
    if !ready {
        return GuideIcon::None;
    }
    match id {
        GuideId::Coin => GuideIcon::Coin,
        GuideId::Dusk => GuideIcon::Moon,
        _ => GuideIcon::None,
    }
}

/// GuideHint ist ein gezeigter Hinweis: Ort in Units und das Objekt, an dem die Handlung erkannt wird (-1 = keins).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct GuideHint {
    pub id: GuideId,
    pub x: f64,
    pub target: i64,
}

/// GuideSeen merkt die gesehenen Hinweise (Bit je GuideId); gilt für alle Spieler dieses Geräts.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct GuideSeen(pub u8);

impl GuideSeen {
    pub fn has(self, id: GuideId) -> bool {
        self.0 & (1 << id as u8) != 0
    }
}

/// next_guide ist der nächste ungesehene Hinweis für den Monarchen bei x; gefallen keiner.
pub fn next_guide(w: &World, x: f64, down: bool, seen: GuideSeen) -> GuideHint {
    if down {
        return GuideHint::default();
    }
    for id in GUIDE_ORDER {
        if seen.has(id) {
            continue;
        }
        let h = guide_candidate(id, w, x);
        if h.id != GuideId::None {
            return h;
        }
    }
    GuideHint::default()
}

pub fn guide_candidate(id: GuideId, w: &World, x: f64) -> GuideHint {
    match id {
        GuideId::Coin => nearest_coin(w, x),
        GuideId::Dusk => {
            if w.cycle.phase == "dusk" {
                return GuideHint {
                    id: GuideId::Dusk,
                    x,
                    target: -1,
                };
            }
            GuideHint::default()
        }
        GuideId::Recruit => nearest_vagrant(w, x),
        GuideId::None => GuideHint::default(),
    }
}

/// nearest_coin ist die nächste Münze in Reichweite des Preisschilds.
pub fn nearest_coin(w: &World, x: f64) -> GuideHint {
    let mut best = GuideHint {
        target: -1,
        ..Default::default()
    };
    for c in &w.coins {
        if (c.x - x).abs() < PRICE_TAG_RANGE_UNITS && (best.id == GuideId::None || (c.x - x).abs() < (best.x - x).abs())
        {
            best = GuideHint {
                id: GuideId::Coin,
                x: c.x,
                target: c.id,
            };
        }
    }
    best
}

/// nearest_vagrant ist der nächste Landstreicher in Reichweite des Preisschilds.
pub fn nearest_vagrant(w: &World, x: f64) -> GuideHint {
    let mut best = GuideHint {
        target: -1,
        ..Default::default()
    };
    for t in &w.troops {
        if t.is_wild()
            && (t.x - x).abs() < PRICE_TAG_RANGE_UNITS
            && (best.id == GuideId::None || (t.x - x).abs() < (best.x - x).abs())
        {
            best = GuideHint {
                id: GuideId::Recruit,
                x: t.x,
                target: t.id,
            };
        }
    }
    best
}

/// guide_done: Handlung erledigt (Münze aufgehoben, Nacht da, Landstreicher ist Bauer).
pub fn guide_done(h: &GuideHint, w: &World) -> bool {
    match h.id {
        GuideId::Coin => !w.coins.iter().any(|c| c.id == h.target),
        GuideId::Dusk => w.cycle.phase == "night",
        GuideId::Recruit => w.troops.iter().any(|t| t.id == h.target && !t.is_wild()),
        GuideId::None => false,
    }
}

/// step_guide: Ist der zuletzt gezeigte Hinweis erledigt, gilt er als gesehen; dann kommt der nächste.
pub fn step_guide(prev: GuideHint, w: &World, x: f64, down: bool, seen: &mut GuideSeen) -> GuideHint {
    if prev.id != GuideId::None && !seen.has(prev.id) && guide_done(&prev, w) {
        seen.0 |= 1 << prev.id as u8;
    }
    next_guide(w, x, down, *seen)
}

/// So nah steht der Monarch „vor dem Lager“ (Units).
const AT_CAMP: f64 = 4.0;

/// An einer gebauten Treppe (B-1385).
fn stairs_key(lang: &str, w: &World, isl: Option<&k3c_sim::state::IslandRef>, p: &Player) -> Option<HintKey> {
    let up = stairs_at(w, isl, p)?.via == "stairsUp";
    Some(HintKey {
        lang: lang.to_string(),
        kind: if up { HintKind::StairsUp } else { HintKind::StairsDown },
        ..Default::default()
    })
}

/// Der Hinweis vor einem Lager (B-1475).
fn camp_key(lang: &str, w: &World, x: f64) -> Option<HintKey> {
    let (taken, total) = camp_at(w, x)?;
    Some(HintKey {
        lang: lang.to_string(),
        kind: HintKind::Camp,
        name: total.to_string(),
        n: taken,
    })
}

/// Das Lager bei `x`: heute abgeholt und zusammen (abgeholt plus wartend).
fn camp_at(w: &World, x: f64) -> Option<(i64, i64)> {
    let camp = w.camps.iter().find(|c| (c.x - x).abs() <= AT_CAMP)?;
    let waiting = k3c_sim::building::tavern::vagrants_at(w, camp.x);
    Some((camp.taken, camp.taken + waiting))
}
