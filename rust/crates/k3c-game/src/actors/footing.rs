//! Fußpunkte einer gemalten Gangart: Die Blätter nennen je Bild die Sohlen `nah` und `fern` (`tools/paint/assets/folk/figure.ts`);
//! wer auf y = 0 liegt, steht. Daraus rechnet `walk.rs` den Umlauf beim Losgehen, Wechseln, Umdrehen und Anhalten.

use crate::art::{Clip, Painted};

/// Bild zur Lage `phase` im Umlauf.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub(super) fn nearest(c: &Clip, phase: f64) -> i64 {
    (phase * c.frames as f64).round() as i64
}

/// Stehender Fuß: welcher, und sein x vor der Figur in Units.
pub(super) type Foot = (&'static str, Option<f64>);
pub(super) const FEET: [&str; 2] = ["nah", "fern"];
/// So hoch darf die Sohle im Blatt liegen, um zu stehen (Units).
const GROUND: f64 = 0.01;

/// Eine Gangart samt ihren Fußpunkten.
pub(super) struct Gait<'a> {
    pub art: &'a Painted,
    pub id: &'a str,
    pub anim: &'a str,
    pub clip: Clip,
}

#[allow(clippy::cast_precision_loss)]
impl Gait<'_> {
    /// x der Sohle im Bild `i` und ob sie steht.
    pub fn sole(&self, foot: &str, i: i64) -> Option<(f64, bool)> {
        let [x, y] = self.art.point(self.id, self.anim, foot, i)?;
        Some((x, y > -GROUND))
    }

    /// Der Fuß, der bei `phase` am längsten stehen bleibt; `turned`: Die Figur dreht sich gerade um. In der Luft ist es der
    /// vordere, sein Platz ist dann noch offen.
    pub fn planted(&self, phase: f64, turned: bool) -> Option<Foot> {
        let i = nearest(&self.clip, phase);
        let off = (phase - i as f64 / self.clip.frames as f64) * self.clip.stride;
        let side = if turned { -1.0 } else { 1.0 };
        let mut best: Option<(&'static str, f64, bool)> = None;
        for foot in FEET {
            let (x, down) = self.sole(foot, i)?;
            let x = side * (x - off);
            if best.is_none_or(|(_, bx, bd)| (down, x) > (bd, bx)) {
                best = Some((foot, x, down));
            }
        }
        best.map(|(foot, x, down)| (foot, down.then_some(x)))
    }

    /// Lage im Umlauf, in der `foot` steht, möglichst bei seinem x, und das x, das er dort hat.
    pub fn landing(&self, (foot, x): Foot) -> Option<(f64, f64)> {
        let n = self.clip.frames;
        let want = x.unwrap_or(f64::INFINITY).min(9.0);
        let stands = (0..n).filter_map(|i| self.sole(foot, i).filter(|s| s.1).map(|s| (i, s.0)));
        let (i, at) = stands.min_by(|a, b| (a.1 - want).abs().total_cmp(&(b.1 - want).abs()))?;
        let half = 0.5 / n as f64;
        let fine = x.map_or(0.0, |x| ((at - x) / self.clip.stride).clamp(-half, half));
        Some((
            (i as f64 / n as f64 + fine).rem_euclid(1.0),
            at - fine * self.clip.stride,
        ))
    }

    /// Lage im Umlauf (0 … 0,5), ab der beide Füße am Boden stehen; beim Laufen gibt es sie nicht.
    pub fn contact(&self) -> Option<f64> {
        let n = self.clip.frames;
        let both = |i: i64| FEET.iter().all(|f| self.sole(f, i.rem_euclid(n)).is_some_and(|s| s.1));
        let i = (0..n).find(|i| both(*i) && !both(i - 1))?;
        Some((i as f64 / n as f64).rem_euclid(0.5))
    }

    /// Lage im Umlauf (0 … 0,5), in der die Füße beieinander sind.
    pub fn passing(&self) -> Option<f64> {
        let n = self.clip.frames;
        let gap = |i: i64| Some((self.sole(FEET[0], i)?.0 - self.sole(FEET[1], i)?.0).abs());
        let i = (0..n).min_by(|a, b| gap(*a).unwrap_or(f64::MAX).total_cmp(&gap(*b).unwrap_or(f64::MAX)))?;
        gap(i)?;
        Some((i as f64 / n as f64).rem_euclid(0.5))
    }
}
