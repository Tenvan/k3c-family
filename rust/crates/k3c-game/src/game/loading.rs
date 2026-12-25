//! Port von `native/k3c-game/game/loading.go`: die Ladeanzeige beim Stufenwechsel (B-810). Ändern sich die Level der
//! Frames, lädt die Schleife die Grafik. Damit das Fenster nicht ohne Anzeige einfriert, setzt ein Takt zuerst „lädt“,
//! `draw` zeigt dann die Anzeige, und erst danach beginnt das Laden. Im Aufnahme- und Messmodus lädt die Schleife in
//! einem Zug (das Bild hängt nur vom Takt ab); `--stall` hält dort die Anzeige dauerhaft, um sie aufzunehmen.
//!
//! Aufteilung (Canvas nur im Zeichen-Takt): `sync_levels` (im Takt) entscheidet und plant, `run_pending_load` (Anfang
//! von `draw`) lädt hoch: im Fenster `LOAD_BATCH` Sheets je Bild, sonst alles vor dem ersten Bild.

#[path = "loading_beside.rs"]
pub mod beside;
#[path = "loading_exits.rs"]
mod exits;
#[path = "loading_riders.rs"]
mod riders;
#[path = "loading_view.rs"]
mod view;

use std::mem::take;

use k3c_platform::{Canvas, log};

use super::Game;
use super::levels::{MENU_LEVEL, stage_skins, wanted_assets};
use super::loadscreen::LoadScreen;
use super::notice::Notice;
use crate::art::{LevelLoad, Levels};
use crate::view::frame::Stage;

/// Zahl der Sheets, die ein Bild beim schrittweisen Laden hochlädt (B-949): dazwischen zeichnet `draw` den Fortschritt.
pub const LOAD_BATCH: usize = 4;
/// Anteil des Papiers am Ladebalken, wenn danach noch gemalte Blätter laden; sie sind der größere Teil.
const PAPER_PART: f64 = 0.3;

/// Was die Schleife über das Laden der Grafik merkt (Go: `levels`, `menuArt`, `lload`, `stepWant`, `shown`, `loadScr`,
/// `loadMsg`) und was der nächste `draw` noch hochladen soll.
#[derive(Default)]
pub struct LoadState {
    /// geladene Level (sortiert)
    pub levels: Vec<String>,
    /// die Grafik steht auf den Menü-Illustrationen
    pub menu_art: bool,
    /// laufendes schrittweises Laden
    pub lload: Option<LevelLoad>,
    /// Level des laufenden Ladens
    pub step_want: Levels,
    /// `draw` hat die Ladeanzeige gezeichnet
    pub shown: bool,
    /// Anteil auf dem Ladebalken; er läuft über Papier und gemaltes Paket zusammen und nie zurück
    pub progress: f64,
    pub screen: LoadScreen,
    pub msg: Option<Notice>,
    /// `draw` stellt die Menü-Illustrationen ein
    pub menu: bool,
    /// `draw` lädt diese Level in einem Zug
    pub set: Option<Levels>,
    /// abgebrochene Ladevorgänge: `draw` gibt ihre Sheets frei
    pub dropped: Vec<LevelLoad>,
    /// Welt-Skins, für die die Level zuletzt geplant wurden (Weltwechsel bei gleichen Leveln, B-994)
    pub skins: std::collections::BTreeMap<String, String>,
    /// Laden neben dem laufenden Spiel und die Blende je Hälfte
    pub beside: beside::Beside,
}

/// Go: `staleLoad`: meldet, ob die Level der Stufen nicht mehr die Level des laufenden Ladens `want` sind.
pub fn stale_load(want: &Levels, stages: &[Stage]) -> bool {
    let mut n = 0;
    for (i, st) in stages.iter().enumerate() {
        if !want.contains_key(&st.level) {
            return true;
        }
        if !stages[..i].iter().any(|o| o.level == st.level) {
            n += 1;
        }
    }
    n != want.len()
}

impl Game {
    /// Go: `deferLoad`: ob die Anzeige dem Laden vorangeht (nur im Fenster).
    pub(super) fn defer_load(&self) -> bool {
        self.args.shots.is_empty() && self.args.measure.seconds == 0.0
    }

