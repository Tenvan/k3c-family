//! Port von `native/k3c-game/hud/seekarte.go`: Seekarte am Hafen (B-962): Solange der Wechselpunkt der Insel offen ist
//! (`World::island_switch`), zeigt jede Zelle die Etappen der Welt untereinander, die Inseln als Knoten (abgeschlossen,
//! Ziel, gesperrt). Der Cursor je Spieler blättert die Ziele (Links/Rechts), Bestätigen sendet die Wahl an die
//! Simulation (`Session::choose_island`); die gewählte Insel (`SwitchState::choice`) gilt für alle und ist in jeder Zelle
//! markiert. Das HUD rechnet keine Regel: Ziele, Wahl und Abgeschlossene kommen aus dem Zustand, die Etappen aus
//! `Frame::route`. Reine Logik ohne Zeichnen.
//!
//! Abweichung von Go: `SeaShown::route` merkt den Zeiger auf den ersten Eintrag der Route und ihre Länge als
//! `(usize, usize)` (`as_ptr`), verglichen wie in Go (keine tiefe Gleichheit, kein `unsafe`).

use super::drawsea::SeaSizes;
use super::glyphs::glyph_of;
use super::keyline::{KeyLine, arg, new_key_line};
use super::seekarte_look::{SeaLook, look_of};
use super::skilltext::move_arg;
use super::texts::{tf, tr};
use crate::view::frame::RouteIsland;
use crate::view::input::Action;
use k3c_sim::island::chronicle::ChronicleEntry;
use k3c_sim::state::SwitchState;

/// SeaKind ist der Zustand eines Knotens der Seekarte.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum SeaKind {
    /// noch nicht anfahrbar
    #[default]
    Locked,
    /// abgeschlossen
    Done,
    /// wählbares Ziel
    Target,
}

/// SeaNode ist eine Insel der Karte: `chosen` = gewähltes Ziel (für alle), `cursor` = Cursor dieses Spielers auf einem Ziel
/// oder einer gesperrten Insel, `current` = die Insel, an der das Schiff liegt. `look` ist ihr Aussehen im Diorama
/// (`seekarte_look.rs`).
#[derive(Clone, Debug, Default, PartialEq)]
pub struct SeaNode {
    pub id: String,
    pub name: String,
    pub kind: SeaKind,
    pub chosen: bool,
    pub cursor: bool,
    pub current: bool,
    pub look: SeaLook,
    /// der Zeiger dieses Spielers steht auf dieser abgeschlossenen Insel (GS3.8): zeigt das Andenken
    pub pointed: bool,
    /// erste `done`-Zeile der abgeschlossenen Insel (GS3.8); leer = keine
    pub done_line: String,
    /// „<Tage> Tage · <n> Monarchen“ aus der Chronik (GS3.8); leer ohne Eintrag
    pub numbers: String,
}

/// SeaRow ist eine Etappe mit ihren Inseln in Listenreihenfolge.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct SeaRow {
    pub etappe: i64,
    pub title: String,
    pub nodes: Vec<SeaNode>,
}

/// SeaShown ist der Stand, aus dem Zeilen und Texte zuletzt gebaut wurden; nur bei Änderung wird neu gebaut.
#[derive(Clone, Debug, Default)]
pub struct SeaShown {
    pub set: bool,
    pub lang: String,
    pub profile: String,
    pub choice: String,
    pub missing: bool,
    /// Zeiger auf den ersten Eintrag der Route und ihre Länge (local hält sie je Spiel stabil)
    pub route: (usize, usize),
    pub targets: Vec<String>,
    pub done_id: Vec<String>,
    pub chronicle: Vec<ChronicleEntry>,
}

