//! Anzeige-Modus am echten Fenster: Reihenfolge der Schritte ([`sync`]), Umrechnung auf den Monitor und dessen Größe.

use winit::dpi::{LogicalSize, PhysicalPosition, PhysicalSize};
use winit::monitor::MonitorHandle;
use winit::window::{Fullscreen, Window};

use crate::WindowMode;

/// Was [`sync`] vom Fenster braucht; im Test eine Attrappe.
pub trait Port {
    fn is_fullscreen(&self) -> bool;
    fn set_fullscreen(&self, on: bool);
    /// Hebt Minimiert und Maximiert auf.
    fn restore(&self);
    fn set_frame(&self, on: bool);
    /// Setzt Größe und Lage der Innenfläche (logische Pixel, relativ zum Monitor).
    fn place(&self, at: (i32, i32), size: (u32, u32));
}

/// Setzt den Wunsch um, wenn er sich geändert hat; ein von Hand verschobenes Fenster bleibt sonst, wo es ist. Aus dem
/// Vollbild geht es in zwei Bildern: erst nur heraus, im nächsten Bild Rahmen, Größe und Lage.
pub fn sync(port: &impl Port, want: Option<WindowMode>, last: &mut Option<WindowMode>) {
    if want.is_none() || want == *last {
        return;
    }
    match want {
        Some(WindowMode::Window { x, y, w, h, frame }) => {
            if port.is_fullscreen() {
                port.set_fullscreen(false);
                *last = None; // offen: Auch die Rückkehr zum Vollbild gilt ab hier als neuer Wunsch
                return;
            }
            port.restore();
            port.set_frame(frame);
            port.place((x, y), (w, h));
        }
        _ if port.is_fullscreen() => {}
        _ => port.set_fullscreen(true),
    }
    *last = want;
}

impl Port for Window {
    fn is_fullscreen(&self) -> bool {
        self.fullscreen().is_some()
    }

    fn set_fullscreen(&self, on: bool) {
        if on && self.is_minimized() == Some(true) {
            self.set_minimized(false); // sonst käme es später als Fenster ohne Rahmen in alter Größe zurück
        }
        Window::set_fullscreen(self, on.then_some(Fullscreen::Borderless(None)));
    }

    fn restore(&self) {
        if self.is_minimized() == Some(true) {
            self.set_minimized(false);
        }
        if self.is_maximized() {
            self.set_maximized(false);
        }
    }

    fn set_frame(&self, on: bool) {
        self.set_decorations(on);
    }

    fn place(&self, at: (i32, i32), (w, h): (u32, u32)) {
        let scale = self.scale_factor();
        let mut size: PhysicalSize<u32> = LogicalSize::new(w, h).to_physical(scale);
        let monitor = monitor(self);
        if let Some(m) = &monitor {
            // Krumme Skalierung (150 %) rundet sonst einen Pixel über den Monitor hinaus
            size = PhysicalSize::new(size.width.min(m.size().width), size.height.min(m.size().height));
        }
        let _ = self.request_inner_size(size);
        let Some(m) = monitor else {
            return; // kein Monitor bekannt: Das System behält die Lage
        };
        let border = match (self.inner_position(), self.outer_position()) {
            (Ok(i), Ok(o)) => (i.x - o.x, i.y - o.y),
            _ => (0, 0),
        };
        let (x, y) = outer_at(m.position().into(), at, scale, border);
        self.set_outer_position(PhysicalPosition::new(x, y));
    }
}

/// Lage des Rahmens in Pixeln aller Monitore, damit die Innenfläche bei `at` (logisch, relativ zum Monitor an `origin`)
/// liegt; `border` ist der Rahmen links und oben. Die Titelleiste ragt nie oben aus dem Monitor.
fn outer_at(origin: (i32, i32), at: (i32, i32), scale: f64, border: (i32, i32)) -> (i32, i32) {
    let px = |v: i32| (f64::from(v) * scale).round() as i32;
    (
        origin.0 + px(at.0) - border.0,
        (origin.1 + px(at.1) - border.1).max(origin.1),
    )
}

/// Der Monitor des Fensters, sonst der Hauptmonitor.
fn monitor(win: &Window) -> Option<MonitorHandle> {
    win.current_monitor().or_else(|| win.primary_monitor())
}

/// Größe des Monitors in logischen Pixeln; `None` ohne Monitor.
pub fn monitor_size(win: &Window) -> Option<(u32, u32)> {
    let m = monitor(win)?;
    let s: LogicalSize<u32> = m.size().to_logical(m.scale_factor());
    (s.width > 0 && s.height > 0).then_some((s.width, s.height))
}

#[cfg(test)]
#[path = "window_tests.rs"]
mod tests;
