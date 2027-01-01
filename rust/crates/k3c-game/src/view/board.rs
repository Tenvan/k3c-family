//! Die Tafel am Schild (B-1432): was auf ihr steht und wer das weiß. `props` kennt Gebäude, Schilder und Texte und füllt sie
//! (`Boards`), `hud` klappt sie auf und zeichnet sie; `game` verbindet beide. Ein anderer Inhalt braucht nur ein anderes
//! `Board` (B-1433: `Steed` am Gatter der Reittiere).

use std::cell::Cell;
use std::rc::Rc;

use k3c_sim::state::{Player, World};

use super::MAX_PLAYERS;
use super::simview::SimView;

/// So lange (Sekunden) klappt die Tafel auf und zu.
pub const OPENING: f64 = 0.43;
pub const CLOSING: f64 = 0.37;

/// Ein Schild: das Gebäude, zu dem es gehört, und sein eigener Ort.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Sign {
    pub id: i64,
    /// Ort des Schilds
    pub x: f64,
    /// Ort des Gebäudes
    pub at: f64,
    /// Höhe seiner Spitze über dem Boden in Units: Dort wächst der Mast heraus.
    pub top: f64,
}

/// Welches Schild jeder Monarch gerade liest. Das HUD meldet es je Bild (`Boards::shown`), alle anderen lesen hier.
#[derive(Clone, Debug, Default)]
pub struct Readings(Rc<Cell<[Option<Sign>; MAX_PLAYERS]>>);

impl Readings {
    pub fn set(&self, monarch: i64, sign: Option<Sign>) {
        let mut all = self.0.get();
        if let Some(slot) = usize::try_from(monarch).ok().and_then(|i| all.get_mut(i)) {
            *slot = sign;
        }
        self.0.set(all);
    }

    /// Das Schild des Königs mit diesem `Player::index`, nicht seinem Platz in `World::players`.
    pub fn of(&self, monarch: i64) -> Option<Sign> {
        self.0.get().get(usize::try_from(monarch).ok()?).copied().flatten()
    }
}

/// Ein Posten des Preises.
#[derive(Clone, Debug, PartialEq)]
pub struct Price {
    /// Rohstoff (`wood`, `stone` …) oder `gold`
    pub res: &'static str,
    /// „75“, bei angezahltem Gold „2/6“
    pub text: String,
    /// Reicht nicht: Die Zahl steht in Rot.
    pub lacks: bool,
}

/// Rechte Hälfte: was man hier als Nächstes bekommt.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Next {
    pub title: String,
    /// Bild: Blatt `gruppe/id` und Bewegung; leer = keins
    pub picture: (String, &'static str),
    pub effect: String,
    pub price: Vec<Price>,
    /// Was außer dem Preis noch fehlt, in Rot
    pub note: String,
}

/// Ein Wert des Reittiers als Balken, 0 bis 1.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Gauge {
    pub label: String,
    pub value: f64,
    /// Der Wert des eigenen Tiers: Dort sitzt das Hufeisen.
    pub own: f64,
}

/// Was die Tafel über ein Reittier sagt; `Board::purpose` nennt seine Fähigkeit, `Board::next` nur Preis und was fehlt.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Steed {
    /// Bild: Blatt `gruppe/id` und Bewegung
    pub picture: (String, &'static str),
    pub gauges: [Gauge; 2],
    /// Was das Hufeisen heißt: „dein Pferd“
    pub legend: String,
    /// „Gehört dir“; leer, solange er es kaufen kann
    pub owned: String,
    /// Tafel aus Eisenlatten statt aus Tuch
    pub iron: bool,
}

/// Inhalt der Tafel.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Board {
    pub title: String,
    pub level: String,
    /// erreichte und mögliche Stufen, als Zinnen; (0, 0) = ohne Stufen
    pub steps: (i64, i64),
    pub purpose: String,
    pub next: Next,
    /// am Gatter: das Reittier; dann bleiben Stufe und nächste Stufe leer
    pub steed: Option<Steed>,
}

/// Wer die Schilder kennt.
pub trait Boards {
    /// Das Schild, das der König `p` gerade liest; `seen` ist der Teil der Welt, den seine Bildhälfte zeigt.
    fn read(&self, w: &World, p: &Player, seen: (f64, f64), view: &dyn SimView) -> Option<Sign>;
    /// Was auf der Tafel zum Schild `id` steht.
    fn board(&self, lang: &str, w: &World, id: i64, p: &Player, view: &dyn SimView) -> Option<Board>;
    /// Was der Monarch gerade wirklich liest; nach einem Kauf nichts, bis er wieder anhält.
    fn shown(&self, _monarch: i64, _sign: Option<Sign>) {}
}

/// Eine Welt ohne Schilder.
pub struct NoBoards;

impl Boards for NoBoards {
    fn read(&self, _: &World, _: &Player, _: (f64, f64), _: &dyn SimView) -> Option<Sign> {
        None
    }
    fn board(&self, _: &str, _: &World, _: i64, _: &Player, _: &dyn SimView) -> Option<Board> {
        None
    }
}