    /// Go: `Loading`: die Schleife wartet auf das Laden der Grafik und zeigt die Ladeanzeige.
    pub fn loading(&self) -> bool {
        self.loading
    }

    /// Go: `syncLevels`: bringt die geladene Grafik auf den Stand der Stufen im Frame. Wechsel zwischen gemalten Ebenen laden
    /// neben dem Spiel, alles andere hinter der Ladeanzeige; ein frisches Spiel wartet dort, bis eine Hälfte etwas zeigen kann.
    pub(super) fn sync_levels(&mut self) {
        self.load.beside.waits |= self.loading;
        self.note_skins();
        self.sync_packs();
        if !self.sync_beside() {
            self.drop_paper(); // sonst gälte es nach dem Umstellen als geladen
            self.sync_screen();
        }
        self.sync_veils();
        self.load.beside.waits = (self.load.beside.waits || self.loading) && self.all_dark();
        self.loading |= self.load.beside.waits;
    }

    /// Im Fenster: erster Takt setzt „lädt“, weiter warten, bis `draw` die Anzeige gezeichnet hat, dann planen (das Hochladen
    /// macht `draw`).
    fn sync_screen(&mut self) {
        let has_art = self.parts.art.is_some();
        let stall = self.args.stall;
        if has_art && self.frame.stages.is_empty() && !stall {
            self.loading = false;
            self.abort_load();
            self.load_levels(); // nur die Menü-Illustrationen, klein und einmal (B-818): ohne Ladeanzeige
            return;
        }
        if !has_art || (!stall && super::levels::same_levels(&self.load.levels, &self.frame.stages)) {
            self.loading = false;
            self.abort_load();
            return;
        }
        let running = self.load.lload.is_some();
        if stall {
            self.start_loading();
        } else if !self.defer_load() {
            self.load_levels();
        } else if !self.loading {
            self.start_loading();
        } else if running && stale_load(&self.load.step_want, &self.frame.stages) {
            self.abort_load(); // die Stufen wechselten während des Ladens: von vorn mit den neuen Leveln
            self.begin_step_load();
        } else if !running && self.load.shown && !self.begin_step_load() {
            self.load_levels();
            self.loading = false;
        }
    }

    /// Eine andere Skin-Tabelle (Weltwechsel, B-994) macht die geladene Grafik und ein laufendes Laden ungültig, auch
    /// bei gleichen Leveln.
    pub(super) fn note_skins(&mut self) {
        if self.frame.stages.is_empty() {
            return;
        }
        let skins = stage_skins(&self.frame.stages);
        if self.load.skins != *skins {
            let skins = skins.clone();
            self.load.skins = skins;
            self.load.levels.clear();
            self.abort_load();
        }
    }

    /// Go: `startLoading`: setzt „lädt“ und baut den Text der Anzeige (einmal je Wechsel).
    fn start_loading(&mut self) {
        if self.loading {
            return;
        }
        self.loading = true;
        self.load.shown = false;
        self.load.progress = 0.0;
        let names: Vec<String> = self.frame.stages.iter().map(|s| s.level.clone()).collect();
        let text = format!("Stufe: {}", names.join(", "));
        self.abort_load();
        self.load.screen.label.clear();
        self.load.msg = Some(Notice::new(&["Lädt …", "", &text]));
        log::info("⏳ Grafik wird geladen", &[("level", &names.join(","))]);
    }

    /// Go: `drawLoading`: zeichnet die Ladeanzeige und merkt, dass sie zu sehen war (nur dieses Flag ändert `draw`:
    /// ohne gezeichnete Anzeige beginnt das Laden nicht).
    pub(super) fn draw_loading(&mut self, c: &mut dyn Canvas) {
        self.load.progress = self.load_share().max(self.load.progress);
        let p = self.load.progress;
        let level = self.frame.stages.first().map_or("", |s| s.level.as_str());
        self.load.screen.view = self.loading_view(level);
        let lib = self.parts.art.as_ref().and_then(|a| a.library());
        let drawn = match lib {
            Some(l) => self.load.screen.draw(c, &mut l.borrow_mut(), p),
            None => false,
        };
        if !drawn && let Some(m) = &self.load.msg {
            m.draw(c);
        }
        self.load.shown = true;
    }

