//! Gemalte Grafik (Entscheidung 015): Blätter aus `<grafik>/gemalt/<gruppe>/<id>/`, erzeugt von `task gen:gemalt`
//! (`tools/paint`). Je Bewegung ein Raster aus Bildern, dazu optional Normalen (Licht auf Figuren) und Glut (Augen, Fenster,
//! wird addiert). Dieses Modul zeigt, was gerade geladen ist; `packs.rs` lädt und gibt frei. Fehlt etwas, meldet es schon der
//! Start (`complete.rs`).

use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_data::painted::is_level;
use k3c_platform::{Canvas, Rect, TexId};

use super::Library;
use super::packs::Pack;

/// Bewegung der Stücke, die nur ein Bild haben (Landschaft, Bauten).
pub const STILL: &str = "ruhe";

/// Merkpunkte einer Bewegung: Name → Lage je Bild in Units ab Fußpunkt, y nach unten.
pub type Points = BTreeMap<String, Vec<[f64; 2]>>;

/// Eine Bewegung eines gemalten Stücks auf der Grafikkarte.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Clip {
    pub tex: TexId,
    pub glow: Option<TexId>,
    pub frames: i64,
    pub fps: f64,
    /// Größe eines Bildes in gemalten Punkten und Bilder je Zeile.
    pub w: f32,
    pub h: f32,
    pub columns: i64,
    /// Fußpunkt im Bild in Punkten.
    pub foot: (f32, f32),
    /// Gemalte Punkte je Unit.
    pub density: f32,
    /// Weg je Umlauf in Units: Gangarten laufen nach der Strecke statt nach der Zeit; 0 = nach der Zeit.
    pub stride: f64,
}

/// Für Tests: ein stehendes Bild aus einem Punkt, ein Punkt je Unit.
#[cfg(test)]
impl Default for Clip {
    fn default() -> Self {
        Self {
            tex: TexId(0),
            glow: None,
            frames: 1,
            fps: 1.0,
            w: 1.0,
            h: 1.0,
            columns: 1,
            foot: (0.0, 0.0),
            density: 1.0,
            stride: 0.0,
        }
    }
}

impl Clip {
    /// Ausschnitt des Bildes `i` (läuft um).
    #[allow(clippy::cast_precision_loss)]
    pub fn src(&self, i: i64) -> Rect {
        let i = i.rem_euclid(self.frames.max(1));
        let cols = self.columns.max(1);
        Rect::new((i % cols) as f32 * self.w, (i / cols) as f32 * self.h, self.w, self.h)
    }

    /// Bild einer Schleife zur Zeit `t` in Sekunden.
    #[allow(clippy::cast_possible_truncation)]
    pub fn at(&self, t: f64) -> i64 {
        (t * self.fps).floor() as i64
    }

    /// Bild eines einmaligen Ablaufs zur Zeit `t`; bleibt auf dem letzten stehen.
    pub fn once(&self, t: f64) -> i64 {
        self.at(t).clamp(0, self.frames.max(1) - 1)
    }

    /// Dauer eines Umlaufs in Sekunden.
    #[allow(clippy::cast_precision_loss)]
    pub fn seconds(&self) -> f64 {
        if self.fps > 0.0 {
            self.frames as f64 / self.fps
        } else {
            0.0
        }
    }
}

/// Normalen und Glut einer Bewegung auf der Grafikkarte.
#[derive(Debug, Default, Clone, Copy)]
pub(super) struct Light {
    pub normal: Option<TexId>,
    pub glow: Option<TexId>,
}

/// Ein geladenes Stück: Bewegungen und Merkpunkte nach Name.
#[derive(Debug, Default, Clone)]
pub struct Piece {
    pub(super) clips: BTreeMap<String, Clip>,
    pub(super) points: BTreeMap<String, Points>,
    /// Zeitpunkt des Treffers in Sekunden ab dem ersten Bild
    pub(super) hits: BTreeMap<String, f64>,
    /// Bilder mit Normalen und Glut je Bewegung; mehrere Spielerfarben teilen sie
    pub(super) lights: BTreeMap<String, Light>,
    /// Bilder, deren Normalen den Stoff in Spielerfarbe tragen
    pub(super) cloth: Vec<TexId>,
    /// Belegter Texturspeicher in Byte (samt Verkleinerungsstufen).
    pub(super) bytes: u64,
}

/// Alle gerade geladenen gemalten Stücke. Ein Stand ändert sich nie: Nach jedem Laden und Freigeben gibt es einen neuen.
#[derive(Debug, Default)]
pub struct Painted {
    pub(super) pieces: BTreeMap<String, Rc<Piece>>,
    /// Ebenen, deren Paket vollständig geladen ist, mit der Nummer ihres Ladens; `None` = jede (Tests).
    pub(super) levels: Option<BTreeMap<String, u64>>,
}

impl Painted {
    /// Ob das Paket der Ebene vollständig geladen ist.
    pub fn covers(&self, level: &str) -> bool {
        self.levels.as_ref().is_none_or(|l| l.contains_key(level))
    }

    /// Nummer des Ladens der Ebene: Eine andere heißt, dass sich gemerkte Texturen der Ebene geändert haben.
    pub fn epoch(&self, level: &str) -> u64 {
        self.levels.as_ref().and_then(|l| l.get(level)).copied().unwrap_or(0)
    }

    /// Belegter Texturspeicher in Byte.
    pub fn bytes(&self) -> u64 {
        self.pieces.values().map(|p| p.bytes).sum()
    }

