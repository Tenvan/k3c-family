//! Papier-Sheets neben dem laufenden Spiel laden: Lesen in Fäden, Hochladen im Byte-Budget des Bilds.

use std::collections::BTreeMap;
use std::path::PathBuf;

use k3c_platform::Canvas;

use super::{LevelLoad, diff_sheets, plan_levels, read_sheet};
use crate::art::background::{Background, Next};
use crate::art::packs::ROOM;
use crate::art::{ArtError, Levels, Library, upload};

/// Fäden, die Sheets lesen.
const READERS: usize = 2;

impl Library {
    /// Wie [`Library::begin_levels`], aber neben dem laufenden Spiel: Auch das Planen (viele kleine Dateien) läuft in einem
    /// Faden. Fehler meldet [`LevelLoad::step_ahead`].
    pub fn begin_ahead(&self, want: &Levels) -> LevelLoad {
        let (dir, list) = (self.cfg.grafik_dir.clone(), want.clone());
        LevelLoad {
            want: want.clone(),
            plans: Vec::new(),
            todo: Vec::new(),
            free: Vec::new(),
            got: BTreeMap::new(),
            done: false,
            planning: Some(Background::start(1, 1, move |_| plan_levels(&dir, &list))),
            ahead: None,
            waits: None,
        }
    }
}

impl LevelLoad {
    /// Holt den Plan ab; `false`, solange er fehlt.
    fn planned(&mut self, l: &Library) -> Result<bool, ArtError> {
        let Some(p) = self.planning.as_mut() else {
            return Ok(true);
        };
        match p.next(false) {
            Next::Got(_, plans) => self.plans = plans?,
            Next::Later => return Ok(false),
            Next::Lost | Next::End => return Err(ArtError::Broken("Lesefaden abgebrochen".into())),
        }
        (self.todo, self.free) = diff_sheets(&l.sheet_keys(), &self.plans);
        self.planning = None;
        Ok(true)
    }

    /// Ob ein gelesenes Blatt auf Platz im Bild wartet.
    #[cfg(test)]
    pub fn waiting(&self) -> bool {
        self.waits.is_some()
    }

    /// Lädt neben dem laufenden Spiel: Lesen in Fäden, hochgeladen werden höchstens `room` Byte. Ergebnis wie [`LevelLoad::step`].
    pub fn step_ahead(&mut self, l: &mut Library, room: &mut u64, canvas: &mut dyn Canvas) -> Result<bool, ArtError> {
        if self.done {
            return Ok(true);
        }
        if !self.planned(l)? {
            return Ok(false);
        }
        let paths: Vec<PathBuf> = match self.ahead {
            None => self.todo.iter().map(|s| s.path.clone()).collect(),
            Some(_) => Vec::new(),
        };
        let ahead = self
            .ahead
            .get_or_insert_with(|| Background::start(paths.len(), READERS, move |i| read_sheet(&paths[i])));
        loop {
            let (i, rgba) = match self
                .waits
                .take()
                .map_or_else(|| ahead.next(false), |(i, r)| Next::Got(i, Ok(r)))
            {
                Next::Got(i, Ok(rgba)) => (i, rgba),
                Next::Got(_, Err(e)) => return Err(self.failed(e, canvas)),
                Next::Lost => return Err(self.failed(ArtError::Broken("Lesefaden abgebrochen".into()), canvas)),
                Next::Later => return Ok(false),
                Next::End => return self.step(l, 0, canvas),
            };
            let bytes = rgba.pix.len() as u64;
            if bytes > *room && *room < ROOM {
                self.waits = Some((i, rgba));
                return Ok(false);
            }
            *room = room.saturating_sub(bytes);
            let spec = &self.todo[i];
            let sheet = upload(spec, &rgba.pix, canvas);
            self.got.insert((spec.asset.clone(), spec.anim.clone()), sheet);
        }
    }
}
