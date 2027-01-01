//! Gemalte Blätter der Anzeige (`anzeige/…`, Maler in `tools/paint/assets/hud`) und wie sie aufgelegt werden: um den
//! Fußpunkt gedreht und gestreckt, als Streifen mit festen Enden oder als Füllung eines Balkens. Fehlt ein Blatt, bleibt
//! die Stelle leer oder zeigt das alte Zeichen.

use k3c_platform::{Affine, Canvas, Rect as PRect};
use k3c_sim::skills::SLOTS;

use super::Hud;
use super::data::purse_max_gold;
use super::fade::Sign;
use super::paint::Z_CONTENT;
use super::radar_draw::RadarArt;
use super::state::SeatState;
use crate::art::{Clip, STILL};

/// Halbe Breite der Rinne im Blatt des Balkens und halbe Breite der Tastenkappe, dazu das feste Ende je Seite (in
/// Einheiten des Blatts).
pub(super) const BAR_CUT: (f64, f64) = (190.0, 14.0);
pub(super) const CAP_CUT: (f64, f64) = (40.0, 16.0);

/// Runde Controller-Tasten aus `anzeige/taste` und `anzeige/taste-pad` (L447): Glyphe, Blatt, Bewegung.
const ROUND_KEYS: [(&str, &str, &str); 10] = [
    ("pad:A", "anzeige/taste", "a"),
    ("pad:UP", "anzeige/taste", "oben"),
    ("pad:X", "anzeige/taste-pad", "x"),
    ("pad:Y", "anzeige/taste-pad", "y"),
    ("pad:B", "anzeige/taste-pad", "b"),
    ("pad:MENU", "anzeige/taste-pad", "menue"),
    ("pad:RS", "anzeige/taste-pad", "rs"),
    ("pad:DOWN", "anzeige/taste-pad", "unten"),
    ("pad:LEFT", "anzeige/taste-pad", "links"),
    ("pad:RIGHT", "anzeige/taste-pad", "rechts"),
];

/// Die Blätter eines Zeichendurchlaufs (`None`: nicht gemalt).
#[derive(Clone, Copy, Debug, Default)]
pub(super) struct LeanArt {
    pub purse: Option<Clip>,
    /// Höhe der Öffnung über dem Fuß des Beutels in Einheiten (negativ = oben)
    pub mouth: f64,
    pub coin: Option<Clip>,
    pub spark: Option<Clip>,
    pub sign: Option<Clip>,
    pub moon: Option<Clip>,
    pub eye: Option<Clip>,
    pub medals: [Option<Clip>; SLOTS],
    pub ring: Option<Clip>,
    pub hand: Option<Clip>,
    pub bar: Option<Clip>,
    pub boss: Option<Clip>,
    pub loss: Option<Clip>,
    pub travel: Option<Clip>,
    /// runde Tasten in der Reihenfolge von `ROUND_KEYS`
    pub keys: [Option<Clip>; ROUND_KEYS.len()],
    pub key_cap: Option<Clip>,
    pub radar: RadarArt,
}

/// Lage eines Blatts: Fußpunkt, Pixel je Einheit, Streckung, Drehung und Deckkraft.
#[derive(Clone, Copy, Debug)]
pub(super) struct Lay {
    pub x: f64,
    pub y: f64,
    pub k: f64,
    pub stretch: (f64, f64),
    pub turn: f64,
    pub alpha: f64,
}

impl Lay {
    pub fn at(x: f64, y: f64, k: f64, alpha: f64) -> Lay {
        Lay {
            x,
            y,
            k,
            stretch: (1.0, 1.0),
            turn: 0.0,
            alpha,
        }
    }
}

/// Füllung des Beutels für `shown` Münzen; „14/100“ nennt, wie viel hineinpasst, sonst gilt der Grundwert der Daten.
pub(super) fn purse_level(shown: i64, gold_s: &str) -> &'static str {
    let most = gold_s.split_once('/').and_then(|(_, m)| m.parse::<i64>().ok());
    let share = shown as f64 / most.unwrap_or_else(purse_max_gold).max(1) as f64;
    match share {
        s if s <= 0.0 => "leer",
        s if s < 0.34 => "wenig",
        s if s < 0.67 => "halb",
        s if s < 1.0 => "viel",
        _ => "prall",
    }
}

fn sign_name(s: Sign) -> Option<&'static str> {
    Some(match s {
        Sign::None => return None,
        Sign::Day => "tag",
        Sign::Dusk => "abend",
        Sign::Night => "nacht",
        Sign::Wave => "welle",
        Sign::Forest => "wald",
        Sign::Cave => "hoehle",
        Sign::Mine => "mine",
        Sign::Iron => "eisen",
        Sign::Crystal => "kristall",
        Sign::Eyes => "augen",
    })
}

