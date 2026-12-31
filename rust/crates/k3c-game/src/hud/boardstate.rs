//! Wann die Tafel aufgeht (B-1432): sobald der König vor einem Schild steht, ohne Taste; reitet er weiter, klappt sie zu.
//! Jeder Spieler hat seine eigene. Beim Zuklappen bleibt der letzte Inhalt stehen.

use k3c_sim::state::{Player, World};

use super::boardsheet::{Measure, Sheet, sheet_of};
use super::layout::Rect;
use crate::view::board::{Board, Boards, CLOSING, OPENING, Sign};
use crate::view::frame::{Event, Frame};
use crate::view::simview::SimView;

/// So weit (Units) je Seite gilt die Welt als gesehen, solange noch nichts gezeichnet ist.
const UNSEEN: f64 = 30.0;
/// So lange (Sekunden) gilt ein gebauter Inhalt; was den König selbst angeht (Gold, Tier, Sprache), gilt sofort.
const FRESH: f64 = 0.2;

/// So lange (Sekunden) bleibt sie nach einem Kauf oder einer Auslösung mindestens zu: Dann ist am Bau etwas zu sehen.
const HUSH: f64 = 3.0;
/// So lange nach der letzten Münze gilt ein verschwundener Goldpreis als bezahlt.
const PAYING: f64 = 2.0;
/// Ab diesem Tempo (Units je Sekunde) reitet der König wieder.
const RIDES: f64 = 0.5;
/// Ereignisse, die einen Bau etwas tun lassen.
const HAPPENS: [&str; 5] = ["specialUsed", "mountBought", "mountSwapped", "sphinxRoar", "sunBeam"];

/// Pause nach einem Kauf: seit wann, und ob der König inzwischen weitergeritten ist.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Hush {
    since: f64,
    rode: bool,
}

/// Wofür der Inhalt zuletzt gebaut wurde.
#[derive(Debug, Default, PartialEq)]
struct Asked {
    lang: String,
    gold: i64,
    mount: String,
}

/// Die Tafel eines Spielers.
#[derive(Debug, Default)]
pub struct BoardState {
    /// das Schild, aus dem sie wächst
    pub sign: Option<Sign>,
    /// wo der König hielt, als sie aufging
    pub king: f64,
    pub board: Board,
    /// Aufteilung des Inhalts und ihre Fassung (`flat`); fehlt, sobald sich der Inhalt ändert.
    sheet: Option<(bool, Sheet)>,
    asked: Asked,
    built: f64,
    /// Der Inhalt stimmt noch: Dieser Takt baut ihn nicht neu.
    fresh: bool,
    hush: Option<Hush>,
    /// Zeitpunkt der letzten ausgegebenen Münze
    spent: Option<f64>,
    /// 0 = zu, 1 = offen
    pub open: f64,
    /// geht gerade auf oder steht
    pub wants: bool,
    /// Zeit und Länge des letzten Takts
    clock: f64,
    dt: f64,
    /// Ebene, in der der König steht
    stage: i64,
    /// Teil der Welt, den seine Bildhälfte zuletzt zeigte
    pub(super) span: Option<(f64, f64)>,
    /// Platz der Tafel im Fenster; die Zeile des Tages steht daneben
    pub(super) spot: Option<Rect>,
}

impl BoardState {
    /// Ein Takt: `sign` ist das Schild, das der König gerade liest, `board` baut den Inhalt dazu.
    pub fn step(&mut self, sign: Option<Sign>, board: impl FnOnce(&Sign) -> Option<Board>, dt: f64) {
        self.dt = dt;
        let same = |s: &Sign| self.open <= 0.0 || self.sign.is_some_and(|o| o.id == s.id);
        // Von Schild zu Schild klappt sie erst zu und dann am neuen auf
        let next = sign.filter(same);
        let keeps = self.fresh && self.shows();
        let new = next.filter(|_| !keeps).map(|s| board(&s));
        self.wants = next.is_some() && !matches!(new, Some(None));
        if self.wants {
            self.sign = next;
            if let Some(b) = new.flatten().filter(|b| *b != self.board) {
                (self.board, self.sheet) = (b, None);
            }
            self.open = (self.open + dt / OPENING).min(1.0);
        } else {
            self.open = (self.open - dt / CLOSING).max(0.0);
        }
    }

    /// Stand im Bild, das um `lag` (höchstens 0) hinter dem letzten Takt liegt.
    pub fn at(&self, lag: f64) -> f64 {
        let lag = lag.max(-self.dt);
        let back = if self.wants { lag / OPENING } else { -lag / CLOSING };
        // Eine stehende Tafel bleibt stehen
        if self.wants && self.open >= 1.0 || self.open <= 0.0 {
            return self.open;
        }
        (self.open + back).clamp(0.0, 1.0)
    }

