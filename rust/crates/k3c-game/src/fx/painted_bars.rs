//! Balken für Schild und Ausdauer am König: gemalter Goldrahmen mit weichem Verlauf (`tools/paint/assets/effects/bars.ts`),
//! auf der Ebene der Zeichen über der fertigen Szene.

use k3c_platform::Rect;

use super::painted::Show;
use super::status::{Mark, STAMINA_EMPTY_COLOR, StatusKind};
use crate::art::brush::{Place, SIGNS, UNIT, WALK};

pub const BAR: &str = "effekte/balken";
/// Die Krone des Reiters endet knapp unter 3,9 Units; darüber schwebt der Schild, unter den Hufen liegt die Ausdauer.
const SHIELD_UP: f32 = 4.2;
const STAMINA_UP: f32 = -0.3;
/// Größe gegenüber dem Blatt: im geteilten Bild noch auf einen Blick zu lesen.
const SIZE: f32 = 1.5;

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
impl Show<'_> {
    /// Balken des Königs, gefüllt bis zum Anteil der Marke.
    pub fn bar(&mut self, m: &Mark) {
        let (up, fill) = match m.kind {
            StatusKind::Shield => (SHIELD_UP, "schild"),
            _ if m.color == STAMINA_EMPTY_COLOR => (STAMINA_UP, "erschoepft"),
            _ => (STAMINA_UP, "ausdauer"),
        };
        let at = Place::new(self.b.v.x(m.x), WALK - up * UNIT).sized(SIZE);
        let art = self.art;
        self.b.dst.layer(SIGNS);
        if let Some(c) = art.clip(BAR, "rahmen") {
            self.b.sign(c, 0, at, 0.95);
        }
        if let Some(c) = art.clip(BAR, fill) {
            let (k, s) = (SIZE * UNIT / c.density, self.b.v.s);
            let share = m.share.clamp(0.0, 1.0) as f32;
            let (x, y) = self.b.v.at(at.x - c.foot.0 * k, at.y - c.foot.1 * k);
            let (src, scale) = (c.src(0), k * s);
            let dst = Rect::new(x, y, src.w * share * scale, src.h * scale);
            if share > 0.0 {
                let part = Rect::new(src.x, src.y, src.w * share, src.h);
                self.b.dst.sprite(c.tex, part, dst, [1.0; 4]);
            }
        }
        self.b.dst.layer(0);
    }
}
