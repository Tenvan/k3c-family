//! Port von `native/k3c-game/props/plan_sites.go` (Teil 2: Wartegrund, Risse, Schutt): `site_status`, `status`, `cracks`,
//! `rubble`.

use k3c_sim::state::Site;

use super::buildings::Look;
use super::data::{build_cost, materials, upgrade_cost};
use super::plan::{DARK, GOLD, Item, POOR_RED, Planner, STONE_GRAY, Shape, WHITE, px};
use super::plan_board::{Kind, OVER_KING};
use super::plan_cost::resource_icon;
use super::sites::{TextKey, TextWhat, WaitReason};

/// `WAIT_COLOR`: Farbe von Symbol und Text je Wartegrund (siteStatusView.ts › COLOR), Index = `WaitReason`.
pub const WAIT_COLOR: [[[u8; 4]; 2]; 4] = [
    [[0; 4], [0; 4]],
    [[76, 201, 240, 255], WHITE],
    [[255, 143, 163, 255], [255, 143, 163, 255]],
    [[230, 57, 70, 255], [255, 107, 107, 255]],
];

/// `CRACK_LINES`: Risse als Linienzüge in Anteilen der Breite (−0,5 … 0,5) und Höhe (0 … 1); je Stufe mehr.
pub const CRACK_LINES: [&[[f64; 2]]; 5] = [
    &[[-0.2, 0.95], [-0.12, 0.75], [-0.22, 0.6], [-0.15, 0.45]],
    &[[0.25, 0.85], [0.18, 0.65], [0.28, 0.5]],
    &[[-0.38, 0.4], [-0.3, 0.28], [-0.36, 0.15]],
    &[[0.05, 0.55], [0.12, 0.4], [0.04, 0.25], [0.1, 0.1]],
    &[[0.36, 0.35], [0.3, 0.2]],
];

/// `CRACKS_PER_STAGE`: Zahl der Risse je Schadensstufe.
pub const CRACKS_PER_STAGE: [usize; 4] = [0, 2, 4, 5];

/// `RUBBLE_STONES`: Steine des Trümmerhaufens (Mitte als Anteil der Breite, Breite und Höhe in Spiel-Pixeln).
pub const RUBBLE_STONES: [[f64; 3]; 6] = [
    [-0.42, 22.0, 12.0],
    [-0.3, 18.0, 16.0],
    [-0.18, 26.0, 10.0],
    [0.32, 20.0, 14.0],
    [0.44, 16.0, 10.0],
    [0.2, 24.0, 9.0],
];

/// Gemalte Schäden je Schadensstufe, auf Mauerwerk (2 × 2,6 Units) und auf Holz (2 × 1,5 Units).
const STONE_CRACKS: [&str; 3] = ["objekte/riss-1", "objekte/riss-2", "objekte/riss-3"];
const WOOD_CRACKS: [&str; 3] = ["objekte/riss-holz-1", "objekte/riss-holz-2", "objekte/riss-holz-3"];
/// Die Pagode (Turm in Sengoku) hat eigene Schadensblätter, deckungsgleich auf ihrem Fußpunkt.
const PAGODA: &str = "gebaeude-paper/pagode";
const PAGODA_CRACKS: [&str; 3] = [
    "objekte/riss-pagode-1",
    "objekte/riss-pagode-2",
    "objekte/riss-pagode-3",
];

/// Blatt und Lage des Schadens der Stufe `stage` (1 … 3) am Bau mit Bild `asset`, `anim`.
fn crack_of(kind: &str, asset: &str, anim: &str, stage: i64) -> Option<(Look, Wound)> {
    let i = usize::try_from(stage - 1).ok().filter(|i| *i < 3)?;
    if asset == PAGODA {
        let pose = if anim == "stand" { "stand" } else { "idle" };
        let whole = Wound {
            x: 0.0,
            y: 0.0,
            k: 1.0,
            wood: false,
        };
        return Some((Look::new(PAGODA_CRACKS[i], pose), whole));
    }
    let w = wound(kind, anim)?;
    let sheets = if w.wood { WOOD_CRACKS } else { STONE_CRACKS };
    Some((Look::new(sheets[i], "idle"), w))
}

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

const BLACK: [u8; 4] = [0, 0, 0, 255];

impl Planner {
    /// `site_status`: Wartegrund eines Platzes (Text „Name: Grund“, Symbol darüber); `n` = Tiefe bzw. Stufe für das
    /// Material.
    pub fn site_status(&mut self, s: &Site, r: WaitReason, state: &str, n: i64, x: f64, y: f64) {
        let n = if s.state == "built" { s.level.max(1) } else { n };
        let key = TextKey {
            kind: s.kind.clone(),
            state: state.to_string(),
            n,
            m: i64::from(r as u8),
            ..TextKey::new(TextWhat::Status)
        };
        if self.gilded() {
            let cost = if s.state == "built" {
                upgrade_cost(&s.kind, n).unwrap_or_default()
            } else {
                build_cost(&s.kind, n)
            };
            let need = materials(&cost).first().copied().unwrap_or("");
            return self.with_text(key, |p, text| p.wait_board(x, r, text, need));
        }
        self.with_text(key, |p, text| p.status(x, y, r, text));
    }

