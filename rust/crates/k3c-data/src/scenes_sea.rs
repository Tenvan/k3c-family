//! data/painted-scenes/sea-chart.json: die gemalte Seekarte „Lebendes Meer“ (B-1382, NW8.3). Maße in Bildpunkten bei
//! 1080p, Erklärung im Feld `notes` der Datei. Die Formeln dazu rechnet das Spiel (`hud/seachart_layout.rs`).

use std::collections::BTreeMap;
use std::sync::OnceLock;

use serde::Deserialize;

use crate::scenes::{file, load};
use crate::{Fehler, Source};

/// Datei der Seekarte (ohne Endung).
pub const SEA_CHART: &str = "sea-chart";

/// Die Anordnung der Seekarte.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct SeaChart {
    #[serde(default, rename = "notes")]
    _notes: Vec<String>,
    pub formats: Formats,
    pub frame: ChartFrame,
    pub background: Background,
    pub layout: Layout,
    pub load: LoadRule,
    pub split: SplitRule,
    pub camera: CameraRule,
    pub more: More,
    /// Welt → Insel-ID → Inselbild
    pub islands: BTreeMap<String, BTreeMap<String, String>>,
    /// Welt → Inselbilder für nicht genannte Inseln, reihum
    pub fallback: BTreeMap<String, Vec<String>>,
    /// Inselbild → [Uferradius x, Uferradius y, Gipfelhöhe]
    pub radius: BTreeMap<String, [f64; 3]>,
    pub marks: Marks,
    pub name: NameRule,
    pub route: RouteRule,
    pub route_look: RouteLook,
    pub ship: ShipRule,
    pub wake: Wake,
    pub voyage: VoyageRule,
}

/// Bildformate: `wide` ist das ganze Bild. Eine Bildhälfte nutzt es auch, ihre Lage steht in [`SplitRule`].
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Formats {
    pub wide: Format,
}

/// Was in einem Format fest im Bild steht.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Format {
    pub size: [f64; 2],
    pub sky: String,
    pub light: String,
    pub sun: [f64; 2],
    pub title: Plate,
    pub notice: Plate,
    pub footer: Footer,
    pub compass: Badge,
}

/// Schild mit Text: Stück, Mitte, Schriftgröße.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Plate {
    pub clip: String,
    pub at: [f64; 2],
    pub text: f64,
}

/// Fußzeile; `cells`: Mitte der drei Bedienhinweise relativ zur Mitte.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Footer {
    pub clip: String,
    pub at: [f64; 2],
    pub text: f64,
    pub cells: [f64; 3],
}

/// Rahmen: Ecken mit Kantenlänge `corner`, Leisten oben, unten, links, rechts.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChartFrame {
    pub corners: [String; 4],
    pub corner: f64,
    pub wide: [String; 4],
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Background {
    pub horizon: f64,
    pub sea: Strip,
    pub coast: Strip,
    pub sun_track: SunTrack,
    pub clouds: Vec<Cloud>,
    pub cloud_shadow: Shadow,
    pub glint: Glint,
}

/// Waagerecht nahtlose Schicht; `scroll` = Anteil der Kamerafahrt.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Strip {
    pub piece: String,
    pub width: f64,
    pub scroll: f64,
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SunTrack {
    pub fps: f64,
    pub alpha: f64,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Cloud {
    pub clip: String,
    pub y: f64,
    pub scale: f64,
    pub scroll: f64,
    pub speed: f64,
    pub phase: f64,
    pub period: f64,
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Shadow {
    pub offset: [f64; 2],
    pub alpha: f64,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Glint {
    pub tile: [f64; 2],
    pub scroll: f64,
    pub bands: Vec<GlintBand>,
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct GlintBand {
    pub y: [f64; 2],
    pub scale: f64,
    pub alpha: f64,
}

/// Regel der Plätze: Spalten zu höchstens `per_column` Inseln, Muster reihum.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Layout {
    pub per_column: usize,
    pub edge: f64,
    pub reach: f64,
    pub advance: Advance,
    pub columns: Vec<Column>,
}

/// Abstand zur Spalte davor nach Belegung beider Spalten.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Advance {
    pub single: f64,
    pub mixed: f64,
    pub pair: f64,
}

/// Muster einer Spalte: je [x-Versatz, y, Größe].
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Column {
    pub shift: f64,
    pub single: [f64; 3],
    pub upper: [f64; 3],
    pub lower: [f64; 3],
}

/// Ab welchem Abstand zum Schiff die Bilder der Karte laden.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct LoadRule {
    pub near: f64,
}

/// Lage der Karte in einer Bildhälfte (Streifen über die ganze Breite).
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SplitRule {
    pub aspect: f64,
    pub top: f64,
    pub height: f64,
    pub title: f64,
    pub text: f64,
    pub squash: f64,
}

/// Feder der Kamera.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct CameraRule {
    pub seconds: f64,
    pub accel: f64,
    pub step: f64,
    pub open_hold: f64,
}