    pub fn shows(&self) -> bool {
        self.open > 0.0
    }

    /// Die Aufteilung in der Fassung `flat`; gerechnet wird nur bei neuem Inhalt.
    pub(super) fn sheet(&mut self, flat: bool, m: Measure) -> &Sheet {
        let old = self.sheet.take().filter(|(f, _)| *f == flat);
        let new = old.unwrap_or_else(|| (flat, sheet_of(&self.board, flat, m)));
        &self.sheet.insert(new).1
    }

    /// Prüft, ob der Inhalt von eben noch gilt.
    fn check(&mut self, lang: &str, p: &Player, clock: f64) {
        let a = &self.asked;
        let same = a.lang == lang && a.gold == p.gold && a.mount == p.mount;
        self.fresh = same && self.shows() && (0.0..FRESH).contains(&(clock - self.built));
        if p.gold < a.gold {
            self.spent = Some(clock);
        }
        if !self.fresh {
            self.built = clock;
        }
        if !same {
            // Nur bei Abweichung: `check` läuft in jedem Takt, auch ohne Tafel
            let a = &mut self.asked;
            lang.clone_into(&mut a.lang);
            a.mount.clone_from(&p.mount);
            a.gold = p.gold;
        }
    }

    /// Liest die Welt: Welches Schild liest `p`, und was steht auf der Tafel?
    pub fn listen(
        &mut self,
        lang: &str,
        (w, p): (&World, &Player),
        (stage, clock): (i64, f64),
        (from, view): (&dyn Boards, &dyn SimView),
    ) {
        let dt = (clock - self.clock).clamp(0.0, 0.1);
        self.clock = clock;
        if self.stage != stage {
            (self.stage, self.open, self.span, self.hush) = (stage, 0.0, None, None);
        }
        let seen = self.span.unwrap_or((p.x - UNSEEN, p.x + UNSEEN));
        // Auch unterwegs fragen: Dann merkt die Pause, dass er weiterreitet
        let hushed = self.hushed(p, clock);
        let sign = from.read(w, p, seen, view).filter(|_| !hushed);
        from.shown(p.index, sign);
        if !self.shows() {
            self.king = p.x;
        }
        self.check(lang, p, clock);
        let before = self.owed();
        self.step(sign, |s| from.board(lang, w, s.id, p, view), dt);
        let paid = before.is_some_and(|(id, n)| match self.owed() {
            Some((now, left)) => now == id && n > 0 && (left == 0 || left > n),
            None => false,
        });
        if paid && self.spent.is_some_and(|t| clock - t <= PAYING) {
            self.hush = Some(Hush {
                since: clock,
                rode: false,
            });
        }
    }

    /// Welches Schild noch wie viel Gold verlangt. Ist alles bezahlt, steht dort 0, im Laden der Preis des nächsten Stücks.
    fn owed(&self) -> Option<(i64, i64)> {
        let sign = self.sign.filter(|_| self.wants)?;
        let gold = self.board.next.price.iter().find(|p| p.res == "gold");
        let left = gold.map_or(0, |p| {
            // „bezahlt/Preis“ oder nur der Preis
            let (paid, all) = p.text.split_once('/').unwrap_or(("0", &p.text));
            let n = |s: &str| s.parse::<i64>().unwrap_or(0);
            n(all) - n(paid)
        });
        Some((sign.id, left))
    }

    /// Hört, was in der Stufe `stage` geschieht: Was der König `monarch` auslöst oder was an seinem Bau geschieht, will er sehen.
    pub fn hear(&mut self, f: &Frame, stage: i64, monarch: i64) {
        let at = self.sign.filter(|_| self.shows()).map(|s| s.at);
        let mine = |e: &Event| {
            let num = |key: &str| e.data.get(key).and_then(serde_json::Value::as_f64);
            let here = num("x").zip(at).is_some_and(|(x, at)| (x - at).abs() < 0.1);
            HAPPENS.contains(&e.type_()) && (here || num("player") == Some(monarch as f64))
        };
        if f.events_of(stage).any(mine) {
            self.hush = Some(Hush {
                since: f.clock,
                rode: false,
            });
        }
    }

    /// Ruht die Tafel? Nur, bis der König nach der Pause wieder anhält.
    fn hushed(&mut self, p: &Player, clock: f64) -> bool {
        if let Some(h) = &mut self.hush {
            h.rode |= p.vx.abs() >= RIDES;
            if h.rode && !(0.0..HUSH).contains(&(clock - h.since)) {
                self.hush = None;
            }
        }
        self.hush.is_some()
    }
}

#[cfg(test)]
#[path = "boardstate_tests.rs"]
mod boardstate_tests;
