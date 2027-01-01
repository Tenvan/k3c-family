//! Kurze Meldungen: „Spieler 3“ über der Figur, wenn sie kommt oder springt, der Grund, wenn der Wechsel nicht geht, und der
//! Hinweis für einen freien Controller.

use k3c_platform::Canvas;

use super::panel::{place, put, unit, write};
use super::texts::{Text, tr};
use crate::art::{Library, Painted};
use crate::view::MAX_PLAYERS;
use crate::view::cell::Cell;
use crate::view::companion::{MAX_COMPANIONS, number};
use crate::view::frame::{Event, Frame};
use crate::view::input::DeviceKind;

/// Dauer einer Meldung und Ausblenden am Ende (s).
const SECONDS: f64 = 2.2;
const FADE: f64 = 0.5;
/// So lange steht der Hinweis, nachdem ein Controller frei wurde: danach stört er nur.
const INVITE: f64 = 14.0;
const PX: f64 = 26.0;
/// Höhe der Meldung über dem Boden in Units: über Kopf und Feder.
const HEAD: f64 = 3.3;
const KEY: f64 = 34.0;
/// Durchmesser der runden Tasten im Blatt in Einheiten.
const KEY_UNITS: f64 = 46.0;

#[derive(Clone, Copy, Debug, PartialEq)]
struct Note {
    text: Text,
    start: f64,
}

#[derive(Debug, Default)]
pub struct Notes {
    /// je Begleiter die letzte Meldung
    over: [Option<Note>; MAX_COMPANIONS],
    /// Zahl freier Controller und seit wann sie so steht
    free: usize,
    since: f64,
}

fn alpha(start: f64, now: f64, long: f64) -> f64 {
    let t = now - start;
    if !(0.0..long).contains(&t) {
        return 0.0;
    }
    (t / 0.15).min((long - t) / FADE).clamp(0.0, 1.0)
}

fn note(e: &Event) -> Option<Text> {
    let is = |key: &str, v: &str| e.data.get(key).and_then(serde_json::Value::as_str) == Some(v);
    match e.type_() {
        "companionArrived" => Some(Text::Player),
        "companionSwapDenied" if is("reason", "alone") => Some(Text::Alone),
        "companionSwapDenied" => Some(Text::Wait),
        _ => None,
    }
}

/// Zahl der freien Controller; die Tastatur zählt nicht, sie steht immer bereit.
fn free_pads(f: &Frame) -> usize {
    f.unseated.iter().filter(|d| d.kind == DeviceKind::Gamepad).count()
}

/// Zeilen des Hinweises: Taste und Text. Ohne freien Platz oder Controller leer.
pub fn invites(f: &Frame) -> Vec<(&'static str, Text)> {
    let room = f.companions.iter().filter(|s| !s.lost).count() < MAX_COMPANIONS;
    if free_pads(f) == 0 || f.seats.is_empty() {
        return Vec::new();
    }
    match (f.seats.len() < MAX_PLAYERS, room) {
        (true, true) => vec![("a", Text::AsMonarch), ("x", Text::AsCompanion)],
        (true, false) => vec![("a", Text::AsMonarch)],
        (false, true) => vec![("a", Text::AsCompanion)],
        (false, false) => Vec::new(),
    }
}

impl Notes {
    pub fn listen(&mut self, f: &Frame) {
        for e in &f.events {
            let who = e.data.get("companion").and_then(serde_json::Value::as_i64);
            if let (Some(n), Some(text)) = (who.and_then(number), note(e)) {
                self.over[n] = Some(Note { text, start: f.clock });
            }
        }
        let free = free_pads(f);
        if free != self.free {
            // Weniger freie Controller sind keine Nachricht
            if free > self.free {
                self.since = f.clock;
            }
            self.free = free;
        }
    }

    pub fn draw(&self, dst: &mut dyn Canvas, l: &mut Library, art: Option<&Painted>, f: &Frame, c: &Cell) {
        let (k, lang) = (unit(f, c), f.settings.language.as_str());
        for b in f.companions(c) {
            let Some(n) = number(b.index).and_then(|i| self.over[i]) else {
                continue;
            };
            let (a, x) = (alpha(n.start, f.clock, SECONDS), c.camera.screen_x(b.x));
            if a <= 0.0 || x < c.rect.min.x as f64 || x > c.rect.max.x as f64 {
                continue;
            }
            let text = tr(lang, n.text).replace("{n}", &(b.index + 1).to_string());
            let (w, h) = l.font.measure(&text, PX * k);
            let edge = |v: f64| {
                v.clamp(
                    c.rect.min.x as f64 + 8.0 * k,
                    (c.rect.max.x as f64 - w - 8.0 * k).max(0.0),
                )
            };
            let at = (edge(x - w / 2.0), c.screen_y(HEAD) - h);
            write(dst, &mut l.font, &text, at, PX * k, a);
        }
        self.invite(dst, l, art, (f, c));
        dst.layer(0);
    }

    /// Der Hinweis steht über den Zeilen der Begleiter, nur in der letzten Hälfte.
    fn invite(&self, dst: &mut dyn Canvas, l: &mut Library, art: Option<&Painted>, (f, c): (&Frame, &Cell)) {
        let (k, a) = (unit(f, c), alpha(self.since, f.clock, INVITE));
        let last = f.seats.last().map(|s| s.player) == Some(c.player);
        if a <= 0.0 || !last || f.loading {
            return;
        }
        let above = f.own_companions(c).count();
        for (i, (key, text)) in invites(f).into_iter().rev().enumerate() {
            let text = tr(&f.settings.language, text);
            let (_, h) = l.font.measure(text, PX * k);
            let (x, mid) = place(f, c, above + i);
            let sheet = if key == "a" {
                "anzeige/taste"
            } else {
                "anzeige/taste-pad"
            };
            if let Some(clip) = art.and_then(|p| p.clip(sheet, key)) {
                put(dst, clip, (x + KEY / 2.0 * k, mid), KEY * k / KEY_UNITS, a);
            }
            let at = (x + (KEY + 10.0) * k, mid - h / 2.0);
            write(dst, &mut l.font, text, at, PX * k, a);
        }
    }
}