    /// `wait_board`: Wartegrund der gemalten Welt über der Krone: nah am König Wort und Zeichen, sonst nur das Zeichen.
    pub(super) fn wait_board(&mut self, x: f64, r: WaitReason, text: &str, need: &str) {
        let clr = if r == WaitReason::Worker { GOLD } else { POOR_RED };
        self.board(x, Kind::Note, |p| {
            p.label_sized(x, OVER_KING, text, clr, 0.7);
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

    /// `status`: Text mit Unterkante y, darüber das Symbol (Kreis Bauer, Quadrat Material, Dreieck Gefahr).
    pub fn status(&mut self, x: f64, y: f64, r: WaitReason, text: &str) {
        let c = WAIT_COLOR[r as usize];
        self.label_sized(x, y, text, c[1], super::plan_cost::SMALL);
        let sy = y + 1.25 + px(18.0);
        match r {
            WaitReason::Worker => {
                self.top.push(Item {
                    shape: Shape::Circle,
                    x,
                    y: sy,
                    w: px(12.0),
                    clr: c[0],
                    ..Default::default()
                });
                self.top.push(Item {
                    shape: Shape::Ring,
                    x,
                    y: sy,
                    w: px(12.0),
                    size: px(3.0),
                    clr: BLACK,
                    ..Default::default()
                });
            }
            WaitReason::Material => {
                Planner::rect(&mut self.top, x, sy - px(12.0), px(24.0), px(24.0), c[0]);
                self.top.push(Item {
                    shape: Shape::Frame,
                    x,
                    y: sy - px(12.0),
                    w: px(24.0),
                    h: px(24.0),
                    size: px(3.0),
                    clr: BLACK,
                    ..Default::default()
                });
            }
            _ => self.top.push(Item {
                shape: Shape::Tri,
                x,
                y: sy - px(12.0),
                w: px(28.0),
                h: px(26.0),
                clr: c[0],
                ..Default::default()
            }),
        }
    }

    /// `cracks`: Risse über einem Gebäude der Breite w und Höhe h (damageView.ts › drawDamage).
    pub fn cracks(&mut self, x: f64, w: f64, h: f64, stage: i64) {
        let width = if stage == 3 { px(4.0) } else { px(3.0) };
        let clr = [23, 23, 23, 217];
        for line in &CRACK_LINES[..CRACKS_PER_STAGE[stage as usize]] {
            for i in 1..line.len() {
                let (a, b) = (line[i - 1], line[i]);
                self.top.push(Item {
                    shape: Shape::Line,
                    x: x + a[0] * w,
                    y: a[1] * h,
                    x2: x + b[0] * w,
                    y2: b[1] * h,
                    size: width,
                    clr,
                    ..Default::default()
                });
            }
        }
    }

    /// `damage`: Schaden am Gebäude mit Bild `l`; (`full`, `crack`, `h`) = Breite, Breite der Risse und Höhe. Gemalt liegt er
    /// auf der Wand des Baus (`wound`), hinter den Figuren und im Licht der Szene.
    pub(super) fn damage(&mut self, s: &Site, l: Look, (_, crack, h): (f64, f64, f64), stage: i64) {
        if !self.gilded() {
            return self.cracks(s.x, crack, h, stage);
        }
        let Some((crack, w)) = crack_of(&s.kind, self.skin(l).asset, l.anim, stage) else {
            return;
        };
        self.wall_mark(crack, s.x + w.x, w.y, w.k);
    }

    /// Ein gemaltes Stück auf der Wand; knapp über dem Boden, damit es keinen eigenen Schatten wirft.
    fn wall_mark(&mut self, look: Look, x: f64, y: f64, k: f64) {
        if self.size(look).is_some() {
            self.body.push(Item {
                shape: Shape::Sprite,
                look,
                x,
                y: y.max(0.01),
                w: k,
                ..Default::default()
            });
        }
    }

    /// `rubble`: Trümmer am Fuß einer Ruine (damageView.ts › drawRubble), gemalt als Schutthaufen.
    pub fn rubble(&mut self, x: f64, w: f64) {
        if self.gilded() {
            return self.wall_mark(Look::new("objekte/schutt", "idle"), x, 0.0, (w / 3.7).clamp(0.5, 1.3));
        }
        for s in RUBBLE_STONES {
            Planner::rect(&mut self.top, x + s[0] * w, 0.0, px(s[1]), px(s[2]), STONE_GRAY);
            self.top.push(Item {
                shape: Shape::Frame,
                x: x + s[0] * w,
                w: px(s[1]),
                h: px(s[2]),
                size: px(2.0),
                clr: DARK,
                ..Default::default()
            });
        }
    }
}

#[cfg(test)]
#[path = "plan_sites_marks_tests.rs"]
mod plan_sites_marks_tests;
