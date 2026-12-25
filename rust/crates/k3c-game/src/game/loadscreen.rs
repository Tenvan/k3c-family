//! Port von `native/k3c-game/game/loadscreen.go`: das Ladebild im Papierschnitt-Stil (B-949): Papier-Hintergrund mit zwei
//! Hügel-Streifen, der Krieger aus den Menü-Illustrationen, Titel, Fortschrittsbalken und Prozent. Ohne Schrift oder ohne
//! Krieger zeichnet `draw_loading` die schlichte Meldung (`notice.rs`). Nach dem ersten Bild entsteht nichts mehr, nur der
//! Prozent-Text je Prozentschritt.
//!
//! Gibt es das gemalte Ladebild (`view`, B-1383), zeigt es drei Lagen, den gemalten Balken und die Prozentzahl in der
//! ruhigen unteren Mitte; das Papier ist dann nur der Rückfall.

use k3c_platform::{Affine, Canvas, Rect};

use crate::art::gilt::{self, GILT};
use crate::art::{DESIGN, Library, draw_bar, draw_view};
use crate::view::weather::fade_strips;

/// Die Papierfigur im Ladebild (Menü-Illustration, Animation idle).
pub const LOAD_FIGURE: &str = "truppen/krieger";

/// Titel über dem Ladebild.
pub const LOAD_TITLE: &str = "Family Three Crowns";

const fn rgba(r: u8, g: u8, b: u8, a: u8) -> [u8; 4] {
    [r, g, b, a]
}

const PAPER: [u8; 4] = rgba(238, 226, 198, 255);
const HILL_A: [u8; 4] = rgba(136, 160, 112, 255);
const HILL_B: [u8; 4] = rgba(88, 121, 84, 255);
const SHADE: [u8; 4] = rgba(0, 0, 0, 56);
const INK: [u8; 4] = rgba(74, 56, 36, 255);
const TRACK: [u8; 4] = rgba(214, 196, 160, 255);
const GOLD: [u8; 4] = rgba(226, 176, 52, 255);
const LIGHTS: [u8; 4] = rgba(255, 255, 255, 90);
const NIGHT: [u8; 4] = rgba(7, 15, 20, 255);
/// Gemalter Balken: Mitte unter der Bildmitte und Breite bei 1920×1080.
const BAR_Y: f32 = 408.0;
const BAR_W: f32 = 860.0;
const TITLE_SHADE: f32 = 0.7;

/// Farbe für die Zeichenfläche (gerade, nicht vormultipliziert).
fn col(c: [u8; 4]) -> [f32; 4] {
    c.map(|v| f32::from(v) / 255.0)
}

/// Dunkler Verlauf hinter dem Titel, dessen Schrift bei `end` endet: Auch vor einem hellen Himmel bleibt das Gold lesbar.
fn title_shade(end: f32) -> impl Iterator<Item = (f32, f32, f32)> {
    let solid = std::iter::once((0.0, end, TITLE_SHADE));
    solid.chain(fade_strips(end, end * 1.1, TITLE_SHADE, 0.0))
}

/// Rundet den Anteil `p` auf ganze Prozent (0 … 100).
pub fn percent(p: f64) -> i64 {
    #[allow(clippy::cast_possible_truncation)]
    {
        (p.clamp(0.0, 1.0) * 100.0).round() as i64
    }
}

/// Hält, was das Ladebild über die Bilder merkt.
#[derive(Debug, Default)]
pub struct LoadScreen {
    tick: i64,
    pct: i64,
    /// „NN %“, neu bei jedem Prozentschritt; leer = noch keins
    pub label: String,
    /// gemaltes Ladebild als `gruppe/id` (leer: keins)
    pub view: &'static str,
}