/// SeaView ist die Seekarte eines Spielers. `offered`: der Wechselpunkt ist offen und es gibt Ziele. `open`: die Karte
/// ist zu sehen; mit `manual` (native Regeln, B-1381) nur, nachdem der Spieler sie verlangt hat (`asked`). `ids` sind die Ziele
/// in Reihenfolge der Simulation, `cursor` ihr Index; `choice` ist die zuletzt gelesene Wahl (ändert sie sich, springt
/// der Cursor darauf). Texte, Zeilen und Messungen (`sizes` bei Skalierung `sizes_k`) gelten, bis sich `shown` ändert.
/// `hold`: der Spieler hat am Steg bestätigt und hält A noch; bis zum Loslassen bleibt seine Eingabe verbraucht
/// (`seekarte_input.rs`).
#[derive(Clone, Debug, Default)]
pub struct SeaView {
    pub open: bool,
    pub offered: bool,
    pub manual: bool,
    pub asked: bool,
    pub hold: bool,
    /// B-1434: Takte, die der laufende Druck am Schiff schon dauert (0 = keiner); trennt Tippen und Halten
    pub press: u32,
    pub ids: Vec<String>,
    /// Zeiger-Reihe (GS3.8): zuerst die Ziele (`ids`), mit `manual` dann die gesperrten Inseln (nur zum Ansehen: Die Kamera
    /// folgt dem Zeiger, B-1382/AC-01), zuletzt die abgeschlossenen, je von links nach rechts. `cursor` zeigt in diese Reihe,
    /// bestätigt wird nur ein Ziel
    pub ring: Vec<String>,
    pub cursor: usize,
    pub choice: String,
    pub rows: Vec<SeaRow>,
    pub title: String,
    pub hint: String,
    /// Bedienhinweis mit Tasten-Icons (`keyline.rs`); `hint` ist derselbe als Text
    pub line: KeyLine,
    pub shown: SeaShown,
    pub sizes: SeaSizes,
    pub sizes_k: f64,
    pub fallback: Vec<RouteIsland>,
}

/// SeaResult ist das Ergebnis eines Eingabeschritts: `moved` = Cursor bewegt, `pick` = Insel-ID der bestätigten Wahl.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct SeaResult {
    pub moved: bool,
    pub pick: String,
    /// Bestätigen auf einer abgeschlossenen (GS3.8) oder gesperrten Insel: gilt als abgelehnt, die Eingabe hat Feedback
    pub denied: bool,
}

impl SeaView {
    /// refresh liest die Karte aus dem Wechselzustand `sw` und der Welt `route`; ohne offenen Wechselpunkt (`sw` None)
    /// schließt sie. Neu gebaut wird nur bei Änderung von Sprache, Profil, Route, Zielen, Wahl oder Abgeschlossenen;
    /// sonst setzt es nur den Cursor (keine Allokation je Frame).
    pub fn refresh(&mut self, lang: &str, profile: &str, sw: Option<&SwitchState>, route: &[RouteIsland]) {
        self.refresh_with(lang, profile, sw, route, &[]);
    }

    /// refresh_with wie `refresh`, mit der Chronik der abgeschlossenen Inseln (`Frame::chronicle`, GS3.8): Tage und
    /// Monarchen unter dem Andenken, auf dem der Zeiger steht.
    pub fn refresh_with(
        &mut self,
        lang: &str,
        profile: &str,
        sw: Option<&SwitchState>,
        route: &[RouteIsland],
        chronicle: &[ChronicleEntry],
    ) {
        let Some(sw) = sw.filter(|s| s.open && !s.targets.is_empty()) else {
            self.close();
            return;
        };
        self.offered = true;
        self.manual = sw.manual;
        self.open = !sw.manual || self.asked;
        let mut fallback = std::mem::take(&mut self.fallback);
        let mut route = route;
        if route.is_empty() {
            // ohne Welt-Angaben nur die Ziele
            fallback.clear();
            fallback.extend(sw.targets.iter().map(|t| RouteIsland {
                id: t.id.clone(),
                name: t.name.clone(),
                etappe: t.etappe,
                ..RouteIsland::default()
            }));
            route = &fallback;
        }
        if self.same(lang, profile, sw, route, chronicle) {
            if self.choice != sw.choice {
                self.choice.clone_from(&sw.choice);
            }
        } else {
            self.remember(lang, profile, sw, route, chronicle);
            self.ids.clear();
            self.ids.extend(sw.targets.iter().map(|t| t.id.clone()));
            self.build(lang, sw, route, chronicle);
            if self.choice != sw.choice || self.cursor >= self.ring.len() {
                self.choice.clone_from(&sw.choice);
                // ohne Wahl (zurückgenommen) bleibt der Zeiger stehen
                let old = if self.cursor < self.ring.len() { self.cursor } else { 0 };
                self.cursor = self.ids.iter().position(|i| *i == sw.choice).unwrap_or(old);
            }
            self.line = sea_line(lang, profile, self.ring.len() > 1, sw.manual);
            self.title = tr(lang, "sea.title").to_string();
            if sw.missing {
                self.title = format!("{} · {}", self.title, tr(lang, "sea.missing"));
            }
            self.hint.clone_from(&self.line.plain);
            self.sizes_k = 0.0;
        }
        self.mark_cursor();
        self.fallback = fallback;
    }

