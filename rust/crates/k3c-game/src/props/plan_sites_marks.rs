//! Zeichenliste der Bauplätze, Teil 2: Wartegrund, Risse und Schutt.

use k3c_sim::state::Site;

use super::buildings::Look;
use super::data::{materials, ruin_cost, upgrade_cost};
use super::dojo::{DOJO, DOJO_CRACKS};
use super::plan::{GOLD, Item, POOR_RED, Planner, Shape};
use super::plan_board::{Kind, OVER_KING};
use super::plan_cost::{TEXT, resource_icon};
use super::sites::{TextKey, TextWhat, WaitReason};

/// Schäden je Schadensstufe, auf Mauerwerk (2 × 2,6 Units) und auf Holz (2 × 1,5 Units).
const STONE_CRACKS: [&str; 3] = ["objekte/riss-1", "objekte/riss-2", "objekte/riss-3"];
const WOOD_CRACKS: [&str; 3] = ["objekte/riss-holz-1", "objekte/riss-holz-2", "objekte/riss-holz-3"];
/// Ein Turm mit eigenen Schadensblättern (die Pagode in Sengoku), deckungsgleich auf seinem Fußpunkt; geladen sind sie nur in
/// seiner Welt.
const TOWER_CRACKS: [&str; 3] = ["objekte/riss-turm-1", "objekte/riss-turm-2", "objekte/riss-turm-3"];

/// Blatt und Lage des Schadens der Stufe `stage` (1 … 3) am Bau mit Bild `anim`; `own`: Seine Welt hat dafür eigene Blätter.
fn crack_of(kind: &str, own: bool, anim: &str, stage: i64) -> Option<(Look, Wound)> {
    let i = usize::try_from(stage - 1).ok().filter(|i| *i < 3)?;
    if kind == DOJO {
        return Some((Look::new(DOJO_CRACKS[i], "idle"), WHOLE));
    }
    if let Some(s) = super::wonders::sheets(kind) {
        return Some((Look::new(s.cracks[i], "idle"), WHOLE));
    }
    if own {
        let pose = if anim == "stand" { "stand" } else { "idle" };
        return Some((Look::new(TOWER_CRACKS[i], pose), WHOLE));
    }
    let w = wound(kind, anim)?;
    let sheets = if w.wood { WOOD_CRACKS } else { STONE_CRACKS };
    Some((Look::new(sheets[i], "idle"), w))
}

/// Ein eigenes Schadensblatt liegt deckungsgleich auf dem Bau.
const WHOLE: Wound = Wound {
    x: 0.0,
    y: 0.0,
    k: 1.0,
    wood: false,
};

/// Freie Wandfläche eines Baus für den Schaden (die Treppe hinab hat keine): Mitte und Fuß in Units ab Fußpunkt, Größe, Holz oder Stein.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Wound {
    x: f64,
    y: f64,
    k: f64,
    wood: bool,
}

/// Die Wandfläche der Platzart `kind` im Bild `anim`: Die erste Stufe ist aus Holz, Mauern, Schmiede und Türme danach aus Stein.
fn wound(kind: &str, anim: &str) -> Option<Wound> {
    let first = anim == "stand";
    let (x, y, k, wood) = match kind {
        "wall" if first => (0.0, 0.0, 0.95, true),
        "wall" => (0.0, 0.05, 0.72, false),
        "tower" => (0.0, 1.3, 0.85, false),
        "barracks" => (-2.2, 0.4, 0.62, first),
        "smithy" => (-2.4, 1.5, 0.5, false),
        "stairsUp" => (0.9, 0.1, 0.72, false),
        "workshop" => (1.1, 0.2, 0.8, true),
        "bowyer" => (-0.8, 0.1, 0.8, true),
        "storage" => (0.0, 0.3, 0.9, true),
        "nursery" => (-1.75, 0.1, 0.6, true),
        "tavern" => (-1.8, 0.5, 0.8, true),
        "healer" => (-1.7, 0.0, 0.6, true),
        "armory" => (0.0, 0.1, 0.8, true),
        "ship" => (0.0, 0.4, 1.1, true),
        _ => return None,
    };
    Some(Wound { x, y, k, wood })
}

