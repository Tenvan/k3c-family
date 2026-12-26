//! Gemalte Lade- und Weltbilder (B-1383): `data/paper.json › gemalteWeltbilder` ordnet je Welt das große Bild, die Karte
//! der Weltauswahl und die Trophäe zu, je Tiefe (`ebenen`) ein Ladebild. Ein großes Bild hat drei Lagen mit dem Fußpunkt
//! in der Bildmitte und 45,3 Punkten je Unit (1:1 bei 1920×1080); es deckt jede Fläche und zeigt sonst den mittleren
//! Ausschnitt. Die Lagen verschieben sich langsam gegeneinander. Ohne Lichtshader.

use std::collections::BTreeMap;
use std::sync::OnceLock;

use k3c_platform::{Affine, Canvas, Rect};
use serde::Deserialize;

use super::{Clip, Library};

/// Die Welt, deren Bilder als Ersatz gelten.
pub const STANDARD_WORLD: &str = "standard";
/// Fläche, die ein großes Bild bei 1:1 füllt.
pub const DESIGN: (f32, f32) = (1920.0, 1080.0);
/// Lagen von hinten nach vorn mit ihrem größten Versatz in Bildpunkten.
pub const LAYERS: [(&str, f32); 3] = [("hinten", 8.0), ("mitte", 16.0), ("vorn", 32.0)];
/// Bewegung der ruhenden Einzelbilder: Trophäe und Karte der Weltauswahl.
pub const STAND: &str = "stand";
/// Sekunden für einmal hin und zurück.
const SWAY: f64 = 24.0;
/// Halbe Breite des Balkenblatts, halbe Breite seiner Rinne und das feste Ende je Seite in Bildpunkten des Blatts.
const BAR_END: f32 = 90.0;
const BAR_RIM: f32 = 62.0;

/// Die gemalten Bilder einer Welt als `gruppe/id`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[serde(default)]
pub struct View {
    #[serde(rename = "bild")]
    pub big: String,
    #[serde(rename = "karte")]
    pub card: String,
    #[serde(rename = "trophaee")]
    pub trophy: String,
}

/// Zuordnung Welt bzw. Ebene → gemaltes Bild.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[serde(default)]
pub struct WorldViews {
    #[serde(rename = "welten")]
    pub worlds: BTreeMap<String, View>,
    #[serde(rename = "ebenen")]
    pub levels: BTreeMap<String, String>,
}

impl WorldViews {
    /// Liest den Abschnitt `gemalteWeltbilder` aus dem Inhalt von paper.json.
    pub fn parse(raw: &[u8]) -> Result<WorldViews, String> {
        #[derive(Deserialize)]
        struct P {
            #[serde(default, rename = "gemalteWeltbilder")]
            views: WorldViews,
        }
        let p: P = serde_json::from_slice(raw).map_err(|e| format!("paper.json › gemalteWeltbilder: {e}"))?;
        Ok(p.views)
    }

    /// Liest die Zuordnung aus data/paper.json.
    pub fn read() -> Result<WorldViews, String> {
        Self::parse(&super::datafile::read("paper.json")?)
    }

    /// Die Zuordnung aus data/paper.json, einmal gelesen; ein Fehler steht im Log und liefert eine leere (alter Weg).
    pub fn shared() -> &'static WorldViews {
        static VIEWS: OnceLock<WorldViews> = OnceLock::new();
        VIEWS.get_or_init(|| {
            Self::read().unwrap_or_else(|e| {
                k3c_platform::log::error("❌ Gemalte Weltbilder nicht lesbar", &[("err", &e)]);
                WorldViews::default()
            })
        })
    }

    /// Die Bilder der Welt, ersatzweise die der Standard-Welt.
    pub fn of(&self, world: &str) -> Option<&View> {
        self.worlds.get(world).or_else(|| self.worlds.get(STANDARD_WORLD))
    }

    /// Das Ladebild: das der Tiefe, an der Oberfläche das der Welt (`""` ohne Zuordnung).
    pub fn loading(&self, level: &str, world: &str) -> &str {
        match self.levels.get(level) {
            Some(id) => id,
            None => self.of(world).map_or("", |v| v.big.as_str()),
        }
    }
}

/// Versatz einer Lage mit größtem Ausschlag `most` zur Zeit `t` in Sekunden.
#[allow(clippy::cast_possible_truncation)]
pub fn shift(t: f64, most: f32) -> f32 {
    most * (t / SWAY * std::f64::consts::TAU).sin() as f32
}