    /// Alle Bewegungen des Stücks `gruppe/id`.
    pub fn clips(&self, id: &str) -> Option<&BTreeMap<String, Clip>> {
        self.pieces.get(id).map(|p| &p.clips)
    }

    /// Ob das Stück `id` geladen ist.
    pub fn has(&self, id: &str) -> bool {
        self.pieces.contains_key(id)
    }

    /// Ob das Bild `clip` des Stücks `id` Stoff in Spielerfarbe trägt; nur dann lässt es sich färben.
    pub fn has_cloth(&self, id: &str, clip: &Clip) -> bool {
        self.pieces.get(id).is_some_and(|p| p.cloth.contains(&clip.tex))
    }

    /// Bewegung `anim` des Stücks `gruppe/id`.
    pub fn clip(&self, id: &str, anim: &str) -> Option<&Clip> {
        self.pieces.get(id)?.clips.get(anim)
    }

    /// Merkpunkt `name` im Bild `i` der Bewegung, in Units ab Fußpunkt (y nach unten).
    pub fn point(&self, id: &str, anim: &str, name: &str, i: i64) -> Option<[f64; 2]> {
        let row = self.pieces.get(id)?.points.get(anim)?.get(name)?;
        let n = i64::try_from(row.len()).ok()?.max(1);
        row.get(usize::try_from(i.rem_euclid(n)).ok()?).copied()
    }

    /// Wann die Bewegung trifft, in Sekunden ab ihrem ersten Bild; `None`, wenn das Blatt keinen Treffer nennt.
    pub fn hit(&self, id: &str, anim: &str) -> Option<f64> {
        self.pieces.get(id)?.hits.get(anim).copied()
    }

    /// Das ruhende Bild eines Stücks.
    pub fn still(&self, id: &str) -> Option<Clip> {
        self.clip(id, STILL).copied()
    }

    /// Alle ruhenden Stücke, deren Kennung mit `prefix` beginnt (Spielarten `krone-1` …), nach Kennung sortiert.
    pub fn stills(&self, prefix: &str) -> Vec<Clip> {
        self.pieces
            .range(prefix.to_string()..)
            .take_while(|(id, _)| id.starts_with(prefix))
            .filter_map(|(_, p)| p.clips.get(STILL).copied())
            .collect()
    }

    /// Aus fertigen Bewegungen (Tests).
    #[cfg(test)]
    pub fn of<const N: usize>(clips: [(&str, &str, Clip); N]) -> Painted {
        let mut out = Painted::default();
        for (id, anim, c) in clips {
            out.add(id, anim, c);
        }
        out
    }

    /// Ergänzt ein ruhendes Stück (Tests).
    #[cfg(test)]
    pub fn add_still(&mut self, id: &str, c: Clip) {
        self.add(id, STILL, c);
    }

    /// Ergänzt den Treffer einer Bewegung (Tests).
    #[cfg(test)]
    pub fn add_hit(&mut self, id: &str, anim: &str, at: f64) {
        let piece = Rc::make_mut(self.pieces.entry(id.to_string()).or_default());
        piece.hits.insert(anim.to_string(), at);
    }

    /// Ergänzt die Merkpunkte einer Bewegung (Tests).
    #[cfg(test)]
    pub fn add_points(&mut self, id: &str, anim: &str, points: Points) {
        let piece = Rc::make_mut(self.pieces.entry(id.to_string()).or_default());
        piece.points.insert(anim.to_string(), points);
    }

    #[cfg(test)]
    pub(crate) fn add(&mut self, id: &str, anim: &str, c: Clip) {
        let piece = Rc::make_mut(self.pieces.entry(id.to_string()).or_default());
        piece.clips.insert(anim.to_string(), c);
    }

    /// Zahl der geladenen Bewegungen.
    pub fn len(&self) -> usize {
        self.pieces.values().map(|p| p.clips.len()).sum()
    }

    pub fn is_empty(&self) -> bool {
        self.pieces.is_empty()
    }
}

/// Der jüngste Stand für Bibliotheken, die nur lesen (Welt).
pub type Shelf = Rc<RefCell<Rc<Painted>>>;

impl Library {
    /// Die gemalte Grafik, wenn das Level eine gemalte Ebene ist, sein Paket geladen ist und die Zeichenfläche sie kann.
    pub fn painted_for(&self, level: &str, dst: &dyn Canvas) -> Option<Rc<Painted>> {
        if !dst.can_paint() {
            return None;
        }
        self.painted_level(level)
    }

    /// Wie [`Library::painted_for`] ohne Zeichenfläche (Takt).
    pub fn painted_level(&self, level: &str) -> Option<Rc<Painted>> {
        if !is_level(level) {
            return None;
        }
        let art = match &self.shelf {
            Some(s) => Rc::clone(&s.borrow()),
            None => Rc::clone(self.painted.as_ref()?),
        };
        art.covers(level).then_some(art)
    }

    /// Stand des gemalten Pakets; `None`, wenn das Level keine gemalte Ebene ist.
    pub fn pack_of(&self, level: &str) -> Option<Pack> {
        if !is_level(level) {
            return None;
        }
        Some(self.packs.as_ref()?.state(level))
    }

    /// Ob das gemalte Paket der Ebene lädt oder kaputt ist: Ihre Hälfte ist dunkel, dort zeichnet niemand.
    pub fn loads(&self, level: &str) -> bool {
        matches!(self.pack_of(level), Some(Pack::Loading | Pack::Broken))
    }
}