impl Planner {
    /// `site_status`: Wartegrund eines Platzes (Text „Name: Grund“, Zeichen darüber); `n` = Tiefe bzw. Stufe für das
    /// Material.
    pub fn site_status(&mut self, s: &Site, r: WaitReason, state: &str, n: i64) {
        let n = if s.state == "built" { s.level.max(1) } else { n };
        // B-1513: negatives `n` = Ruine der Stufe -n, sie kostet die Hälfte
        let n = if s.fallen > 0 { -s.fallen } else { n };
        let key = TextKey {
            kind: s.kind.clone(),
            state: state.to_string(),
            n,
            m: i64::from(r as u8),
            ..TextKey::new(TextWhat::Status)
        };
        let cost = if s.state == "built" {
            upgrade_cost(&s.kind, n).unwrap_or_default()
        } else {
            ruin_cost(&s.kind, n)
        };
        let need = materials(&cost).first().copied().unwrap_or("");
        self.with_text(key, |p, text| p.wait_board(s.x, r, text, need));
    }

    /// `wait_board`: Wartegrund über der Krone: nah am König Wort und Zeichen, sonst nur das Zeichen.
    pub(super) fn wait_board(&mut self, x: f64, r: WaitReason, text: &str, need: &str) {
        let clr = if r == WaitReason::Worker { GOLD } else { POOR_RED };
        self.board(x, Kind::Note, |p| {
            p.label_sized(x, OVER_KING, text, clr, TEXT);
            p.wait_sign(x, OVER_KING + 0.95, r, need);
        });
        self.board(x, Kind::Sign, |p| p.wait_sign(x, OVER_KING, r, need));
    }

    /// `wait_sign`: drei Goldpunkte (Bauer fehlt), das Icon des fehlenden Materials oder gekreuzte Schwerter (Gefahr).
    fn wait_sign(&mut self, x: f64, y: f64, r: WaitReason, need: &str) {
        let icon = match r {
            WaitReason::Material => resource_icon(need),
            WaitReason::Danger => "icons/icon-schwerter",
            _ => "",
        };
        if self.top_icon(Look::new(icon, "idle"), x, y, 0.85) {
            return;
        }
        for i in 0..3 {
            self.top.push(Item {
                shape: Shape::Gem,
                x: x + 0.38 * (i - 1) as f64,
                y: y + 0.3,
                w: 0.14,
                phase: i,
                ..Default::default()
            });
        }
    }

    /// `damage`: Schaden der Stufe `stage` am Gebäude mit Bild `l`. Er liegt auf der Wand des Baus (`wound`), hinter den Figuren
    /// und im Licht der Szene.
    pub(super) fn damage(&mut self, s: &Site, l: Look, stage: i64) {
        let own = s.kind == "tower" && self.size(Look::new(TOWER_CRACKS[0], "idle")).is_some();
        let Some((crack, w)) = crack_of(&s.kind, own, l.anim, stage) else {
            return;
        };
        self.wall_mark(crack, s.x + w.x, w.y, w.k);
    }

    /// Ein Stück auf der Wand; knapp über dem Boden, damit es keinen eigenen Schatten wirft.
    pub(super) fn wall_mark(&mut self, look: Look, x: f64, y: f64, k: f64) {
        if self.size(look).is_some() {
            self.body.push(Item {
                shape: Shape::Sprite,
                look,
                x,
                y: y.max(0.01),
                w: k,
                ..Default::default()
            });
        } else {
            self.lack(look);
        }
    }

    /// `rubble`: Schutthaufen am Fuß einer Ruine der Breite `w`.
    pub fn rubble(&mut self, x: f64, w: f64) {
        self.wall_mark(Look::new("objekte/schutt", "idle"), x, 0.0, (w / 3.7).clamp(0.5, 1.3));
    }
}

#[cfg(test)]
#[path = "plan_sites_marks_tests.rs"]
mod plan_sites_marks_tests;
