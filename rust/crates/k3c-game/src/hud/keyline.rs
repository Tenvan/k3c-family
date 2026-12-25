//! Bedienhinweis mit Tasten (B-911, Port von `native/k3c-game/hud/keyline.go`): eine Zeile aus Text und Glyphen, gebaut aus
//! der Vorlage eines Textes („{move} wählen · {ok} bestätigen“) und den Tasten des Eingabe-Profils: `new_key_line(tmpl,
//! &[arg(name, glyphs)])`. Skill-Seite und Seekarte zeichnen ihren Hinweis damit (`plaque.rs`, `drawskillpick.rs`).
//! Gebaut wird nur bei Änderung, gemessen einmal bei `LINE_REF`; je Bild rechnet die Zeile nur um.

use super::glyphs::Glyph;
use crate::art::Font;

/// LINE_SEGS: Teile je Zeile höchstens (Text und Glyphen im Wechsel).
pub const LINE_SEGS: usize = 10;
/// LINE_REF: Schriftgröße, bei der die Teile gemessen sind.
pub const LINE_REF: f64 = 64.0;

/// LineSeg ist ein Teil der Zeile: `g.key` "" = Text `g.label`, sonst die Glyph; tw und th sind Breite und Höhe von
/// `g.label` bei `LINE_REF`.
#[derive(Clone, Debug, Default)]
pub struct LineSeg {
    pub g: Glyph,
    pub tw: f64,
    pub th: f64,
}

/// KeyLine ist ein Bedienhinweis: n Teile (`segs`) und derselbe Hinweis als Text. n 0 = nur Text.
/// Abweichung von Go: `segs` ist ein `Vec` (höchstens `LINE_SEGS`) statt eines Arrays.
#[derive(Clone, Debug, Default)]
pub struct KeyLine {
    pub segs: Vec<LineSeg>,
    pub n: usize,
    pub plain: String,
    measured: bool,
}

/// LineArg ist der Wert eines Platzhalters der Vorlage: Glyphen und Text (key "") in Reihenfolge.
#[derive(Clone, Debug)]
pub struct LineArg {
    pub name: String,
    pub parts: Vec<Glyph>,
}

/// arg benennt den Platzhalter name mit den Teilen parts.
pub fn arg(name: &str, parts: Vec<Glyph>) -> LineArg {
    LineArg {
        name: name.to_string(),
        parts,
    }
}

/// text_part ist ein Text-Teil ohne Bild.
pub fn text_part(s: &str) -> Glyph {
    Glyph {
        label: s.to_string(),
        ..Glyph::default()
    }
}

/// new_key_line zerlegt die Vorlage tmpl an ihren Platzhaltern `{name}` in Text und die Teile aus args; ein unbekannter
/// Platzhalter bleibt als Text stehen. Mehr als `LINE_SEGS` Teile: nur Text.
pub fn new_key_line(tmpl: &str, args: &[LineArg]) -> KeyLine {
    let mut l = KeyLine::default();
    let mut plain = String::new();
    let mut tmpl = tmpl;
    while !tmpl.is_empty() {
        let (Some(i), Some(j)) = (tmpl.find('{'), tmpl.find('}')) else {
            l.add(&mut plain, text_part(tmpl));
            break;
        };
        if j < i {
            l.add(&mut plain, text_part(tmpl));
            break;
        }
        l.add(&mut plain, text_part(&tmpl[..i]));
        let name = &tmpl[i + 1..j];
        match args.iter().find(|a| a.name == name) {
            None => l.add(&mut plain, text_part(&tmpl[i..=j])),
            Some(a) => {
                for g in &a.parts {
                    l.add(&mut plain, g.clone());
                }
            }
        }
        tmpl = &tmpl[j + 1..];
    }
    l.plain = plain;
    if l.n > LINE_SEGS {
        l.n = 0;
    }
    l
}

impl KeyLine {
    /// add hängt den Teil g an: Text ohne Ränder (den Abstand setzt die Zeile), Text nach Text wächst zusammen.
    fn add(&mut self, plain: &mut String, mut g: Glyph) {
        plain.push_str(&g.label);
        if g.key.is_empty() {
            g.label = g.label.trim().to_string();
            if g.label.is_empty() {
                return;
            }
            if self.n > 0 && self.n <= LINE_SEGS && self.segs[self.n - 1].g.key.is_empty() {
                let last = &mut self.segs[self.n - 1].g.label;
                last.push(' ');
                last.push_str(&g.label);
                return;
            }
        }
        if self.n < LINE_SEGS {
            self.segs.push(LineSeg {
                g,
                ..LineSeg::default()
            });
        }
        self.n += 1;
    }

    /// measure misst die Teile einmal bei `LINE_REF`.
    pub fn measure(&mut self, f: &Font) {
        if self.measured {
            return;
        }
        for s in self.segs.iter_mut().take(self.n) {
            (s.tw, s.th) = f.measure(&s.g.label, LINE_REF);
        }
        self.measured = true;
    }

    /// text_width ist die Breite des Text-Teils i bei Schriftgröße size. Die Debug-Schrift hat eine feste Größe, ihre
    /// Maße gelten unverändert.
    pub fn text_width(&self, i: usize, f: &Font, size: f64) -> f64 {
        self.segs[i].tw * if f.fallback { 1.0 } else { size / LINE_REF }
    }
}
