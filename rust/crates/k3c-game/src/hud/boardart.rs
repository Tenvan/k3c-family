//! Gemalte Teile der Tafel (`anzeige/tafel`, Maler in `tools/paint/assets/signs`): Tuch, Querholz, Mast, Zinnen und Zweig,
//! dazu die Bilder des Inhalts.

use super::Hud;
use super::boardplace::size;
use super::values::RESOURCE_ORDER;
use crate::art::{Clip, Painted};
use crate::view::board::Board;

const SHEET: &str = "anzeige/tafel";
/// Dieselben Teile aus Eisen für die Gatter im Eisenstollen (B-1433).
const IRON: &str = "anzeige/tafel-eisen";
/// Gemalte Rohstoffe in der Reihenfolge von `RESOURCE_ORDER`.
const GOODS: [&str; RESOURCE_ORDER.len()] = ["holz", "stein", "kupfer", "eisen", "kristall"];
const REACHED: [&str; 5] = ["zinne-1", "zinne-2", "zinne-3", "zinne-4", "zinne-5"];

/// Gemalte Breite (Punkte) von Querholz und Rolle und von allen breiten Teilen aus Eisen (`BREIT` in `signs/plates.ts`).
const WOOD_WIDE: f64 = 928.0;
const IRON_WIDE: f64 = 464.0;

/// Ein breites Teil und für welche Breite der Tafel es gemalt ist; gezeichnet wird es mit gedehnter Mitte.
#[derive(Clone, Copy, Debug)]
pub(super) struct Wide {
    pub clip: Clip,
    pub made: f64,
}

/// Die Teile eines Zeichendurchlaufs (`None`: nicht gemalt).
#[derive(Clone, Copy, Debug, Default)]
pub(super) struct BoardArt {
    pub cloth: Option<Wide>,
    pub pole: Option<Wide>,
    pub finial: Option<Clip>,
    pub loop_: Option<Clip>,
    pub roll: Option<Wide>,
    pub mast: Option<Clip>,
    pub sleeve: Option<Clip>,
    pub twig: Option<Clip>,
    pub reached: [Option<Clip>; 5],
    pub ahead: Option<Clip>,
    pub goods: [Option<Clip>; RESOURCE_ORDER.len()],
    pub coin: Option<Clip>,
    pub picture: Option<Clip>,
    /// Balken: Rinne, matter Riemen und was darüber hinausgeht; darauf das Hufeisen
    pub trough: Option<Clip>,
    pub strap: Option<Clip>,
    pub shine: Option<Clip>,
    pub shoe: Option<Clip>,
}

impl BoardArt {
    fn find(p: &Painted, b: &Board, flat: bool) -> BoardArt {
        let iron = b.steed.as_ref().is_some_and(|s| s.iron);
        let get = |anim: &str| {
            let own = p.clip(IRON, anim).filter(|_| iron);
            own.or_else(|| p.clip(SHEET, anim)).copied()
        };
        let wide = |anim: &str, made: f64| {
            let own = p.clip(IRON, anim).filter(|_| iron).map(|c| (c, IRON_WIDE));
            let (clip, made) = own.or_else(|| p.clip(SHEET, anim).map(|c| (c, made)))?;
            Some(Wide { clip: *clip, made })
        };
        let cloth_only = |anim: &str| get(anim).filter(|_| !iron);
        let picture = b.steed.as_ref().map_or(&b.next.picture, |s| &s.picture);
        let of = |whole, half| get(if flat { half } else { whole });
        BoardArt {
            cloth: wide(if flat { "tuch-flach" } else { "tuch" }, size(flat).0),
            pole: wide("holz", WOOD_WIDE),
            finial: cloth_only("knauf"),
            loop_: cloth_only("schlinge"),
            roll: wide("rolle", WOOD_WIDE),
            mast: get("mast"),
            sleeve: get("huelse"),
            twig: of("zweig", "zweig-flach"),
            reached: REACHED.map(get),
            ahead: get("zinne-leer"),
            goods: GOODS.map(|g| p.clip("anzeige/vorrat", g).copied()),
            coin: p.clip("anzeige/muenze", "dreht").copied(),
            picture: p.clip(&picture.0, picture.1).copied(),
            trough: get("rinne"),
            strap: get("riemen"),
            shine: get("riemen-hell"),
            shoe: get("hufeisen"),
        }
    }

    /// Bild des Postens `res`.
    pub fn of(&self, res: &str) -> Option<Clip> {
        match RESOURCE_ORDER.iter().position(|r| *r == res) {
            Some(i) => self.goods[i],
            None => self.coin,
        }
    }
}

impl Hud {
    /// Sucht die Teile der Tafel `b`; vor dem Ausleihen der Bibliothek für die Schrift.
    pub(super) fn find_board_art(&self, b: &Board) -> BoardArt {
        let lib = self.lib.as_ref().and_then(|l| l.try_borrow().ok());
        let art = lib.as_ref().and_then(|l| l.painted.as_ref());
        art.map_or(BoardArt::default(), |p| BoardArt::find(p, b, self.cells > 1))
    }
}
