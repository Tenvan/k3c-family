//! Fenster-Backend: winit-Fenster und wgpu. Einziger Ort im Crate, der `winit` und `wgpu` kennt.

mod gpu;
mod keys;
mod pads;
mod scene;
mod setup;
mod sound;
mod surface;
#[cfg(windows)]
mod switchpad;
mod window;

pub(crate) use sound::open as open_sound;
pub use sound::{MAX_VOICES, decode as decode_sound};

use std::path::PathBuf;
use std::sync::Arc;
use std::time::Instant;

use winit::application::ApplicationHandler;
use winit::dpi::{LogicalSize, PhysicalPosition};
use winit::event::{ElementState, KeyEvent, MouseButton, WindowEvent};
use winit::event_loop::{ActiveEventLoop, ControlFlow, EventLoop};
use winit::keyboard::PhysicalKey;
use winit::window::{Fullscreen, Window, WindowId};

use crate::log;
use crate::measure::SecondStat;
use crate::mouse::to_logical;
use crate::{App, Frame, Measure, Runner, WindowMode};

use gpu::Gfx;
pub use gpu::Offscreen;
use pads::Pads;

/// Bilder im Messring (rund 18 Minuten bei 60 Hz).
const RING: usize = 1 << 16;
/// Längster Bildabstand, der in die Zeitsammlung eingeht (danach gilt: Pause, kein Aufholen).
const MAX_DT: f64 = 0.25;

/// Einstellungen von [`run_window`].
#[derive(Clone, Debug, Default)]
pub struct Config {
    /// Fenstertitel (vorn) und Name des Laufs in der Messdatei.
    pub title: String,
    /// Schreibt am Ende die Messung (Median, p99, längstes Bild, späte je Sekunde) als JSON dorthin.
    pub measure: Option<PathBuf>,
    /// Beendet die Schleife nach so vielen Sekunden (für Messläufe).
    pub max_seconds: Option<f64>,
    /// Startet im Vollbild (randlos); danach schaltet die App über [`App::window`].
    pub fullscreen: bool,
    /// Innengröße des Fensters in logischen Pixeln; `None` = 1280x720.
    pub size: Option<(u32, u32)>,
    /// Präsentiert ohne Warten auf die Bildwiederholung (`Immediate`, sonst `Mailbox`), statt `Fifo` (für Messläufe).
    pub novsync: bool,
}

/// Öffnet ein Fenster (in der Größe veränderbar) und treibt `app` im Takt [`crate::STEP`], bis `done()`,
/// Schließen oder `max_seconds`. Tasten gehen als [`crate::InputState`] an die App; das Backend wertet keine aus.
pub fn run_window(app: &mut dyn App, cfg: Config) -> Result<(), String> {
    let el = EventLoop::new().map_err(|e| e.to_string())?;
    el.set_control_flow(ControlFlow::Poll);
    let mut r = WinLoop::new(app, cfg);
    el.run_app(&mut r).map_err(|e| e.to_string())?;
    r.finish()
}

struct WinLoop<'a> {
    run: Runner<'a>,
    cfg: Config,
    win: Option<Arc<Window>>,
    gfx: Option<Gfx>,
    backend: String,
    frame: Frame,
    pads: Pads,
    /// Zuletzt umgesetzter Anzeige-Modus der App; nur eine Änderung des Wunsches schaltet (das System darf das
    /// Vollbild sonst selbst umschalten, ohne dass die Schleife es zurücksetzt).
    mode: Option<WindowMode>,
    measure: Measure,
    start: Instant,
    last: Option<Instant>,
    second: Option<SecondStat>,
    error: Option<String>,
}

impl<'a> WinLoop<'a> {
    fn new(app: &'a mut dyn App, cfg: Config) -> Self {
        let mode = cfg.fullscreen.then_some(WindowMode::Fullscreen);
        Self {
            run: Runner::new(app, None),
            cfg,
            win: None,
            gfx: None,
            backend: String::new(),
            frame: Frame::new(),
            pads: Pads::open(),
            mode,
            measure: Measure::new(RING),
            start: Instant::now(),
            last: None,
            second: None,
            error: None,
        }
    }

    /// Schreibt die Messdatei (falls verlangt) und meldet einen Fehler aus dem Start.
    fn finish(&mut self) -> Result<(), String> {
        if let Some(e) = self.error.take() {
            return Err(e);
        }
        let Some(path) = &self.cfg.measure else {
            return Ok(());
        };
        let label = format!("{} {}", self.cfg.title, self.backend);
        let json = self.measure.summary().to_json(label.trim());
        std::fs::write(path, json).map_err(|e| format!("{}: {e}", path.display()))
    }

