//! Gemalte Szene (Entscheidung 015): Werte einer Zelle für die Shader unter `backend/scene`, gemalte Stücke, Punktlichter.
//!
//! [`crate::Canvas::scene`] beginnt die Szene einer Zelle. Alles, was danach auf derselben Ebene und mit demselben Ausschnitt
//! gezeichnet wird, landet in einer Zwischenfläche mit Überstrahlung; am Ende legt das Backend Leuchten und Farbstimmung
//! darüber und bringt die Zelle auf das Fenster. Maße des Vorbilds: Gehlinie y = 626, Bildmitte x = 960, 45,3 Punkte je Unit.

use crate::{Affine, Rect};

/// Farbreihen je Szene und Farben je Reihe (Reihenfolge der Reihen: `scene.wgsl`, `WOLKE` … `VORN`).
pub const RAMPS: usize = 16;
pub const RAMP_LEN: usize = 6;
/// Stellen der Walddichte über die Breite der Zelle.
pub const FIELD: usize = 32;
/// Höchstzahl der Laubvorhänge je Zelle.
pub const CURTAINS: usize = 8;
/// Stützstellen der angehobenen Wasserlinie je Zelle, 1/[`SURGE_STEPS`] der Zelle auseinander.
pub const SURGE: usize = 40;
pub const SURGE_STEPS: f32 = 36.0;
/// Zeilen (vec4) der Szene im Uniform-Puffer: einzelne, Himmel, Wald, Helle, Vorhang, Reihen, Hochwasser.
const SINGLE_ROWS: usize = 19;
pub(crate) const SCENE_ROWS: usize = SINGLE_ROWS + 4 * 8 + RAMPS * RAMP_LEN + SURGE / 4;
/// Größe einer Szene im GPU-Puffer in Byte.
pub(crate) const SCENE_BYTES: usize = SCENE_ROWS * 16;
/// Größe einer gemalten Instanz in Byte (24 × f32).
pub(crate) const PAINT_BYTES: usize = 96;
/// Größe eines Punktlichts in Byte.
pub(crate) const LAMP_BYTES: usize = 32;

pub type Rgb = [f32; 3];

/// Sonne oder Mond in Punkten des Vorbilds.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Source {
    pub x: f32,
    pub y: f32,
    pub r: f32,
    /// Stärke des hellen Kerns um die Scheibe.
    pub core: f32,
    pub color: Rgb,
    pub halo: Rgb,
    pub halo_r: f32,
    /// 1 = der Himmel malt die Scheibe selbst (Sonne), 0 = ein eigenes Bild liegt darüber (Mond).
    pub disc: f32,
    /// Höhe über dem Horizont, 0 … 1 (1 = Mittag).
    pub height: f32,
    /// Wie viel sie scheint: 0 unter dem Horizont, 1 frei am Himmel.
    pub strength: f32,
    /// Wie viel ihre Lage zählt (Lichtseite von Fels und Stämmen, Strahlen): 0, wo die nächste Quelle übernimmt, sonst 1.
    pub side: f32,
}

/// Laubvorhang: An `x` (Vorbild) entscheidet die Höhe, ob ein Strahl durchkommt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Curtain {
    pub x: f32,
    pub strength: f32,
    pub depth: f32,
    pub pattern: f32,
}

/// Farben und Stärken einer Tageszeit (`data/painted/<ebene>.json`), fertig gemischt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Tones {
    pub sky: [(Rgb, f32); 8],
    pub haze: Rgb,
    pub haze_light: Rgb,
    pub fog: f32,
    pub above: Rgb,
    pub below: Rgb,
    pub key: Rgb,
    pub key_k: f32,
    pub rim_k: f32,
    pub figure_saturation: f32,
    pub ray: Rgb,
    pub ray_k: f32,
    pub glint: Rgb,
    pub valley_k: f32,
    pub water: Rgb,
    pub water_k: f32,
    pub saturation: f32,
    pub contrast: f32,
    pub vignette: f32,
    pub ramps: [[Rgb; RAMP_LEN]; RAMPS],
}

impl Tones {
    /// Mittleres Licht auf einer Fläche ohne Normalen (Netze, `Canvas::shade`).
    pub fn flat(&self) -> Rgb {
        [0, 1, 2].map(|i| 0.55 * self.above[i] + 0.45 * self.below[i] + 0.22 * self.key[i] * self.key_k)
    }
}

/// Wasser vor der Bühne; die Vorgabe ist die Strömung im Wald.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Flow {
    /// 0 = Strömung, 1 = fast ein Spiegel.
    pub calm: f32,
    /// Stärke der vereinzelten Glanzstriche und der Glanzbahn unter der Quelle.
    pub sparkle: f32,
    pub path: f32,
    /// Tropfen, die Ringe ziehen, und Durchsicht auf den Grund (0 … 1); beide nur mit `calm` über 0.
    pub rings: f32,
    pub clear: f32,
}

