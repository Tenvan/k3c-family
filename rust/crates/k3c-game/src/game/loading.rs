//! Der Ladebildschirm: Beginnt ein Spiel oder eine Insel, wartet die Schleife hinter ihm, bis die erste Hälfte etwas zeigen
//! kann; alles andere lädt neben dem Spiel (`loading_beside.rs`). Messungen zeigen ihn nie, Aufnahmen nur mit `--stall`.
//!
//! Aufteilung (Canvas nur im Zeichen-Takt): `sync_levels` (im Takt) entscheidet, `run_pending_load` (Anfang von `draw`)
//! lädt hoch. Eine Aufnahme lädt schon im Takt (`Game::advance_on`).

#[path = "loading_beside.rs"]
pub mod beside;
#[path = "loading_exits.rs"]
mod exits;
#[path = "loading_riders.rs"]
pub(crate) mod riders;
#[path = "loading_view.rs"]
mod view;

use k3c_platform::{Canvas, log};

use super::Game;
use super::loadscreen::LoadScreen;
use super::notice::Notice;

/// Was die Schleife über das Laden der Grafik merkt.
#[derive(Default)]
pub struct LoadState {
    /// Anteil auf dem Ladebalken; er läuft nie zurück
    pub progress: f64,
    pub screen: LoadScreen,
    pub msg: Option<Notice>,
    /// Laden neben dem laufenden Spiel und die Blende je Hälfte
    pub beside: beside::Beside,
}

impl Game {
    /// Ob ein Ladebildschirm erscheinen darf (nur im Fenster).
    pub(super) fn defer_load(&self) -> bool {
        self.args.shots.is_empty() && self.args.measure.seconds == 0.0
    }

    /// Go: `Loading`: die Schleife wartet auf das Laden der Grafik und zeigt die Ladeanzeige.
    pub fn loading(&self) -> bool {
        self.loading
    }

    /// Bringt die Pakete auf den Stand der Stufen im Frame. Ein frisches Spiel und eine neue Insel warten hinter dem
    /// Ladebildschirm, bis eine Hälfte etwas zeigen kann; `--stall` hält ihn dauerhaft.
    pub(super) fn sync_levels(&mut self) {
        self.sync_packs();
        self.sync_veils();
        let (stages, seats) = (!self.frame.stages.is_empty(), !self.frame.seats.is_empty());
        let b = &mut self.load.beside;
        let begun = stages && (b.fresh || self.loading);
        b.fresh &= !(stages && seats); // gilt, bis Stufen und Plätze da sind
        let waits = begun && self.defer_load() && (!seats || self.all_dark());
        if waits || (self.args.stall && self.parts.art.is_some()) {
            self.start_loading();
        } else {
            self.loading = false;
        }
    }

    /// Go: `startLoading`: setzt „lädt“ und baut den Text der Anzeige (einmal je Wechsel).
    fn start_loading(&mut self) {
        if self.loading {
            return;
        }
        self.loading = true;
        self.load.progress = 0.0;
        let names: Vec<String> = self.frame.stages.iter().map(|s| s.level.clone()).collect();
        let text = format!("Stufe: {}", names.join(", "));
        self.load.screen.label.clear();
        self.load.msg = Some(Notice::new(&["Lädt …", "", &text]));
        log::info("⏳ Grafik wird geladen", &[("level", &names.join(","))]);
    }

    /// Go: `drawLoading`: zeichnet die Ladeanzeige.
    pub(super) fn draw_loading(&mut self, c: &mut dyn Canvas) {
        self.load.progress = self.load_share().max(self.load.progress);
        let p = self.load.progress;
        let level = self.frame.stages.first().map_or("", |s| s.level.as_str());
        self.load.screen.view = self.loading_view(level);
        let drawn = match &self.parts.art {
            Some(l) => self.load.screen.draw(c, &mut l.borrow_mut(), p),
            None => false,
        };
        if !drawn && let Some(m) = &self.load.msg {
            m.draw(c);
        }
    }

    /// Wie weit das Paket ist, das als nächstes fehlt.
    fn load_share(&self) -> f64 {
        let lib = self.parts.art.as_ref().map(|l| l.borrow());
        lib.and_then(|l| Some(l.packs.as_ref()?.share())).unwrap_or(1.0)
    }

    /// Anfang von `draw`: gibt frei und lädt hoch, was der Takt verlangt hat.
    pub(super) fn run_pending_load(&mut self, c: &mut dyn Canvas) {
        self.turn_stills(c);
        self.run_beside(c);
    }
}

#[cfg(test)]
#[path = "loading_tests.rs"]
mod loading_tests;
