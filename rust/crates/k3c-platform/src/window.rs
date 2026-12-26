//! Anzeige-Modus des Fensters als Wert: Die App wünscht ihn ([`crate::App::window`]), das Backend setzt ihn um.

/// Gewünschter Modus. Maße in logischen Pixeln, die Lage relativ zum Monitor des Fensters.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum WindowMode {
    /// Randloses Vollbild auf dem Monitor des Fensters.
    Fullscreen,
    /// Fenster mit der Innenfläche `w` × `h`, deren linke obere Ecke bei (`x`, `y`) liegt; `frame` = mit Rahmen und
    /// Titelleiste.
    Window {
        x: i32,
        y: i32,
        w: u32,
        h: u32,
        frame: bool,
    },
}
