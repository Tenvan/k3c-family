//! Blätter der Wesen ohne die leeren Ränder ihrer Bilder (`k3c_platform::Cut`): Wer weit ausholt oder springt, braucht einen
//! großen Rahmen und füllt ihn selten. Gezeichnet wird unverändert, ein Viertel bis zwei Fünftel des Speichers fallen weg.

use std::sync::Arc;

use k3c_platform::{Cut, Grid, Pixels};

use super::super::regrid::columns;
use super::{Job, Rgba};

/// Gruppen mit so viel leerem Rand, dass sich das Packen lohnt.
const LOOSE: [&str; 3] = ["bosse/", "gegner/", "truppen/"];

/// Ob die Bewegungen von `id` dicht gepackt laden. Teilen sich zwei ihre Normalen, müssen beide gleich liegen: dann nicht.
pub(super) fn tight(id: &str, raw: bool, shares: &[Option<String>]) -> bool {
    !raw && LOOSE.iter().any(|g| id.starts_with(g)) && shares.iter().all(Option::is_none)
}

impl Job {
    /// Bilder je Zeile, so wie das Blatt geladen liegt.
    pub(super) fn columns(&self) -> i64 {
        columns(self.row.frames, self.row.spalten, self.row.frame_h)
    }

    /// Maße des gemalten Rasters in Punkten.
    pub(super) fn grid(&self) -> (i64, i64) {
        let r = &self.row;
        let (frames, columns) = (r.frames.max(1), r.spalten.max(1));
        let rows = (frames + columns - 1) / columns;
        (r.frame_w * columns.min(frames), r.frame_h * rows)
    }

    /// Plätze der Bilder im dichten Blatt zu `img`, das schon im geladenen Raster liegt.
    pub(super) fn cut(&self, img: &Rgba) -> Option<Arc<Cut>> {
        let size = |v: i64| usize::try_from(v.max(1)).unwrap_or(1);
        let grid = Grid {
            frames: size(self.row.frames),
            frame: (size(self.row.frame_w), size(self.row.frame_h)),
            columns: size(self.columns()),
        };
        let sheet = (img.width as usize, img.height as usize);
        self.tight.then(|| Arc::new(Cut::new(&img.pix, sheet, grid)))
    }
}

/// Verkleinerungsstufen eines Bilds, mit `cut` dicht gepackt.
pub(super) fn shrink(i: Rgba, half: bool, cut: Option<&Arc<Cut>>) -> Arc<Pixels> {
    let make = if half { Pixels::halved } else { Pixels::shrunk };
    Arc::new(match cut {
        Some(c) => {
            let edge = |v: usize| u32::try_from(v).unwrap_or(u32::MAX);
            let (w, h) = c.size();
            make(c.apply(&i.pix, i.width as usize), edge(w), edge(h)).with_cut(Arc::clone(c))
        }
        None => make(i.pix, i.width, i.height),
    })
}

#[cfg(test)]
#[path = "painted_files_cut_tests.rs"]
mod tests;
