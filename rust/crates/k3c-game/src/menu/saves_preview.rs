//! Vorschau des markierten Spielstands in der Spielstand-Auswahl (GS3.8, B-966): die Inseln der Welt nach Etappen, das
//! Schiff an der aktuellen Insel, auf den abgeschlossenen die gemalte Trophäe der Welt (B-1262). Darunter die Abschlusszeile
//! (`done`) und klein „<Tage> Tage · <n> Monarchen“ der zuletzt abgeschlossenen Insel. Ohne Zeiger, ohne Wahl: Auf/Ab der
//! Liste wechselt die Vorschau sofort. Ein nicht ladbarer Stand (keine Route) hat keine; ohne Abschluss keine Trophäen.
//! Die Seite baut die Vorschau nur bei neuer Version oder Sprache (`SavesScreen::fill`), `scenic_saves.rs` zeichnet sie.

use k3c_platform::Canvas;

use super::draw::Painter;
use super::texts::{TextKey, tr1};
use crate::art::{STAND, WorldViews, stamp_on};
use crate::view::session::SaveInfo;

/// Anteil der Fenstergröße, der rechts und unten frei bleibt (TV-Overscan).
pub(super) const SAFE: f64 = 0.05;

/// Eine Insel der Vorschau: abgeschlossen (Trophäe) und/oder Liegeplatz des Schiffs.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct PreviewNode {
    pub done: bool,
    pub ship: bool,
    /// gemalte Trophäe der Welt (nur abgeschlossen; leer: keine)
    pub painted: &'static str,
}

/// Die Vorschau eines Stands: Spalten je Etappe (aufsteigend), Zeilen darunter; `on` = es gibt eine Vorschau.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Preview {
    pub on: bool,
    pub cols: Vec<Vec<PreviewNode>>,
    /// `done`-Zeile der zuletzt abgeschlossenen Insel; leer = keine
    pub line: String,
    /// „<Tage> Tage · <n> Monarchen“ derselben Insel; leer ohne Chronik-Eintrag
    pub numbers: String,
}

/// preview_of baut die Vorschau des Stands `e`; ein nicht ladbarer Stand oder einer ohne Route hat keine.
pub fn preview_of(lang: &str, e: &SaveInfo) -> Preview {
    if !e.loadable || e.route.is_empty() {
        return Preview::default();
    }
    let mut etappen: Vec<i64> = e.route.iter().map(|i| i.etappe).collect();
    etappen.sort_unstable();
    etappen.dedup();
    let cols = etappen
        .iter()
        .map(|et| {
            e.route
                .iter()
                .filter(|i| i.etappe == *et)
                .map(|i| {
                    let done = e.completed.contains(&i.id);
                    PreviewNode {
                        done,
                        ship: !e.island.is_empty() && e.island == i.id,
                        painted: match WorldViews::shared().of(&i.world) {
                            Some(v) if done => &v.trophy,
                            _ => "",
                        },
                    }
                })
                .collect()
        })
        .collect();
    let mut p = Preview {
        on: true,
        cols,
        ..Preview::default()
    };
    if let Some(last) = e.completed.last() {
        p.line = e
            .route
            .iter()
            .find(|i| i.id == *last)
            .map(|i| i.done.clone())
            .unwrap_or_default();
        p.numbers = e
            .chronicle
            .iter()
            .find(|c| c.island == *last)
            .map(|c| {
                let part = |one, many, n: i64| tr1(lang, if n == 1 { one } else { many }, &n.to_string());
                format!(
                    "{} · {}",
                    part(TextKey::SavesDay, TextKey::SavesDays, c.days),
                    part(TextKey::SavesMonarch, TextKey::SavesMonarchs, c.monarchs)
                )
            })
            .unwrap_or_default();
    }
    p
}

impl Painter {
    /// Zeichnet die gemalte Trophäe `id` mit der Standlinie `at`, Höhe `h`; `false`, solange sie fehlt.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn painted_trophy(&self, dst: &mut dyn Canvas, id: &str, at: (f64, f64), h: f64, a: f64) -> bool {
        let Some(lib) = self.lib.as_ref().filter(|_| !id.is_empty()) else {
            return false;
        };
        let mut lib = lib.borrow_mut();
        if !(lib.still_has(id) && lib.still(id, dst)) {
            return false;
        }
        let Some(c) = lib.still_clip(id, STAND) else {
            return false;
        };
        stamp_on(dst, &c, (at.0 as f32, at.1 as f32), h as f32, a as f32);
        true
    }

    /// wrap legt `s` in höchstens `max_lines` Zeilen der Breite `w` bei Schriftgröße `size` (nie kleiner): bricht an
    /// Leerzeichen um, kürzt, was dann noch zu breit ist, mit „...“.
    pub fn wrap(&self, s: &str, w: f64, size: f64, max_lines: usize) -> Vec<String> {
        let mut out = Vec::new();
        let mut rest = s.trim();
        while !rest.is_empty() && out.len() < max_lines {
            if self.measure(rest, size).0 <= w {
                out.push(rest.to_string());
                break;
            }
            let last = out.len() + 1 == max_lines;
            let cut = if last { None } else { self.break_at(rest, w, size) };
            let (head, tail) = match cut {
                Some(i) => (&rest[..i], rest[i..].trim_start()),
                None => (rest, ""),
            };
            out.push(if tail.is_empty() {
                self.ellipsis(head, w, size)
            } else {
                head.to_string()
            });
            rest = tail;
        }
        out
    }

    /// Das letzte Leerzeichen, vor dem der Anfang noch in `w` passt.
    fn break_at(&self, s: &str, w: f64, size: f64) -> Option<usize> {
        s.match_indices(' ')
            .map(|(i, _)| i)
            .rfind(|i| *i > 0 && self.measure(&s[..*i], size).0 <= w)
    }

    /// `s`, hinten so gekürzt und mit „...“ versehen, dass es in `w` passt (passt es schon, unverändert).
    pub(super) fn ellipsis(&self, s: &str, w: f64, size: f64) -> String {
        if self.measure(s, size).0 <= w {
            return s.to_string();
        }
        let mut t: String = s.to_string();
        while t.pop().is_some() {
            let c = format!("{}...", t.trim_end());
            if self.measure(&c, size).0 <= w {
                return c;
            }
        }
        "...".to_string()
    }
}