impl Default for Flow {
    fn default() -> Self {
        Self {
            calm: 0.0,
            sparkle: 1.0,
            path: 1.0,
            rings: 0.0,
            clear: 0.0,
        }
    }
}

/// Hochwasser: Um so viele Punkte des Vorbilds steht die Wasserlinie über dem Bett, an [`SURGE`] Stellen ab `x`. Die Stellen
/// stehen fest in der Welt wie die der Walddichte. Alles 0 = der Fluss bleibt im Bett, sein Bild ändert sich um keinen Punkt.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Surge {
    pub x: f32,
    pub lift: [f32; SURGE],
}

impl Default for Surge {
    fn default() -> Self {
        Self {
            x: 0.0,
            lift: [0.0; SURGE],
        }
    }
}

/// Alles, was die Shader über eine Zelle wissen müssen.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Scene {
    /// Zelle in logischen Pixeln.
    pub rect: Rect,
    /// Gehlinie (y) und Mitte (x) der Zelle in logischen Pixeln.
    pub ground: f32,
    pub center: f32,
    /// Logische Pixel je Punkt des Vorbilds (1 = 45,3 Pixel je Unit).
    pub scale: f32,
    /// Spielzeit in Sekunden und Welt-x der Bildmitte in Punkten des Vorbilds.
    pub time: f32,
    pub world_x: f32,
    pub night: f32,
    pub source: Source,
    pub tones: Tones,
    /// Abblenden nach Schwarz (0 … 1) und Tönung über alles mit Anteil.
    pub fade: f32,
    pub tint: (Rgb, f32),
    pub flow: Flow,
    pub surge: Surge,
    /// Walddichte und Licht im Waldgrund an [`FIELD`] Stellen ab `field_x` (Vorbild), je 1/30 der Zelle auseinander. Die
    /// Stellen stehen fest in der Welt, sonst flimmert der Waldrand bei jeder Kamerafahrt.
    pub field_x: f32,
    pub forest: [f32; FIELD],
    pub glow: [f32; FIELD],
    /// Schleier an denselben Stellen: wie viel Waldgrund und Strahlen wirken, am Waldrand weich auslaufend, unter Tage 1.
    pub veil: [f32; FIELD],
    pub curtains: [Curtain; CURTAINS],
}

const fn row(c: Rgb, w: f32) -> [f32; 4] {
    [c[0], c[1], c[2], w]
}

impl Scene {
    /// Zeilen in der Reihenfolge von `struct Scene` in `scene.wgsl`; `target` = Größe der Zwischenfläche in Pixeln,
    /// `width` = logische Breite der Zeichenfläche.
    pub(crate) fn rows(&self, target: (f32, f32), width: f32) -> [[f32; 4]; SCENE_ROWS] {
        let (s, t, r) = (&self.source, &self.tones, &self.rect);
        let k = (target.0 / width, target.1 / crate::LOGICAL.1);
        let single: [[f32; 4]; SINGLE_ROWS] = [
            [r.x, r.y, r.w, r.h],
            [self.ground, self.center, self.scale, self.time],
            [target.0, target.1, k.0, k.1],
            [self.world_x, self.night, s.height, s.strength],
            [s.x, s.y, s.r, s.core],
            row(s.color, s.halo_r),
            row(s.halo, s.disc),
            row(t.haze, t.fog),
            row(t.haze_light, self.field_x),
            row(t.above, t.key_k),
            row(t.below, t.rim_k),
            row(t.key, t.figure_saturation),
            row(t.ray, t.ray_k),
            row(t.glint, t.valley_k),
            row(t.water, t.water_k),
            [t.saturation, t.contrast, t.vignette, self.fade],
            row(self.tint.0, self.tint.1),
            [
                self.flow.calm,
                0.34 * self.flow.sparkle,
                s.strength * self.flow.path,
                s.side,
            ],
            [
                self.flow.rings,
                self.flow.clear,
                self.surge.x,
                self.surge.lift.iter().copied().fold(0.0, f32::max),
            ],
        ];
        let mut out = [[0.0; 4]; SCENE_ROWS];
        let mut at = 0;
        let mut put = |v: [f32; 4]| {
            out[at] = v;
            at += 1;
        };
        single.into_iter().for_each(&mut put);
        t.sky.iter().for_each(|(c, l)| put(row(*c, *l)));
        for field in [&self.forest, &self.glow] {
            field.as_chunks::<4>().0.iter().for_each(|c| put(*c));
        }
        self.curtains
            .iter()
            .for_each(|c| put([c.x, c.strength, c.depth, c.pattern]));
        // Der Schleier steht im vierten Wert der ersten Farben, der sonst frei ist
        let veil = self.veil.iter().copied().chain(std::iter::repeat(0.0));
        t.ramps.iter().flatten().zip(veil).for_each(|(c, v)| put(row(*c, v)));
        self.surge.lift.as_chunks::<4>().0.iter().for_each(|c| put(*c));
        out
    }
}