/// Zeichen am Bildrand, wenn dort noch Inseln liegen.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct More {
    pub at: f64,
    pub y: f64,
    pub alpha: f64,
    pub pulse: MorePulse,
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct MorePulse {
    pub seconds: f64,
    #[serde(rename = "move")]
    pub travel: f64,
}

/// Zeichen an einer Insel; Abstände bei Größe 1.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Marks {
    pub ring: Ring,
    pub banner: Badge,
    pub seal: Badge,
    pub fog: Vec<Fog>,
    pub locked_tint: [f64; 3],
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Ring {
    pub radius: [f64; 2],
    pub grow: f64,
    pub offset: [f64; 2],
    pub pointer: f64,
    pub chosen: f64,
}

/// Stück an einem festen Ort: Banner, Siegel, Kompass.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Badge {
    pub at: [f64; 2],
    pub scale: f64,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Fog {
    pub clip: String,
    pub offset: [f64; 2],
    pub scale: f64,
    pub alpha: f64,
    pub drift: f64,
}

/// Name unter der Insel.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct NameRule {
    pub below: f64,
    pub gap: f64,
    pub text: f64,
    pub pointed: f64,
    pub normal: f64,
    pub locked_alpha: f64,
    pub slices: [f64; 3],
    pub max_width: f64,
}

/// Form des Wegs zwischen Nachbarspalten.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct RouteRule {
    pub rim: [f64; 2],
    pub flat: f64,
    pub turn: f64,
    pub pull: f64,
    pub bend: f64,
    pub bend_max: f64,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RouteLook {
    pub spacing: f64,
    pub sailed: Dots,
    pub open: Dots,
    pub locked: Dots,
    pub depth: [f64; 2],
    pub pulse: RoutePulse,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Dots {
    pub clip: String,
    pub alpha: f64,
    pub scale: f64,
}

#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RoutePulse {
    pub length: f64,
    pub speed: f64,
    pub boost: f64,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ShipRule {
    pub scale: f64,
    /// Umriss um den Fußpunkt: links, oben, rechts, unten
    pub size: [f64; 4],
    /// Liegeplätze neben der Insel; es gilt der erste freie
    pub berths: Vec<[f64; 2]>,
    pub directions: Vec<String>,
    pub bob: f64,
}

/// Kielwasser.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Wake {
    pub count: usize,
    pub life: f64,
    pub spread: f64,
    pub scale: f64,
    pub alpha: f64,
}

/// Bühne der Fahrt.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct VoyageRule {
    pub length: f64,
    pub seconds: f64,
    pub start: f64,
    pub end: f64,
    pub rim: f64,
    pub dip: f64,
    pub pull: f64,
    pub fade: f64,
}

impl SeaChart {
    /// Was die Formeln voraussetzen: Muster für ein oder zwei Inseln je Spalte, eine Feder mit Zeit und Takt, ein Liegeplatz.
    fn check(&self) -> Result<(), &'static str> {
        if self.layout.columns.is_empty() || !(1..=2).contains(&self.layout.per_column) {
            return Err("layout: columns darf nicht leer sein, perColumn ist 1 oder 2");
        }
        let c = self.camera;
        if c.seconds <= 0.0 || c.step <= 0.0 || c.accel <= 0.0 {
            return Err("camera: seconds, step und accel müssen größer 0 sein");
        }
        if self.ship.berths.is_empty() {
            return Err("ship: berths darf nicht leer sein");
        }
        Ok(())
    }
}

/// `sea_chart_from` liest und prüft die Anordnung aus der Quelle.
pub fn sea_chart_from(source: &Source) -> Result<SeaChart, Fehler> {
    let chart: SeaChart = load(source, SEA_CHART)?;
    let path = file(SEA_CHART);
    chart
        .check()
        .map_err(|e| Fehler::Pruefung(format!("data/{path}: {e}")))?;
    Ok(chart)
}

/// Die Anordnung aus der Quelle des Programms, einmal gelesen.
pub fn sea_chart() -> Result<&'static SeaChart, &'static Fehler> {
    static CACHE: OnceLock<Result<SeaChart, Fehler>> = OnceLock::new();
    CACHE.get_or_init(|| sea_chart_from(&Source::from_env())).as_ref()
}

#[cfg(test)]
#[path = "scenes_sea_tests.rs"]
mod scenes_sea_tests;
