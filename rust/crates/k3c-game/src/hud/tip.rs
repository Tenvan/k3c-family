//! Die eine Hinweiszeile des knappen Modus: Aktions-Hinweis („Bergmann ausbilden“) oder Hinweis der ersten Nacht. Es gibt
//! nur einen Platz, unten über dem Fluss: Der alte Hinweis geht ganz weg, bevor der neue kommt. Hier steht, was wann zu
//! sehen ist; gezeichnet wird in `drawtip.rs`.

use super::fade::Fade;
use super::glyphs::{Glyph, glyph_of};
use super::hints::{GuideHint, GuideIcon, GuideId, HintKind, guide_image};
use super::state::put;

/// So lange steht ein Hinweis der ersten Nacht, auch wenn noch nichts getan ist.
pub const GUIDE_SECONDS: f64 = 8.0;
/// Ein Wechsel blendet den alten Hinweis so viel schneller aus.
const SWAP: f64 = 1.5;

/// Woher der gezeigte Hinweis kommt.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
enum Source {
    #[default]
    None,
    Action(HintKind),
    Guide(GuideId, i64),
}

/// Was gerade zu sagen wäre: Aktions-Hinweis und Anleitung mit ihren Texten ("" = keiner), dazu das Eingabe-Profil.
#[derive(Clone, Copy, Debug, Default)]
pub struct Wish<'a> {
    pub action: (HintKind, &'a str),
    pub guide: (GuideHint, &'a str),
    pub profile: &'a str,
}

/// Tip ist die Hinweiszeile eines Spielers.
#[derive(Debug, Default)]
pub struct Tip {
    pub text: String,
    pub fade: Fade,
    /// Taste davor, dazu Eingabe-Profil und Sprache
    pub key: Glyph,
    key_of: [String; 2],
    /// Bild davor (Anleitung)
    pub icon: GuideIcon,
    from: Source,
    /// laufende Anleitung und ihre Restzeit
    guide: (GuideId, i64),
    left: f64,
}

impl Tip {
    pub fn step(&mut self, lang: &str, w: &Wish, dt: f64) {
        let g = (w.guide.0.id, w.guide.0.target);
        if g != self.guide {
            self.guide = g;
            self.left = GUIDE_SECONDS;
        }
        // Der Aktions-Hinweis geht vor
        let (from, text) = if !w.action.1.is_empty() {
            (Source::Action(w.action.0), w.action.1)
        } else if g.0 != GuideId::None && self.left > 0.0 {
            (Source::Guide(g.0, g.1), w.guide.1)
        } else {
            (Source::None, "")
        };
        if text.is_empty() {
            self.fade.step(false, dt);
            return;
        }
        let same = from == self.from && text == self.text;
        if !same && !self.fade.gone() {
            self.fade.step(false, SWAP * dt);
            return;
        }
        put(&mut self.text, text);
        self.from = from;
        self.lead(lang, w.profile);
        self.fade.step(true, dt);
        if matches!(from, Source::Guide(..)) {
            self.left -= dt;
        }
    }

    /// Taste oder Bild vor dem Text: eine Taste nur, wo man zahlt.
    fn lead(&mut self, lang: &str, profile: &str) {
        self.icon = GuideIcon::None;
        let pays = match self.from {
            Source::Action(k) => k != HintKind::Lair,
            Source::Guide(id, _) => {
                self.icon = guide_image(id, true);
                false
            }
            Source::None => false,
        };
        if !pays {
            self.key = Glyph::default();
            self.key_of = Default::default();
        } else if self.key_of != [profile, lang] {
            self.key = glyph_of(lang, "confirm", profile);
            self.key_of = [profile, lang].map(String::from);
        }
    }
}

#[cfg(test)]
#[path = "tip_tests.rs"]
mod tip_tests;