    fn create(&mut self, el: &ActiveEventLoop) -> Result<(), String> {
        let (w, h) = self.cfg.size.unwrap_or((1280, 720));
        let attrs = Window::default_attributes()
            .with_title(self.cfg.title.clone())
            .with_inner_size(LogicalSize::new(w, h))
            .with_fullscreen(self.cfg.fullscreen.then_some(Fullscreen::Borderless(None)));
        let win = Arc::new(el.create_window(attrs).map_err(|e| e.to_string())?);
        let (gfx, backend) = Gfx::new(win.clone(), self.cfg.novsync)?;
        log::info("🚀 Fenster offen", &[("backend", &backend)]);
        self.backend = backend;
        self.frame.set_shot_support(gfx.shot_ok());
        self.frame.set_scene_support(gfx.scene_ok());
        let size = win.inner_size();
        self.frame.set_window(size.width, size.height);
        self.gfx = Some(gfx);
        win.request_redraw();
        self.win = Some(win);
        self.report_monitor();
        Ok(())
    }

    fn redraw(&mut self, el: &ActiveEventLoop) {
        let now = Instant::now();
        let dt = self.last.map_or(0.0, |l| now.duration_since(l).as_secs_f64());
        self.pads.poll(self.run.input_mut());
        self.frame.begin();
        self.run.advance(dt.min(MAX_DT), &mut self.frame);
        self.frame.finish();
        if let Some(w) = &self.win {
            window::sync(w.as_ref(), self.run.app().window(), &mut self.mode);
        }
        let mut cpu_ms = 0.0;
        if let Some(g) = &mut self.gfx {
            g.render(&mut self.frame, || cpu_ms = now.elapsed().as_secs_f64() * 1000.0);
        }
        if self.last.is_some() {
            self.second = self.measure.push(dt * 1000.0, cpu_ms).or(self.second);
            self.update_title();
        }
        self.last = Some(now);
        let over = self
            .cfg
            .max_seconds
            .is_some_and(|s| now.duration_since(self.start).as_secs_f64() >= s);
        if self.run.app().done() || over {
            el.exit();
        } else if let Some(w) = &self.win {
            w.request_redraw();
        }
    }

    /// Taste in den Eingabe-Zustand; Wiederholungen des Systems zählen nicht.
    fn key(&mut self, ev: &KeyEvent) {
        let PhysicalKey::Code(code) = ev.physical_key else {
            return;
        };
        let Some(k) = keys::map(code) else {
            return;
        };
        let keys = &mut self.run.input_mut().keys;
        match ev.state {
            ElementState::Pressed if !ev.repeat => keys.press(k),
            ElementState::Released => keys.release(k),
            ElementState::Pressed => {}
        }
    }

    /// Zeiger in den Eingabe-Zustand, in logischen Koordinaten der Zeichenfläche.
    fn pointer(&mut self, at: PhysicalPosition<f64>) {
        let Some(size) = self.win.as_ref().map(|w| w.inner_size()) else {
            return;
        };
        if let Some((x, y)) = to_logical((at.x, at.y), (size.width, size.height), self.frame.width()) {
            self.run.input_mut().mouse.move_to(x, y);
        }
    }

    /// Meldet der App die Größe des Monitors; ohne Monitor gilt die letzte weiter.
    fn report_monitor(&mut self) {
        if let Some((w, h)) = self.win.as_ref().and_then(|w| window::monitor_size(w)) {
            self.run.app_mut().monitor(w, h);
        }
    }

    /// Titel je Sekunde: Backend, Bilder/s, späte Bilder der letzten vollen Sekunde.
    fn update_title(&mut self) {
        let (Some(st), Some(w)) = (self.second.take(), &self.win) else {
            return;
        };
        let pads = self.run.input_mut().pads().len();
        w.set_title(&format!(
            "{} | {} | {} Bilder/s | spät {} | Pads {pads}",
            self.cfg.title, self.backend, st.frames, st.late
        ));
    }
}

impl ApplicationHandler for WinLoop<'_> {
    fn resumed(&mut self, el: &ActiveEventLoop) {
        if self.win.is_none()
            && let Err(e) = self.create(el)
        {
            self.error = Some(e);
            el.exit();
        }
    }

    fn window_event(&mut self, el: &ActiveEventLoop, _: WindowId, ev: WindowEvent) {
        match ev {
            WindowEvent::CloseRequested => el.exit(),
            WindowEvent::Resized(s) => {
                self.frame.set_window(s.width, s.height);
                if let Some(g) = &mut self.gfx {
                    g.resize(s.width, s.height);
                }
            }
            WindowEvent::Moved(_) | WindowEvent::ScaleFactorChanged { .. } => self.report_monitor(),
            WindowEvent::KeyboardInput { event, .. } => self.key(&event),
            WindowEvent::CursorMoved { position, .. } => self.pointer(position),
            WindowEvent::CursorLeft { .. } => self.run.input_mut().mouse.leave(),
            WindowEvent::MouseInput {
                state: ElementState::Pressed,
                button: MouseButton::Left,
                ..
            } => self.run.input_mut().mouse.click(),
            WindowEvent::Focused(false) => self.run.input_mut().keys.release_all(),
            WindowEvent::RedrawRequested => self.redraw(el),
            _ => {}
        }
    }
}