    /// ask öffnet die angebotene Karte (Tastendruck am Schiff); der Zeiger steht auf einem Ziel, damit Bestätigen gleich gilt.
    pub fn ask(&mut self) {
        (self.asked, self.open) = (true, true);
        if self.cursor >= self.ids.len() {
            self.cursor = self.ids.iter().position(|i| *i == self.choice).unwrap_or(0);
        }
    }

    /// shut legt die verlangte Karte wieder weg; der Wechselpunkt bleibt offen.
    pub fn shut(&mut self) {
        (self.asked, self.open) = (false, false);
    }

    /// close schließt die Karte und behält die Puffer.
    fn close(&mut self) {
        let mut shown = std::mem::take(&mut self.shown);
        shown.set = false;
        let (mut rows, mut ids, mut fallback) = (
            std::mem::take(&mut self.rows),
            std::mem::take(&mut self.ids),
            std::mem::take(&mut self.fallback),
        );
        rows.clear();
        ids.clear();
        fallback.clear();
        *self = SeaView {
            rows,
            ids,
            shown,
            fallback,
            ..SeaView::default()
        };
    }

    /// same: Der Stand, aus dem die Karte gebaut ist, ist unverändert.
    fn same(&self, lang: &str, profile: &str, sw: &SwitchState, route: &[RouteIsland], chr: &[ChronicleEntry]) -> bool {
        let sh = &self.shown;
        sh.set
            && sh.lang == lang
            && sh.profile == profile
            && sh.choice == sw.choice
            && sh.missing == sw.missing
            && sh.route == (route.as_ptr() as usize, route.len())
            && sh.targets.len() == sw.targets.len()
            && sh.done_id == sw.completed
            && sh.chronicle == chr
            && sw.targets.iter().zip(&sh.targets).all(|(t, id)| t.id == *id)
    }

    /// remember merkt den Stand der Karte (Vecs werden wiederverwendet).
    fn remember(&mut self, lang: &str, profile: &str, sw: &SwitchState, route: &[RouteIsland], chr: &[ChronicleEntry]) {
        let sh = &mut self.shown;
        sh.set = true;
        sh.lang.clear();
        sh.lang.push_str(lang);
        sh.profile.clear();
        sh.profile.push_str(profile);
        sh.choice.clone_from(&sw.choice);
        sh.missing = sw.missing;
        sh.route = (route.as_ptr() as usize, route.len());
        sh.targets.clear();
        sh.targets.extend(sw.targets.iter().map(|t| t.id.clone()));
        sh.done_id.clone_from(&sw.completed);
        sh.chronicle.clear();
        sh.chronicle.extend_from_slice(chr);
    }