/// Ziel eines Lagen-Blatts in `area`, um `dx` Bildpunkte verschoben: 1:1 bei 1920×1080, sonst deckend skaliert.
pub fn place(c: &Clip, area: Rect, dx: f32) -> Rect {
    let k = (area.w / DESIGN.0).max(area.h / DESIGN.1);
    let x = area.x + area.w / 2.0 + (dx - c.foot.0) * k;
    let y = area.y + area.h / 2.0 - c.foot.1 * k;
    Rect::new(x, y, c.w * k, c.h * k)
}

/// Zeichnet das geladene Bild `id` in `area`; `false`, solange eine Lage fehlt (dann nichts).
pub fn draw_view(dst: &mut dyn Canvas, lib: &Library, id: &str, area: Rect, t: f64, alpha: f32) -> bool {
    let layers = LAYERS.map(|(anim, most)| lib.still_clip(id, anim).map(|c| (c, most)));
    if layers.iter().any(Option::is_none) {
        return false;
    }
    // Beschnitten wird am Ausschnitt des Blatts, nicht mit `Canvas::clip`: Beschnittenes läge über allem Unbeschnittenen
    for (c, most) in layers.into_iter().flatten() {
        if let Some((src, to)) = crop(c.src(0), place(&c, area, shift(t, most)), area) {
            dst.sprite(c.tex, src, to, [1.0, 1.0, 1.0, alpha]);
        }
    }
    true
}

/// Der Teil von `to` innerhalb von `area` mit dem passenden Stück von `src`; `None`, wenn nichts bleibt.
pub fn crop(src: Rect, to: Rect, area: Rect) -> Option<(Rect, Rect)> {
    let (left, top) = (to.x.max(area.x), to.y.max(area.y));
    let w = (to.x + to.w).min(area.x + area.w) - left;
    let h = (to.y + to.h).min(area.y + area.h) - top;
    if w <= 0.0 || h <= 0.0 {
        return None;
    }
    let (kx, ky) = (src.w / to.w, src.h / to.h);
    let from = Rect::new(src.x + (left - to.x) * kx, src.y + (top - to.y) * ky, w * kx, h * ky);
    Some((from, Rect::new(left, top, w, h)))
}

/// Legt ein ruhendes Bild der Höhe `h` mit seinem Fußpunkt auf `at` (Trophäen).
pub fn stamp_on(dst: &mut dyn Canvas, c: &Clip, at: (f32, f32), h: f32, alpha: f32) {
    let s = h / c.h.max(1.0);
    let mut g = Affine::IDENTITY;
    g.translate(-c.foot.0, -c.foot.1).scale(s, s).translate(at.0, at.1);
    dst.sprite_tf(c.tex, c.src(0), g, [1.0, 1.0, 1.0, alpha]);
}

/// Der gemalte Ladebalken um `at`, `w` breit, gefüllt bis `share`: Die Enden des Rahmens (`anzeige/balken`) behalten
/// ihre Form, nur die Mitte streckt sich. `k` = Bildpunkte je Punkt des Blatts.
pub fn draw_bar(dst: &mut dyn Canvas, frame: &Clip, fill: &Clip, at: (f32, f32), w: f32, k: f32, share: f32) {
    let (left, top) = (at.0 - w / 2.0, at.1 - frame.foot.1 * k);
    let (end, mid) = (BAR_END * k, frame.w - 2.0 * BAR_END);
    let parts = [
        (0.0, BAR_END, left, end),
        (BAR_END, mid, left + end, w - 2.0 * end),
        (frame.w - BAR_END, BAR_END, left + w - end, end),
    ];
    for (from, wide, x, to) in parts {
        let src = Rect::new(from, 0.0, wide, frame.h);
        dst.sprite(frame.tex, src, Rect::new(x, top, to, frame.h * k), [1.0; 4]);
    }
    let share = share.clamp(0.0, 1.0);
    if share <= 0.0 {
        return;
    }
    let channel = w - 2.0 * BAR_RIM * k;
    let dest = Rect::new(left + BAR_RIM * k, at.1 - fill.foot.1 * k, share * channel, fill.h * k);
    dst.sprite(fill.tex, Rect::new(0.0, 0.0, share * fill.w, fill.h), dest, [1.0; 4]);
}