impl Scene {
    /// Der Himmel dieser Szene.
    pub(crate) fn sky(&self) -> Sky {
        Sky {
            x: self.source.x,
            strength: self.source.strength,
            height: self.source.height,
            side: self.source.side,
            night: self.night,
        }
    }
}

/// Was Figuren und Bauten vom Himmel ihrer Szene wissen müssen.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Sky {
    /// x der Quelle (Vorbild), ihre Stärke und Höhe 0 … 1.
    pub x: f32,
    pub strength: f32,
    pub height: f32,
    /// Wie viel ihre Lage zählt ([`Source::side`]).
    pub side: f32,
    /// 0 = Tag, 1 = Nacht.
    pub night: f32,
}

/// Art eines gemalten Stücks; die Zahl ist die Konstante `ART` in `paint.wgsl`.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[repr(u8)]
pub enum Art {
    Sky = 0,
    Far = 1,
    Cloud = 2,
    Fog = 3,
    Depths = 4,
    Trunk = 5,
    Leaf = 6,
    Grass = 7,
    Bank = 8,
    Body = 9,
    Color = 10,
    Front = 11,
    Rays = 12,
    Shadow = 13,
}

impl Art {
    pub const ALL: [Art; 14] = [
        Art::Sky,
        Art::Far,
        Art::Cloud,
        Art::Fog,
        Art::Depths,
        Art::Trunk,
        Art::Leaf,
        Art::Grass,
        Art::Bank,
        Art::Body,
        Art::Color,
        Art::Front,
        Art::Rays,
        Art::Shadow,
    ];
}

/// Zeichnung eines gemalten Stücks: Lage kommt aus Bildausschnitt und Matrix wie bei [`crate::Canvas::sprite_tf`].
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Paint {
    pub art: Art,
    /// Farbreihe (nur [`Art::Far`] und [`Art::Leaf`]).
    pub ramp: u32,
    /// Dunst bzw. Tiefe im Wald (0 … 1); bei [`Art::Color`] 1 = Licht addieren.
    pub haze: f32,
    pub light: f32,
    pub alpha: f32,
    /// Tönung (nur [`Art::Body`] und [`Art::Color`]).
    pub tint: Rgb,
    /// Verdeckung für die Strahlen (0 = wirft keinen Schatten in die Luft).
    pub cover: f32,
    /// Eigene Stärke: Lichtkante der Stämme, Strahlen im Laub, Bahnen über das Tal.
    pub strength: f32,
    /// Fußpunkt (y des Vorbilds) und Stärke der Bodenfarbe am Fuß.
    pub foot: (f32, f32),
}

impl Paint {
    pub const fn new(art: Art) -> Self {
        Self {
            art,
            ramp: 0,
            haze: 0.0,
            light: 1.0,
            alpha: 1.0,
            tint: [1.0; 3],
            cover: 0.0,
            strength: 1.0,
            foot: (0.0, 0.0),
        }
    }
}

/// Gemalte Instanz, fertig für den Puffer (`struct In` in `paint.wgsl`).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct PaintInst {
    pub rows: [[f32; 4]; 6],
    /// Ob das Stück in die Karte der Verdeckung gehört.
    pub covers: bool,
}

impl PaintInst {
    pub(crate) fn new(src: Rect, size: (f32, f32), tf: Affine, p: &Paint) -> Self {
        let (w, h) = size;
        Self {
            rows: [
                [tf.a * src.w, tf.b * src.h, tf.c * src.w, tf.d * src.h],
                [tf.tx, tf.ty, 0.0, 0.0],
                row(p.tint, 1.0),
                [src.x / w, src.y / h, src.w / w, src.h / h],
                [p.ramp as f32, p.haze, p.light, p.alpha],
                [p.cover, p.strength, p.foot.0, p.foot.1],
            ],
            covers: p.cover > 0.0,
        }
    }
}

/// Punktlicht: Lagerfeuer, Fackel, Portal, Zauber. Lage und Reichweite in logischen Pixeln.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Lamp {
    pub x: f32,
    pub y: f32,
    pub r: f32,
    pub k: f32,
    pub color: Rgb,
}

impl Lamp {
    pub(crate) fn rows(&self) -> [[f32; 4]; 2] {
        [[self.x, self.y, self.r, self.k], row(self.color, 0.0)]
    }
}

/// Schreibt Zeilen als Bytes ans Ende von `out`.
pub(crate) fn put_rows(out: &mut Vec<u8>, rows: &[[f32; 4]]) {
    out.extend(rows.iter().flatten().flat_map(|v| v.to_ne_bytes()));
}

#[cfg(test)]
#[path = "scene_tests.rs"]
mod tests;