    /// build legt die Zeilen nach Etappe (aufsteigend) und die Knoten nach Listenreihenfolge an. Abgeschlossen ist, was
    /// `SwitchState::completed` nennt (die Simulation zählt die aktuelle Insel dazu), Ziel, was in `targets` steht, alles
    /// andere ist gesperrt. Die aktuelle Insel nennt die Simulation als letzte der Abgeschlossenen.
    fn build(&mut self, lang: &str, sw: &SwitchState, route: &[RouteIsland], chr: &[ChronicleEntry]) {
        self.rows.clear();
        for isl in route {
            let i = match self.rows.iter().position(|r| r.etappe == isl.etappe) {
                Some(i) => i,
                None => {
                    self.rows.push(SeaRow {
                        etappe: isl.etappe,
                        title: tf(lang, "sea.etappe", &[("n", isl.etappe.into())]),
                        nodes: Vec::new(),
                    });
                    self.rows.len() - 1
                }
            };
            let kind = if self.ids.contains(&isl.id) {
                SeaKind::Target
            } else if sw.completed.contains(&isl.id) {
                SeaKind::Done
            } else {
                SeaKind::Locked
            };
            let done = kind == SeaKind::Done;
            self.rows[i].nodes.push(SeaNode {
                id: isl.id.clone(),
                done_line: if done { isl.done.clone() } else { String::new() },
                numbers: if done {
                    numbers_of(lang, chr, &isl.id)
                } else {
                    String::new()
                },
                name: isl.name.clone(),
                kind,
                chosen: isl.id == sw.choice,
                current: sw.completed.last().is_some_and(|c| *c == isl.id),
                look: look_of(isl),
                ..SeaNode::default()
            });
        }
        self.rows.sort_by_key(|r| r.etappe); // stabil
        self.ring.clear();
        self.ring.extend(self.ids.iter().cloned());
        let mut line_up = |kind: SeaKind| {
            let nodes = self.rows.iter().flat_map(|r| &r.nodes);
            self.ring.extend(nodes.filter(|n| n.kind == kind).map(|n| n.id.clone()));
        };
        if sw.manual {
            line_up(SeaKind::Locked);
        }
        line_up(SeaKind::Done);
    }

    /// mark_cursor setzt die Marker auf die Insel unter dem Cursor und auf die Wahl (ohne Allokation). `pointed` zeigt das
    /// Andenken, das nur eine abgeschlossene Insel hat.
    pub fn mark_cursor(&mut self) {
        let under = self.ring.get(self.cursor);
        for r in &mut self.rows {
            for n in &mut r.nodes {
                let on = under.is_some_and(|u| *u == n.id);
                n.cursor = n.kind != SeaKind::Done && on;
                n.pointed = n.kind == SeaKind::Done && on;
                n.chosen = n.id == self.choice;
            }
        }
    }

    /// step wertet die Flanken eines Updates aus: Links/Rechts blättern die Reihe im Kreis (bei einer Insel nichts),
    /// Bestätigen wählt das Ziel unter dem Cursor.
    pub fn step(&mut self, acts: &[Action]) -> SeaResult {
        let mut r = SeaResult::default();
        if !self.open || self.ids.is_empty() {
            return r;
        }
        let n = self.ring.len().max(self.ids.len());
        for a in acts {
            match a {
                Action::Left if n > 1 => {
                    self.cursor = (self.cursor + n - 1) % n;
                    r.moved = true;
                }
                Action::Right if n > 1 => {
                    self.cursor = (self.cursor + 1) % n;
                    r.moved = true;
                }
                Action::Confirm if self.cursor < self.ids.len() => r.pick.clone_from(&self.ids[self.cursor]),
                Action::Confirm => r.denied = true,
                _ => {}
            }
        }
        r
    }
}

/// sea_line ist der Bedienhinweis mit den Tasten des Eingabe-Profils; bei einem Ziel ohne Pfeile (nichts zu blättern),
/// mit `manual` samt Zurück-Taste.
pub fn sea_line(lang: &str, profile: &str, several: bool, manual: bool) -> KeyLine {
    let ok = arg("ok", vec![glyph_of(lang, "confirm", profile)]);
    let back = arg("back", vec![glyph_of(lang, "back", profile)]);
    match (several, manual) {
        (true, false) => new_key_line(tr(lang, "sea.hint"), &[move_arg(lang, profile), ok]),
        (false, false) => new_key_line(tr(lang, "sea.hintOne"), &[ok]),
        (true, true) => new_key_line(tr(lang, "sea.hintMan"), &[move_arg(lang, profile), ok, back]),
        (false, true) => new_key_line(tr(lang, "sea.hintOneMan"), &[ok, back]),
    }
}

/// numbers_of liefert „<Tage> Tage · <n> Monarchen“ der Insel `id` aus der Chronik (Einzahl bei 1); leer ohne Eintrag.
fn numbers_of(lang: &str, chr: &[ChronicleEntry], id: &str) -> String {
    let Some(e) = chr.iter().find(|e| e.island == id) else {
        return String::new();
    };
    let part = |one: &str, many: &str, n: i64| tf(lang, if n == 1 { one } else { many }, &[("n", n.into())]);
    format!(
        "{} · {}",
        part("sea.day", "sea.days", e.days),
        part("sea.monarch", "sea.monarchs", e.monarchs)
    )
}
