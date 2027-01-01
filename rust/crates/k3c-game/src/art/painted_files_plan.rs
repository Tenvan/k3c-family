//! Was ein Blatt laut Manifest hat und braucht, ohne es zu lesen (nur Tests).

use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};

use super::Job;

impl Job {
    /// Texturspeicher der Bewegung in Byte laut Manifest, mit zwei Verkleinerungsstufen.
    pub fn planned_bytes(&self) -> u64 {
        let r = &self.row;
        let rows = (r.frames.max(1) + self.columns() - 1) / self.columns();
        let (w, h) = (r.frame_w * self.columns(), r.frame_h * rows);
        let (half_normal, half_glow) = self.halves();
        // je Bild Sechzehntel seiner Punkte: 16 + 4 + 1, in halber Auflösung 4 + 1
        let share = |there: bool, half: bool| i64::from(there) * if half { 5 } else { 21 };
        let own = |name: &Option<String>| name.is_some() && self.lit();
        let points = |name: &str| if self.tight { self.packed(name) } else { w * h };
        let sheet = |points: i64, sum: i64| points * 4 * sum / 16;
        let body = share(true, false) + share(own(&self.row.normalen), half_normal);
        let glow = self.row.glut.as_ref().filter(|_| self.lit());
        let glow = glow.map_or(0, |g| sheet(points(g), share(true, half_glow)));
        u64::try_from(sheet(points(&self.row.datei), body) + glow).unwrap_or(0)
    }

    /// Dieselbe Bewegung mit den leeren Rändern ihrer Bilder; `None`, wenn sie ohnehin so lädt.
    pub fn loose(&self) -> Option<Job> {
        let whole = Job {
            tight: false,
            ..self.clone()
        };
        self.tight.then_some(whole)
    }

    /// Punkte des dicht gepackten Blatts `name`; das Manifest kennt sie nicht, darum zählt sie das Blatt selbst, je Lauf einmal.
    fn packed(&self, name: &str) -> i64 {
        static KNOWN: OnceLock<Mutex<BTreeMap<PathBuf, i64>>> = OnceLock::new();
        let path = self.dir.join(name);
        let known = KNOWN.get_or_init(Mutex::default);
        if let Some(n) = known.lock().unwrap().get(&path) {
            return *n;
        }
        let r = &self.row;
        let img = super::read_png(&path).unwrap();
        let img = super::regrid(img, r.frames, (r.frame_w, r.frame_h), r.spalten, self.columns());
        let (w, h) = self.cut(&img).unwrap().size();
        let n = i64::try_from(w * h).unwrap();
        known.lock().unwrap().insert(path, n);
        n
    }

    /// Ob die Bewegung Glut hat, eigene oder geliehene.
    pub fn glows(&self) -> bool {
        self.row.glut.is_some()
    }
}
