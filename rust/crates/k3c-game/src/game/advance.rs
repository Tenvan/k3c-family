//! Port von `Game.advance`, `tick` und `step` aus `native/k3c-game/game/game.go`: ein Takt der Schleife.

use std::mem::take;

use k3c_platform::{Canvas, InputState};

use super::{Game, layout};
use crate::view::input::Input;
use crate::view::screen::Step;

impl Game {
    /// Stellt die Tastatur auf das Eingabe-Profil, liest die Eingabe, rechnet den Takt (`tick`: Vollbild, Menü bzw.
    /// Spiel, Simulation; während der Schiffsfahrt `sail`) und bereitet den Frame vor: Geräte, Grafik der Level,
    /// Kameras, Vollbild, dann die Listener. Die Reihenfolge ist die von Go.
    pub(super) fn advance(&mut self, raw: &InputState) {
        self.advance_on(raw, None);
    }

    /// Wie `advance`; mit `c` lädt der Takt gleich, was er verlangt (Aufnahme): Listener und Bild sehen dann nie eine Ebene,
    /// deren Paket noch fehlt.
    pub(super) fn advance_on(&mut self, raw: &InputState, c: Option<&mut (dyn Canvas + '_)>) {
        if self.fault.is_some() {
            return; // Fehler im Fenster: nichts mehr rechnen
        }
        self.raw_input.clone_from(raw);
        let busy = self.film_busy();
        if self.scripted.is_none()
            && let Some(k) = self.parts.keyboard.as_mut()
        {
            // Belegung der Tastatur nach Eingabe-Profil (B-893)
            k.set_keyboard(self.frame.settings.keyboard_profile());
            k.swap_faces(self.frame.settings.swap_faces);
            k.set_menu(self.stack.top().is_some() && !busy);
        }
        let input = self.poll(raw);
        if !self.voy.on {
            self.blend.capture(&self.frame, &self.frame.cells);
        }
        self.strike_set();
        self.devs.observe(&input, &self.frame.seats, &mut self.cues);
        if self.voy.on {
            self.sail(&input); // Schiffsfahrt: keine Spiel-Eingabe, kein Takt der Simulation
        } else {
            self.tick(&input);
        }
        self.frame.dev = self.dev;
        self.devs.decorate(&mut self.frame, &input);
        if !self.cues.is_empty() {
            self.frame.cues.append(&mut self.cues);
        }
        if self.parts.art.is_some() {
            self.sync_levels();
            if let Some(c) = c {
                self.run_beside(c);
            }
        }
        self.frame.loading = self.loading; // Ladeanzeige statt Spiel: Einblendungen der Geschichte warten (B-974)
        self.frame.recording = !self.args.shots.is_empty();
        self.stage_and_listen();
        self.arrive();
    }

    /// Zellen, Fenster und Listener. Mit Startfilm oder Kulisse hören HUD und Chronik den leeren Frame, danach bekommt er
    /// die Welt des Films für alle übrigen.
    fn stage_and_listen(&mut self) {
        let tale = self.tale_rolls();
        let film = tale || self.film.is_some() && !self.sim.active() && self.frame.stages.is_empty();
        if film {
            self.frame.loading |= tale; // die Einblendungen des Spiels warten, bis es zu sehen ist
            self.listen(Some(false));
            self.frame.loading = self.loading;
        }
        self.raise_set();
        self.place_cells();
        self.film_camera(1.0);
        self.apply_window();
        self.listen(film.then_some(true));
        self.quake.listen(&self.frame);
    }

    /// Ruft die Listener; `scenic` wählt nur die der Welt bzw. nur die übrigen (`Parts::scenic`).
    fn listen(&mut self, scenic: Option<bool>) {
        for (i, l) in self.parts.listeners.iter_mut().enumerate() {
            let on = self.parts.scenic.1.get(i) == Some(&true);
            if scenic.is_none_or(|s| s == on) {
                l.listen(&self.frame);
            }
        }
    }

    /// Baut die Zellen des Frames neu, setzt die Kameras und trägt die Zellen in den Frame ein. Der Puffer wandert
    /// zwischen `self.cells` und `frame.cells` hin und her (nach dem ersten Takt ohne Allokation).
    fn place_cells(&mut self) {
        let mut buf = take(&mut self.cells);
        if buf.capacity() == 0 {
            buf = take(&mut self.frame.cells); // Schiffsfahrt: kein Takt, die Zellen liegen noch im Frame
        }
        layout::cells(&mut buf, self.win, &self.frame);
        layout::solo(&mut buf, self.win, self.solo);
        self.cams.follow(&mut buf, &self.frame);
        self.frame.cells = buf;
    }

    /// Bedient Vollbild, Entwickler-Tasten und Menü bzw. Spiel, taktet die Simulation einmal und beginnt die
    /// Schiffsfahrt, wenn der Takt den Inselwechsel meldet.
    fn tick(&mut self, input: &Input) {
        self.toggle_window(input);
        self.dev_keys();
        self.menu_or_play(input);
        self.voy.note(&self.frame);
        self.cells = take(&mut self.frame.cells); // der Puffer überlebt den neuen Frame
        self.frame = self.sim.step();
        self.begin_tale();
        if self.stress.is_some() {
            self.stress_step();
        }
        self.dev_values();
        self.embark();
    }

    /// Der oberste Screen bekommt die Eingabe, sonst läuft das Spiel (`play`).
    fn menu_or_play(&mut self, input: &Input) {
        if self.film_rolls() {
            return; // der Startfilm läuft: Das Menü wartet, die Taste gehört ihm
        }
        let Some(mut top) = self.stack.take_top() else {
            self.play(input);
            return;
        };
        // Go: `menuSession{Sim, g}`; in Rust ist die Session die Simulation, den Starter hält das Menü (`stress.rs`).
        self.sync_stress_link();
        let st = top.update(input, self.sim.as_mut());
        self.stack.put_top(top);
        self.run_stress_request();
        self.apply_step(st);
    }

    /// Wendet das Ergebnis des obersten Screens an.
    pub(super) fn apply_step(&mut self, mut st: Step) {
        self.cues.append(&mut st.cues);
        let was = self.mode;
        let active = self.sim.active();
        let menus = &mut self.parts.menus;
        if st.kind == crate::view::screen::StepKind::Intro
            && let Some(film) = self.film.as_mut()
        {
            film.replay();
        }
        self.mode = self.stack.apply(st, active, &mut || menus.main());
        if was == super::Mode::Menu && self.mode == super::Mode::Play {
            self.dev.help = false; // B-1457: die Tastenübersicht kommt nur auf Aufruf, sie bleibt nicht vom Menü stehen
            self.sim.pause(false);
            if let Some(ds) = self.sim.dev_session() {
                ds.halt(false); // ein vergessener Halt (F7) ließ das Spiel nach dem Fortsetzen unsichtbar stehen (B-918)
            }
        }
    }

    /// Rechnet einen Takt; die Wanduhr läuft nur im Messmodus bzw. mit Leistungsanzeige.
    pub(super) fn advance_timed(&mut self, raw: &InputState) {
        if self.meter.is_some() {
            self.advance_metered(raw);
        } else if self.stats.timing(&self.frame) {
            let t0 = (self.stats.now)();
            self.advance(raw);
            let dt = (self.stats.now)() - t0;
            self.stats.upd.add(dt);
        } else {
            self.advance(raw);
        }
    }

    /// Ein Takt im Messmodus (`--measure`).
    fn advance_metered(&mut self, raw: &InputState) {
        let t0 = super::clock::clock();
        if let Some(m) = self.meter.as_mut() {
            m.started(t0);
        }
        self.advance(raw);
        self.refill_measure_load();
        let dur = super::clock::clock() - t0;
        if let Some(m) = self.meter.as_mut() {
            m.tick(dur);
        }
    }
}