impl LoadScreen {
    /// Zeichnet das Ladebild mit Fortschritt `p` (0 … 1); `false` = nichts gezeichnet (keine Schrift oder keine Figur),
    /// der Aufrufer nimmt die Meldung.
    pub fn draw(&mut self, c: &mut dyn Canvas, lib: &mut Library, p: f64) -> bool {
        if lib.font.fallback {
            return false;
        }
        if !self.view.is_empty() && lib.still_has(self.view) {
            self.count(p);
            self.draw_painted(c, lib);
            return true;
        }
        let Some((iw, ih)) = lib
            .sheet(LOAD_FIGURE, "idle")
            .and_then(|s| s.frame(0))
            .map(|f| (f.src.w, f.src.h))
        else {
            return false;
        };
        self.count(p);
        let (w, h) = c.size();
        c.rect(Rect::new(0.0, 0.0, w, h), col(PAPER));
        // Hügel als Papierstreifen mit Schatten, hinten hell, vorn dunkel
        c.rect(Rect::new(0.0, h * 0.66, w, h * 0.34), col(HILL_A));
        c.rect(Rect::new(0.0, h * 0.66, w, h * 0.012), col(LIGHTS));
        c.rect(Rect::new(0.0, h * 0.80 - h * 0.012, w, h * 0.012), col(SHADE));
        c.rect(Rect::new(0.0, h * 0.80, w, h * 0.20), col(HILL_B));
        // Figur: Fuß auf dem hinteren Hügel, wippt leicht
        let k = h * 0.34 / ih;
        let bob = (self.tick as f32 / 9.0).sin() * h * 0.008;
        let mut g = Affine::IDENTITY;
        g.scale(k, k);
        g.translate((w - iw * k) / 2.0, h * 0.72 - ih * k + bob);
        if let Some(sh) = lib.sheet(LOAD_FIGURE, "idle") {
            sh.draw(c, 0, g);
        }
        self.draw_bar(c, lib, (w, h));
        true
    }

    /// Merkt den Fortschritt (Text nur bei neuem Prozentschritt) und zählt den Takt.
    fn count(&mut self, p: f64) {
        let n = percent(p);
        if self.label.is_empty() || self.pct != n {
            self.pct = n;
            self.label = format!("{n} %");
        }
        self.tick += 1;
    }

    /// Das gemalte Ladebild; bis es gelesen ist, bleibt der Grund dunkel.
    #[allow(clippy::cast_possible_truncation)]
    fn draw_painted(&self, c: &mut dyn Canvas, lib: &mut Library) {
        let (w, h) = c.size();
        let full = Rect::new(0.0, 0.0, w, h);
        c.rect(full, col(NIGHT));
        if lib.still(self.view, c) {
            draw_view(c, lib, self.view, full, self.tick as f64 / 60.0, 1.0);
        }
        // Balken und Zahl stehen in der gedämpften Zone des Bilds (ab y 885, x 530 bis 1390)
        let (k, cover) = ((w / DESIGN.0).min(h / DESIGN.1), (w / DESIGN.0).max(h / DESIGN.1));
        let at = (w / 2.0, h / 2.0 + BAR_Y * cover);
        let clip = |anim: &str| lib.painted.as_ref()?.clip("anzeige/balken", anim).copied();
        let share = self.pct as f32 / 100.0;
        match (clip("rahmen"), clip("reise")) {
            (Some(frame), Some(fill)) => draw_bar(c, &frame, &fill, at, BAR_W * k, k, share),
            _ => {
                #[cfg(test)]
                crate::art::asked::lack("anzeige/balken", "rahmen");
                let track = Rect::new(at.0 - BAR_W * k / 2.0, at.1 - 8.0 * k, BAR_W * k, 16.0 * k);
                c.rect(track, col(INK));
                c.rect(Rect::new(track.x, track.y, track.w * share, track.h), col(GOLD));
            }
        }
        let size = f64::from(k) * 32.0;
        let (tw, _) = lib.font.measure(&self.label, size);
        let (tx, ty) = (f64::from(at.0) - tw / 2.0, f64::from(at.1 + 42.0 * k));
        lib.font
            .draw(c, &self.label, tx + 2.0, ty + 2.0, size, rgba(0, 0, 0, 160));
        lib.font.draw(c, &self.label, tx, ty, size, PAPER);
        let size = f64::from(k) * 76.0;
        let (tw, _) = lib.title.measure(LOAD_TITLE, size);
        let at = ((f64::from(w) - tw) / 2.0, f64::from(h) * 0.04);
        #[allow(clippy::cast_possible_truncation)]
        for (y, tall, a) in title_shade((at.1 + size * 1.1) as f32) {
            c.rect(Rect::new(0.0, y, w, tall), [0.02, 0.04, 0.06, a]);
        }
        gilt::draw(c, &mut lib.title, GILT, LOAD_TITLE, at, size, 1.0);
    }

