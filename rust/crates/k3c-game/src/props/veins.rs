//! Adern als Blickfang (B-1395): Jede steht als eigenes gemaltes Blatt da. Ein Auftrag stellt Pflock und Laterne dazu, die
//! Kristall-Ader leuchtet in der Farbe ihrer Variante. Ohne gemaltes Blatt bleibt es bei Papierbild und Abbau-Schild.

use k3c_platform::Rgb;
use k3c_sim::state::ResourceNode;

use super::buildings::Look;
use super::decor_glow::{SHINES, Shine};
use super::nature::crystal_tone;
use super::plan::{Item, Planner, Shape};
use crate::view::cell::Camera;

/// Bewegung mit dem Zeichen des Auftrags; sie liegt über dem unmarkierten Blatt.
pub const MARKED: &str = "idle+markiert";
/// Licht in den Kristallen und Schein darum, je Farbe eine Bewegung.
const LIGHTS: [&str; 2] = ["objekte/ader-kristall-licht", "objekte/ader-kristall-schein"];
/// So weit ragt eine Ader samt Schein zu beiden Seiten (Units).
pub const REACH: f64 = 6.6;
/// Laterne am Pflock: Farbe, Reichweite in Units, Stärke.
const LANTERN: (Rgb, f32, f32) = ([1.0, 0.62, 0.28], 5.0, 0.5);

/// `is_vein`: Aderart der Tiefen (Stein, Kupfer, Eisen, Kristall).
pub fn is_vein(kind: &str) -> bool {
    matches!(kind, "stoneVein" | "copperVein" | "ironVein" | "crystalVein")
}

impl Planner {
    /// Licht und Schein über der Kristall-Ader `n`.
    pub(super) fn vein_lights(&mut self, n: &ResourceNode) {
        if n.kind != "crystalVein" {
            return;
        }
        for asset in LIGHTS {
            let look = Look::new(asset, crystal_tone(&n.variant));
            if self.size(look).is_some() {
                self.body.push(Item {
                    shape: Shape::Glow,
                    look,
                    x: n.x,
                    ..Default::default()
                });
            }
        }
    }

    /// Zeichen des Auftrags am Blatt `l` der Ader `n` samt brennender Laterne; `false` ohne gemaltes Zeichen.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn vein_mark(&mut self, n: &ResourceNode, l: Look) -> bool {
        let sign = Look::new(l.asset, MARKED);
        if !is_vein(&n.kind) || !self.sprite(sign, n.x, 0.0, 0) {
            return false;
        }
        let at = self.art.as_ref().and_then(|a| a.point(l.asset, MARKED, "laterne", 0));
        if let Some([x, y]) = at {
            let (color, r, k) = LANTERN;
            self.shine.push(Shine {
                x: n.x + x,
                y: -y as f32,
                r,
                color,
                k,
            });
        }
        true
    }

    /// Von den Lichtern bleiben die nächsten zur Bildmitte: Am Rand fällt ein Licht mehr nicht auf.
    pub(super) fn dim(&mut self, k: &Camera) {
        self.shine
            .sort_unstable_by(|a, b| (a.x - k.x).abs().total_cmp(&(b.x - k.x).abs()));
        self.shine.truncate(SHINES);
    }
}
