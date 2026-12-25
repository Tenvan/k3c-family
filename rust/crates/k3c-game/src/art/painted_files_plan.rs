//! Was ein Blatt laut Manifest hat und braucht, ohne es zu lesen (nur Tests).

use super::{Job, Part};

impl Job {
    /// Texturspeicher der Bewegung in Byte laut Manifest, mit zwei Verkleinerungsstufen.
    pub fn planned_bytes(&self) -> u64 {
        let (w, h) = self.grid();
        let (half_normal, half_glow) = self.halves();
        // je Bild Sechzehntel seiner Punkte: 16 + 4 + 1, in halber Auflösung 4 + 1
        let share = |there: bool, half: bool| i64::from(there) * if half { 5 } else { 21 };
        let own = |name: &Option<String>| name.is_some() && self.lit();
        let sum = share(self.part != Part::Light, false)
            + share(own(&self.row.normalen), half_normal)
            + share(own(&self.row.glut), half_glow);
        u64::try_from(w * h * 4 * sum / 16).unwrap_or(0)
    }

    /// Ob die Bewegung Glut hat, eigene oder geliehene.
    pub fn glows(&self) -> bool {
        self.row.glut.is_some()
    }
}