    /// Titel, Balken und Prozent-Text.
    fn draw_bar(&self, c: &mut dyn Canvas, lib: &mut Library, (w, h): (f32, f32)) {
        let size = f64::from(h) * 0.07;
        let (tw, _) = lib.font.measure(LOAD_TITLE, size);
        let (tx, ty) = ((f64::from(w) - tw) / 2.0, f64::from(h) * 0.07);
        lib.font.draw(c, LOAD_TITLE, tx + 3.0, ty + 3.0, size, SHADE);
        lib.font.draw(c, LOAD_TITLE, tx, ty, size, INK);
        let (bw, bh) = (w * 0.5, h * 0.04);
        let (bx, by) = ((w - bw) / 2.0, h * 0.86);
        c.rect(Rect::new(bx + 4.0, by + 4.0, bw, bh), col(SHADE));
        c.rect(Rect::new(bx - 4.0, by - 4.0, bw + 8.0, bh + 8.0), col(INK));
        c.rect(Rect::new(bx, by, bw, bh), col(TRACK));
        c.rect(Rect::new(bx, by, bw * self.pct as f32 / 100.0, bh), col(GOLD));
        let ps = f64::from(h) * 0.035;
        let (lw, _) = lib.font.measure(&self.label, ps);
        let lx = f64::from(bx) + (f64::from(bw) - lw) / 2.0;
        lib.font
            .draw(c, &self.label, lx, f64::from(by + bh) + f64::from(h) * 0.015, ps, PAPER);
    }
}

#[cfg(test)]
mod tests {
    use super::{LoadScreen, percent, title_shade};
    use crate::art::gilt::GILT;
    use crate::art::{Config, Library};
    use k3c_platform::NullCanvas;

    /// B-949/AC-01 (RU61.1): Ohne Schrift (Ersatz-Schrift) und ohne Krieger zeichnet das Ladebild nichts, meldet
    /// `false` (der Aufrufer nimmt die Textmeldung) und zählt keinen Takt.
    #[test]
    fn draw_ohne_schrift_und_figur_zeichnet_nichts() {
        let mut lib = Library::new(Config {
            font_path: std::path::PathBuf::from("gibt-es-nicht.ttf"),
            strict_font: false,
            ..Config::default()
        })
        .unwrap_or_else(|e| unreachable!("{e}"));
        assert!(lib.font.fallback, "Ersatz-Schrift erwartet");
        let mut ls = LoadScreen::default();
        assert!(!ls.draw(&mut NullCanvas::default(), &mut lib, 0.5), "Schrift fehlt");
        assert!(ls.label.is_empty(), "kein Prozent-Text ohne Bild");
        lib.font.fallback = false;
        assert!(!ls.draw(&mut NullCanvas::default(), &mut lib, 0.5), "Krieger fehlt");
        assert!(ls.label.is_empty(), "kein Prozent-Text ohne Krieger");
    }

    /// Der hellste Grund eines Ladebilds (Loch der Höhle) lässt den Titel lesbar; der Verlauf endet ohne Kante.
    #[test]
    fn titel_bleibt_vor_hellem_grund_lesbar() {
        let line = |v: f64| {
            if v <= 0.040_45 {
                v / 12.92
            } else {
                ((v + 0.055) / 1.055).powf(2.4)
            }
        };
        let light = |c: [f64; 3]| 0.2126 * line(c[0]) + 0.7152 * line(c[1]) + 0.0722 * line(c[2]);
        let gold = GILT.map(|v| light([16, 8, 0].map(|s| f64::from((v >> s) & 255) / 255.0)));
        let gold = gold.iter().sum::<f64>() / gold.len() as f64;
        let rows: Vec<_> = title_shade(120.0).collect();
        let under = |y: f32| {
            rows.iter()
                .find(|r| y >= r.0 && y < r.0 + r.1)
                .map_or(0.0, |r| f64::from(r.2))
        };
        for y in [45.0, 80.0, 115.0] {
            let ground = light([0.93, 0.92, 0.84].map(|v| v * (1.0 - under(y)) + 0.04 * under(y)));
            let contrast = (gold + 0.05) / (ground + 0.05);
            assert!(contrast >= 3.5, "Zeile {y}: {contrast:.2}");
        }
        assert!(rows.windows(2).all(|r| (r[0].2 - r[1].2).abs() < 0.02), "{rows:?}");
        assert!(rows.last().is_some_and(|r| r.2 <= 0.0));
    }

    /// Go: `TestLoadPercent` (`loading_test.go`).
    #[test]
    fn percent_rundet_und_begrenzt() {
        for (p, want) in [(-1.0, 0), (0.0, 0), (0.334, 33), (0.5, 50), (1.0, 100), (3.0, 100)] {
            assert_eq!(percent(p), want, "percent({p})");
        }
    }
}
