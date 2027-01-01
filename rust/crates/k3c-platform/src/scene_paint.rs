//! Gemalte Stücke einer Szene: Art, Zeichnung samt Stoff in Spielerfarbe und die fertige Instanz für den Puffer.

use super::{Rgb, row};
use crate::{Affine, Rect};

/// Größe einer gemalten Instanz in Byte (28 × f32).
pub(crate) const PAINT_BYTES: usize = 112;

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
    /// Stoff in Spielerfarbe (nur [`Art::Body`]).
    pub cloth: Cloth,
}

/// Stoff in Spielerfarbe: Seine Maske liegt in der Deckkraft der Normalen, die Farbe kommt erst beim Zeichnen dazu.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub enum Cloth {
    /// Das Bild hat keine Maske.
    #[default]
    None,
    /// Der Stoff bleibt, wie er gemalt ist.
    Plain,
    /// Der Stoff in dieser Farbe.
    Dyed(Rgb),
}

impl Cloth {
    /// Farbe und Art für den Shader (`faerbe` in `paint.wgsl`).
    fn row(self) -> [f32; 4] {
        match self {
            Cloth::None => [0.0; 4],
            Cloth::Plain => [0.0, 0.0, 0.0, 1.0],
            Cloth::Dyed(c) => row(c, 2.0),
        }
    }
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
            cloth: Cloth::None,
        }
    }
}

/// Gemalte Instanz, fertig für den Puffer (`struct In` in `paint.wgsl`).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct PaintInst {
    pub rows: [[f32; 4]; 7],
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
                p.cloth.row(),
            ],
            covers: p.cover > 0.0,
        }
    }
}
