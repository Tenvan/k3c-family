//! Mindestabstand zwischen dem Bau des Endbosses und den Portalen (B-1428, docs/rules/bosse.md § 1; nur mit
//! `Options::lair_gap`, Go kennt ihn nicht): Fällt am Bau eine Krone, bleibt Zeit, den Dieb vor dem Portal zu stoppen.
//! Ohne Zufall: Ein Level, dessen Portale weit genug stehen, bleibt gleich.

use crate::level::Gen;

/// So nah am Bau steht auf dessen Seite kein Portal, solange die Insel Platz hat.
pub const LAIR_PORTAL_GAP_UNITS: f64 = 60.0;

impl Gen {
    /// Rückt jedes gewürfelte Portal, das zu nah am Bau steht: zuerst zum nächsten freien Platz derselben Seite mit
    /// genug Abstand, sonst auf die andere Seite der Burg, sonst so weit weg vom Bau wie möglich. Geplante bleiben.
    pub(crate) fn clear_lair(&mut self) {
        if !self.b.lair {
            return;
        }
        for i in 0..self.kinds.len() as i64 {
            if self.kinds[i as usize] != "portal" || self.planned.contains_key(&i) || self.far_enough(i) {
                continue;
            }
            if let Some(to) = self.better_place(i) {
                self.kinds[i as usize].clear();
                self.kinds[to as usize] = "portal".into();
            }
        }
    }

    fn lair_distance(&self, chunk: i64) -> f64 {
        (self.center(chunk) - self.lair_x()).abs()
    }

    fn far_enough(&self, chunk: i64) -> bool {
        self.lair_distance(chunk) >= LAIR_PORTAL_GAP_UNITS
    }

    /// Der neue Chunk des Portals `i`; `None`, wenn es schon am besten Platz steht.
    fn better_place(&self, i: i64) -> Option<i64> {
        let left = self.lair_x() < self.hub;
        let (mut own, mut other) = (Vec::new(), Vec::new());
        self.eligible(left, &mut own);
        self.eligible(!left, &mut other);
        let steps = |c: &i64| (c - i).abs();
        let shift = |c: &i64| ((self.center(*c) - self.hub).abs() - (self.center(i) - self.hub).abs()).abs();
        own.iter()
            .copied()
            .filter(|c| self.far_enough(*c))
            .min_by_key(steps)
            .or_else(|| other.iter().copied().min_by(|a, b| shift(a).total_cmp(&shift(b))))
            .or_else(|| {
                let farther = own
                    .iter()
                    .copied()
                    .filter(|c| self.lair_distance(*c) > self.lair_distance(i));
                farther.max_by(|a, b| self.lair_distance(*a).total_cmp(&self.lair_distance(*b)))
            })
    }
}