impl Hud {
    /// Sucht die Blätter für den Zustand `st`; vor dem Ausleihen der Bibliothek für die Schrift.
    pub(super) fn find_lean_art(&self, st: &SeatState) -> LeanArt {
        let lib = self.lib.as_ref().and_then(|l| l.try_borrow().ok());
        let Some(p) = lib.as_ref().and_then(|l| l.painted.as_ref()) else {
            return LeanArt::default();
        };
        let get = |id: &str, anim: &str| p.clip(id, anim).copied();
        let (l, bag) = (&st.lean, "anzeige/beutel");
        let level = purse_level(l.coins.shown(), &st.gold_s);
        LeanArt {
            purse: get(bag, level),
            mouth: p.point(bag, level, "mund", 0).map_or(-48.0, |m| m[1]),
            coin: get("anzeige/muenze", "dreht"),
            spark: get("anzeige/funke", STILL),
            sign: sign_name(l.day.sign).and_then(|s| get("anzeige/zeichen", s)),
            moon: get("anzeige/zeichen", "nacht"),
            eye: get("anzeige/auge", "auf"),
            medals: std::array::from_fn(|i| {
                let m = &l.medals.list[i];
                m.used().then(|| get("anzeige/medaillon", &m.skill)).flatten()
            }),
            ring: get("anzeige/medaillon", "kranz"),
            hand: get("anzeige/medaillon", "zeiger"),
            bar: get("anzeige/balken", "rahmen"),
            boss: get("anzeige/balken", "boss"),
            loss: get("anzeige/balken", "verlust"),
            travel: get("anzeige/balken", "reise"),
            keys: ROUND_KEYS.map(|(_, id, anim)| get(id, anim)),
            key_cap: get("anzeige/taste", "kappe"),
            radar: RadarArt::find(p),
        }
    }
}

impl LeanArt {
    /// Die gemalte runde Taste zur Glyphe `key` (`pad:X`); `None`: Kappe oder Zeichen.
    pub(super) fn round_key(&self, key: &str) -> Option<Clip> {
        let i = ROUND_KEYS.iter().position(|(k, ..)| *k == key)?;
        self.keys.get(i).copied().flatten()
    }
}

fn tint(a: f64) -> [f32; 4] {
    [1.0, 1.0, 1.0, a.clamp(0.0, 1.0) as f32]
}

/// Legt Bild `i` des Blatts auf.
pub(super) fn lay(dst: &mut dyn Canvas, c: &Clip, i: i64, at: Lay) {
    if at.alpha <= 0.0 || at.k <= 0.0 || c.density <= 0.0 {
        return;
    }
    let s = at.k / f64::from(c.density);
    let mut g = Affine::IDENTITY;
    g.translate(-c.foot.0, -c.foot.1)
        .scale((s * at.stretch.0) as f32, (s * at.stretch.1) as f32)
        .rotate(at.turn as f32)
        .translate(at.x as f32, at.y as f32);
    dst.layer(Z_CONTENT);
    dst.sprite_tf(c.tex, c.src(i), g, tint(at.alpha));
}

/// Legt ein Blatt so auf, dass seine Kanten bei ±`half` Einheiten auf `x.0` und `x.1` liegen: Die Enden (`cap` Einheiten
/// und was darüber hinausragt) behalten ihre Form, nur die Mitte streckt sich. `y` ist die Höhe des Fußpunkts.
pub(super) fn strip(dst: &mut dyn Canvas, c: &Clip, x: (f64, f64), y: f64, k: f64, cut: (f64, f64), a: f64) {
    if a <= 0.0 || k <= 0.0 || c.density <= 0.0 {
        return;
    }
    let (d, (half, cap)) = (f64::from(c.density), cut);
    let (s, fx, w) = (k / d, f64::from(c.foot.0), f64::from(c.w));
    let (l, r) = (fx - (half - cap) * d, fx + (half - cap) * d);
    let (x0, x1) = (x.0 + cap * k, x.1 - cap * k);
    let parts = [(0.0, l, x0 - l * s, x0), (l, r, x0, x1), (r, w, x1, x1 + (w - r) * s)];
    let top = (y - f64::from(c.foot.1) * s) as f32;
    dst.layer(Z_CONTENT);
    for (from, to, left, right) in parts.into_iter().filter(|p| p.1 > p.0 && p.3 > p.2) {
        dst.sprite(
            c.tex,
            PRect::new(from as f32, 0.0, (to - from) as f32, c.h),
            PRect::new(left as f32, top, (right - left) as f32, (f64::from(c.h) * s) as f32),
            tint(a),
        );
    }
}

/// Zeigt vom Blatt einer Füllung den Anteil `share.0`..`share.1`; ganz läge es zwischen `x.0` und `x.1`.
pub(super) fn fill(dst: &mut dyn Canvas, c: &Clip, x: (f64, f64), y: f64, k: f64, share: (f64, f64), a: f64) {
    let (from, to) = (share.0.clamp(0.0, 1.0), share.1.clamp(0.0, 1.0));
    if a <= 0.0 || to <= from || c.density <= 0.0 {
        return;
    }
    let (w, wide, s) = (f64::from(c.w), x.1 - x.0, k / f64::from(c.density));
    dst.layer(Z_CONTENT);
    dst.sprite(
        c.tex,
        PRect::new((from * w) as f32, 0.0, ((to - from) * w) as f32, c.h),
        PRect::new(
            (x.0 + from * wide) as f32,
            (y - f64::from(c.foot.1) * s) as f32,
            ((to - from) * wide) as f32,
            (f64::from(c.h) * s) as f32,
        ),
        tint(a),
    );
}

#[cfg(test)]
#[path = "leanart_tests.rs"]
mod leanart_tests;