    /// Wie weit beide Teile sind: zuerst das Papier der Stufen, dann ihr gemaltes Paket.
    fn load_share(&self) -> f64 {
        let has = |s: &Stage| self.load.levels.contains(&s.level);
        let paper = match &self.load.lload {
            Some(l) => l.progress(),
            None => f64::from(u8::from(self.frame.stages.iter().all(has))),
        };
        let lib = self.parts.art.as_ref().and_then(|a| a.library());
        let share = lib.and_then(|l| Some(l.borrow().packs.as_ref()?.share()));
        match share {
            Some(painted) if self.load.beside.waits => {
                PAPER_PART * paper + (1.0 - PAPER_PART) * if paper < 1.0 { 0.0 } else { painted }
            }
            _ => paper,
        }
    }

    /// Go: `abortLoad`: bricht ein laufendes schrittweises Laden ab; `draw` gibt dessen Sheets frei.
    pub(super) fn abort_load(&mut self) {
        if let Some(ld) = self.load.lload.take() {
            self.load.dropped.push(ld);
        }
    }

    /// Go: `beginStepLoad`: plant das schrittweise Laden der Level aus den Stufen; `false`, wenn der Loader nur in einem
    /// Zug lädt.
    fn begin_step_load(&mut self) -> bool {
        let want = wanted_assets(&self.frame.stages, &self.parts.assets);
        let begun = self.parts.art.as_ref().and_then(|a| a.begin_levels(&want));
        match begun {
            None => false,
            Some(Err(e)) => {
                self.loading = false;
                self.fail(&e);
                true
            }
            Some(Ok(ld)) => {
                self.load.step_want = want;
                self.load.lload = Some(ld);
                true
            }
        }
    }

    /// Anfang von `draw`: lädt hoch, was der Takt geplant hat (Go lud in `Update`): freigeben, Menü-Illustrationen,
    /// Level in einem Zug, den nächsten Schritt des schrittweisen Ladens.
    pub(super) fn run_pending_load(&mut self, c: &mut dyn Canvas) {
        self.turn_stills(c);
        self.run_screen_load(c);
        self.run_beside(c);
    }

    fn run_screen_load(&mut self, c: &mut dyn Canvas) {
        for mut ld in take(&mut self.load.dropped) {
            ld.abort(c);
        }
        let Some(art) = self.parts.art.as_mut() else {
            return;
        };
        let mut failed = None;
        if take(&mut self.load.menu) {
            let names = {
                let a = &**art;
                let painted = a.library().is_some_and(|l| view::painted_worlds(&l.borrow()));
                crate::menu::art::art_for(painted, Some(&|s: &str| a.usable(s)))
            };
            let want = Levels::from([(MENU_LEVEL.to_string(), names)]);
            if let Err(e) = art.set_levels(&want, c) {
                log::warn("🚫 Menü-Illustrationen fehlen, Karten nur mit Text", &[("err", &e)]);
            }
        }
        if let Some(want) = self.load.set.take()
            && let Err(e) = art.set_levels(&want, c)
        {
            failed = Some(e);
        }
        let mut done = false;
        if failed.is_none()
            && let Some(ld) = self.load.lload.as_mut()
        {
            match art.step(ld, LOAD_BATCH, c) {
                Ok(d) => done = d,
                Err(e) => failed = Some(e),
            }
        }
        if let Some(e) = failed {
            self.load.lload = None;
            self.load.levels.clear();
            self.loading = false;
            self.fail(&e);
        } else if done {
            self.load.lload = None;
            self.loading = self.load.beside.waits; // fehlt das gemalte Paket noch, bleibt der Ladebildschirm stehen
            let want = take(&mut self.load.step_want);
            self.set_levels(&want);
        }
    }
}

#[cfg(test)]
#[path = "loading_tests.rs"]
mod loading_tests;
