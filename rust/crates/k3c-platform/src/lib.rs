//! Plattform-Kern: Fenster, Zeichnen, Schleife (winit, wgpu); gebaut in RU2.1.
//!
//! Nur `backend/` kennt winit und wgpu. Alles andere (Takt, Sprite-Sammlung, Schrift, Messung,
//! headless) ist reiner Rust-Code ohne Grafikabhängigkeit und lässt sich ohne Fenster testen.
#![forbid(unsafe_code)]

use std::sync::Arc;

mod affine;
mod audio;
mod backend;
mod batch;
mod clock;
mod font;
mod frame_canvas;
mod headless;
mod input;
pub mod log;
mod measure;
mod mirror;
mod pixels;
mod river;
mod runner;
mod scene;
mod shape;
mod ttf;

pub use affine::Affine;
pub use audio::{AudioOut, Echo, Hall, Limiter, NullAudio, Pcm, Room, SoundId, VoiceId, open_audio, open_audio_with};
pub use backend::{Config, MAX_VOICES as AUDIO_VOICES, Offscreen, decode_sound as decode_audio, run_window};
pub use batch::{Frame, INST_BYTES, Inst, Kind, MirrorCall, RiverCall, Run, SceneCall, VERT_BYTES, Vertex};
pub use clock::{Clock, MAX_STEPS, STEP};
pub use headless::{NullCanvas, run_headless, run_headless_on};
pub use input::{InputScript, InputState, Key, KeyState, PadAxis, PadButton, PadState, ScriptEntry, ScriptPad};
pub use measure::{Measure, Summary};
pub use mirror::{MirrorUniforms, mirror_fragment};
pub use pixels::{Pixels, Strip};
pub use river::{RiverUniforms, river_fragment};
pub use runner::Runner;
pub use scene::{
    Art, CURTAINS, Curtain, FIELD, Flow, Lamp, Paint, PaintInst, RAMP_LEN, RAMPS, Rgb, SURGE, SURGE_STEPS, Scene, Sky,
    Source, Surge, Tones,
};
pub use ttf::FontId;

/// Logische Auflösung; das Fenster skaliert darauf.
pub const LOGICAL: (f32, f32) = (1920.0, 1080.0);

/// Rechteck in Pixeln (Textur) oder logischen Einheiten (Bildschirm).
#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct Rect {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

impl Rect {
    pub const fn new(x: f32, y: f32, w: f32, h: f32) -> Self {
        Self { x, y, w, h }
    }
}

/// Filter beim Abtasten einer Textur (wie `ebiten.FilterLinear`/`FilterNearest`).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Filter {
    #[default]
    Linear,
    Nearest,
}

/// Mischung der Quelle mit dem Ziel (wie `ebiten.Blend`, soweit das Spiel sie braucht).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Blend {
    /// Quelle (vormultipliziert) über das Ziel.
    #[default]
    Over,
    /// Ziel × Quelle je Farbkanal, die Deckkraft des Ziels bleibt (Lichtkarte, `lightdraw.go`).
    Multiply,
}

/// Handle einer hochgeladenen Textur.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct TexId(pub u32);

/// Spiel-Seite der Schleife: Takt-Schritte und Zeichnen.
pub trait App {
    /// Ein Simulationsschritt von `dt` Sekunden (fester Takt, siehe [`STEP`]) mit der Eingabe dieses Takts.
    fn step(&mut self, input: &InputState, dt: f64);
    /// Zeichnet das Bild; `alpha` in [0, 1) ist der Rest zum nächsten Takt.
    fn draw(&mut self, c: &mut dyn Canvas, alpha: f64);
    /// Wahr, sobald die Schleife enden soll.
    fn done(&self) -> bool;
    /// Gewünschter Vollbild-Zustand (`None` = egal); die Schleife setzt ihn nach den Takten, wenn er abweicht.
    fn fullscreen(&self) -> Option<bool> {
        None
    }
}

/// Zeichenfläche in logischen 1920×1080. Farben und Tönungen sind gerade (nicht vormultipliziert, die Plattform
/// rechnet um); Texturen sind RGBA8 mit vormultipliziertem Alpha. Zeichenreihenfolge: Ebene → Ausschnitt → Aufruf (wie Ebitengine, nie nach Textur umsortiert).
pub trait Canvas {
    fn size(&self) -> (f32, f32);
    /// Setzt die Ebene der folgenden Aufrufe (Standard 0 je Bild): niedrige Ebenen werden zuerst gezeichnet;
    /// innerhalb einer Ebene gilt nach Ausschnitt die Aufrufreihenfolge (hinten nach vorn, auch über Texturen).
    fn layer(&mut self, _z: u32) {}
    /// Beschneidet die folgenden Aufrufe auf `area` (Scissor, logische Einheiten); `None` hebt das auf.
    /// Koordinaten bleiben Fensterkoordinaten (wie `SubImage` bei Ebitengine). Standard je Bild: `None`.
    fn clip(&mut self, _area: Option<Rect>) {}
    /// Der geltende Ausschnitt: Wer innerhalb eines Bilds enger beschneidet, stellt ihn danach wieder her.
    fn clip_area(&self) -> Option<Rect> {
        None
    }
    /// Setzt die Mischung der folgenden Aufrufe (Standard je Bild: [`Blend::Over`]). Aufrufe mit anderer Mischung
    /// bilden eigene Draw-Calls; die Reihenfolge bleibt die der Aufrufe.
    fn blend(&mut self, _mode: Blend) {}
    /// Lädt RGBA8 mit vormultipliziertem Alpha hoch (Filter linear).
    fn texture(&mut self, rgba: &[u8], w: u32, h: u32) -> TexId {
        self.texture_with(rgba, w, h, Filter::Linear)
    }
    /// Lädt RGBA8 mit vormultipliziertem Alpha und dem Filter `filter` hoch.
    fn texture_with(&mut self, rgba: &[u8], w: u32, h: u32, filter: Filter) -> TexId;
    /// Gibt die Textur am Bildende frei; spätere Aufrufe mit ihr zeichnen nichts.
    fn free_texture(&mut self, t: TexId);
    /// `src` in Textur-Pixeln, `dst` in logischen Einheiten.
    fn sprite(&mut self, t: TexId, src: Rect, dst: Rect, tint: [f32; 4]);
    /// `src` in Textur-Pixeln, abgebildet mit `tf` (wie `DrawImage` eines `SubImage` mit `GeoM`).
    fn sprite_tf(&mut self, t: TexId, src: Rect, tf: Affine, tint: [f32; 4]);
    /// Dreiecksnetz wie `DrawTriangles`: `verts` mit Quelle in Textur-Pixeln, je drei `idx` ein Dreieck.
    fn mesh(&mut self, t: TexId, verts: &[Vertex], idx: &[u16]);
    /// Gefülltes Rechteck (Kurzform von [`Canvas::fill_rect`]).
    fn rect(&mut self, dst: Rect, color: [f32; 4]);
    fn fill_rect(&mut self, dst: Rect, color: [f32; 4]) {
        self.rect(dst, color);
    }
    /// Rahmen der Breite `width`, mittig auf dem Rand (wie `vector.StrokeRect`).
    fn stroke_rect(&mut self, r: Rect, width: f32, color: [f32; 4]);
    fn fill_circle(&mut self, cx: f32, cy: f32, r: f32, color: [f32; 4]);
    /// Kreislinie der Breite `width`, mittig auf dem Radius.
    fn stroke_circle(&mut self, cx: f32, cy: f32, r: f32, width: f32, color: [f32; 4]);
    /// Strecke der Breite `width` mit glatten Enden (wie `vector.StrokeLine`).
    fn stroke_line(&mut self, x0: f32, y0: f32, x1: f32, y1: f32, width: f32, color: [f32; 4]);
    /// Gefülltes einfaches Polygon aus Geraden (konvex oder konkav).
    fn fill_path(&mut self, points: &[[f32; 2]], color: [f32; 4]);
    /// Fluss-Shader (`river.kage`): zeichnet das Rechteck `dst` mit den Uniforms `u`; Clip, Ebene und Reihenfolge wie bei
    /// [`Canvas::rect`]. `false` = nicht unterstützt, der Aufrufer fällt auf Kacheln zurück.
    fn river(&mut self, _dst: Rect, _u: &RiverUniforms) -> bool {
        false
    }
    /// Spiegel-Shader (RU55.3): zeichnet in `dst` die Spiegelung des bisher über der Gehlinie Gezeichneten (siehe
    /// [`MirrorUniforms`]); Clip, Ebene und Reihenfolge wie bei [`Canvas::rect`]. `false` = nicht unterstützt, der Aufrufer
    /// zeichnet die Wellen.
    fn mirror(&mut self, _dst: Rect, _u: &MirrorUniforms) -> bool {
        false
    }
    /// Ob [`Canvas::mirror`] zeichnet (vorab fragen, um die Wellen zu sparen).
    fn can_mirror(&self) -> bool {
        false
    }
    /// Legt Platz für ein Bild wie `like` an; den Inhalt bringt [`Canvas::texture_rows`], auch über mehrere Bilder verteilt.
    /// `normal` ist ein so angelegtes Bild mit den Normalen: dasselbe Raster in beliebiger Auflösung, mehrere Farben können es
    /// sich teilen; ohne gilt das Bild als flach. Flächen ohne Streifen laden `like` sofort.
    fn texture_space(&mut self, like: &Pixels, _normal: Option<TexId>) -> TexId {
        let (w, h) = like.level_size(0);
        self.texture(&like.levels()[0], w, h)
    }
    /// Schreibt einen Streifen in ein Bild aus [`Canvas::texture_space`].
    fn texture_rows(&mut self, _t: TexId, _s: Strip) {}
    /// Lädt Farbe und Normalen gleicher Größe (RGBA8, vormultipliziert) am Stück als ein Bild mit Verkleinerungsstufen, für
    /// [`Canvas::paint`].
    fn texture_pair(&mut self, color: &[u8], normal: Option<&[u8]>, w: u32, h: u32) -> TexId {
        let normal = normal.map(|n| self.texture_whole(n, (w, h), None));
        self.texture_whole(color, (w, h), normal)
    }
    /// Lädt ein Bild mit Verkleinerungsstufen am Stück, sonst wie [`Canvas::texture_space`].
    fn texture_whole(&mut self, rgba: &[u8], (w, h): (u32, u32), normal: Option<TexId>) -> TexId {
        let pixels = Arc::new(Pixels::shrunk(rgba.to_vec(), w, h));
        let t = self.texture_space(&pixels, normal);
        for level in 0..pixels.levels().len() as u32 {
            let strip = Strip {
                pixels: Arc::clone(&pixels),
                level,
                rows: 0..pixels.level_size(level).1,
            };
            self.texture_rows(t, strip);
        }
        t
    }
    /// Ob gemalte Szenen gehen. Das Spiel fragt einmal beim Start und meldet sonst einen Fehler; danach fragen nur die Teile,
    /// die ohne Szene weniger zeichnen.
    fn can_paint(&self) -> bool {
        false
    }
    /// Beginnt die gemalte Szene einer Zelle: Alles Folgende auf derselben Ebene und mit demselben Ausschnitt gehört dazu
    /// (siehe [`Scene`]). `false` = nicht unterstützt.
    fn scene(&mut self, _s: &Scene) -> bool {
        false
    }
    /// Gemaltes Stück in der laufenden Szene, sonst wie [`Canvas::sprite_tf`]; `None` = ohne Bild (Flächen der Szene).
    fn paint(&mut self, _t: Option<TexId>, _src: Rect, _tf: Affine, _p: &Paint) {}
    /// Beleuchtet einfache Sprites und Netze (Papierfiguren, Icons in der Welt) wie gemalte Figuren, solange eine gemalte
    /// Szene läuft; Rechtecke, Formen und Texte bleiben, wie sie sind.
    fn shade(&mut self, _on: bool) {}
    /// Grafikspeicher aller Texturen in Byte (Bilder, Normalen, Verkleinerungsstufen).
    fn memory(&self) -> u64 {
        0
    }
    /// Himmel der laufenden Szene (für Schatten und Fensterlicht); `None` ohne Szene.
    fn sky(&self) -> Option<Sky> {
        None
    }
    /// Punktlicht der laufenden Szene.
    fn lamp(&mut self, _l: &Lamp) {}
    /// Gemaltes Wasser unter der Wasserlinie: spiegelt das bisher Gezeichnete im Strichmuster `strokes`.
    fn water(&mut self, _strokes: TexId) {}
    /// Pixel-Schrift (5×7, nur Großbuchstaben, Ziffern, Satzzeichen); `px` = Zeichenhöhe. Rückfall, wenn die
    /// TTF-Schrift fehlt.
    fn text(&mut self, s: &str, x: f32, y: f32, px: f32, color: [f32; 4]);
    /// Lädt eine TTF-Schrift (z. B. `public/schrift/k3c.ttf`).
    fn font(&mut self, ttf: &[u8]) -> Result<FontId, String>;
    /// Text in der Schrift `font` mit Pixelgröße `px` (gebrochen, auf 1/64 Pixel gequantelt); `(x, y)` ist die linke obere
    /// Ecke der Zeile, die Grundlinie liegt bei `y` + Oberlänge (wie `text/v2`).
    fn text_font(&mut self, font: FontId, s: &str, x: f32, y: f32, px: f32, color: [f32; 4]);
    /// Breite von `s` in Pixeln (Vorschub plus Unterschneidung), im Fenster und headless gleich.
    fn text_width(&self, font: FontId, s: &str, px: f32) -> f32;
    /// Höhe einer Textzeile in Pixeln: Ober- plus Unterlänge der Schrift (wie `HAscent + HDescent` bei `text/v2`).
    /// Standard ohne Schrift-Metrik: die Pixelgröße.
    fn text_height(&self, _font: FontId, px: f32) -> f32 {
        px
    }
}
