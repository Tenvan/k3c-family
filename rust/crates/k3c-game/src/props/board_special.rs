//! Rechte Hälfte der Tafel an den besonderen Bauten je Welt (B-1418): was man dort tun kann und wie es gerade steht. Zustand und
//! Werte kommen aus `World::special` und `WorldValues::special`; ob der Bau einen Druck nimmt, sagt `special::quote`.

use k3c_data::buildings::Cost;
use k3c_sim::building::king_sword;
use k3c_sim::building::special::{
    DRUM_TOWER, NILE_GAUGE, ROUND_TABLE, SPHINX, SUN_TEMPLE, SWORD_STONE, TEA_HOUSE, WIZARD_TOWER, quote,
};
use k3c_sim::state::special::SpecialData;
use k3c_sim::state::{Player, Site};
use k3c_sim::world::vals;

use super::board::{Reader, fill, fill2};
use super::wonders::{flood, flooded};
use crate::view::board::Next;

/// Was am gebauten `s` geht; `None`, wenn er kein besonderer Bau ist.
pub(super) fn special_next(r: &Reader, s: &Site) -> Option<Next> {
    let v = vals(r.w);
    let d = v.special.get(&s.kind)?;
    let (title, effect) = match s.kind.as_str() {
        SPHINX => (r.say("Blick der Sphinx"), sphinx(r)),
        NILE_GAUGE => nile(r, d),
        SUN_TEMPLE => (r.say("Sonnenstrahl"), sun(r)),
        DRUM_TOWER => (r.say("Trommel schlagen"), drum(r, s)),
        TEA_HOUSE => return Some(tea(r, d)),
        SWORD_STONE => (r.say("Schwert ziehen"), sword(r)),
        ROUND_TABLE => return Some(table(r, s, d)),
        WIZARD_TOWER => (r.say("Stärkste Welle"), omen(r)),
        _ => return None,
    };
    let price = if s.kind == DRUM_TOWER && takes(r, s) {
        d.price
    } else {
        0
    };
    Some(next(r, title, effect, price))
}

fn next(r: &Reader, title: &str, effect: String, price: i64) -> Next {
    let cost = Cost {
        gold: price,
        ..Cost::default()
    };
    Next {
        title: title.to_string(),
        effect,
        price: r.price(&cost, 0),
        ..Next::default()
    }
}

/// Nähme der Bau gerade Münzen, stünde der König direkt davor?
fn takes(r: &Reader, s: &Site) -> bool {
    let there = Player { x: s.x, ..r.p.clone() };
    quote(r.w, &vals(r.w), &there).is_some_and(|(x, _)| x.to_bits() == s.x.to_bits())
}

#[allow(clippy::cast_possible_truncation)]
fn seconds(t: f64) -> i64 {
    t.ceil() as i64
}

fn sphinx(r: &Reader) -> String {
    let night = r.w.cycle.phase == "night";
    if night && r.w.special.sphinx_night == r.w.cycle.day {
        r.say("Hat heute schon geblickt")
    } else if night {
        r.say("Wach, wartet auf Gegner")
    } else {
        r.say("Schläft bis zur Nacht")
    }
    .to_string()
}

fn nile<'a>(r: &'a Reader, d: &SpecialData) -> (&'a str, String) {
    if r.w.special.rich_harvest {
        let times = d.harvest_factor.to_string().replace('.', r.say(","));
        return (
            r.say("Reiche Ernte"),
            r.say("Baumschule trägt {n}-fach").replace("{n}", &times),
        );
    }
    if flooded(r.w) {
        return (r.say("Hochwasser"), r.say("Die Flut ist da").to_string());
    }
    let text = match flood(r.w) {
        None => r.say("Keine Flut in Sicht").to_string(),
        Some(0) => r.say("Heute Nacht").to_string(),
        Some(1) => r.say("In 1 Nacht").to_string(),
        Some(n) => fill(r.say("In {n} Nächten"), n),
    };
    (r.say("Nächste Flut"), text)
}

#[allow(clippy::cast_possible_truncation)]
fn sun(r: &Reader) -> String {
    match r.w.special.sun {
        s if s >= 1.0 => r.say("Voll geladen").to_string(),
        s if s <= 0.0 => r.say("Leer, lädt am Tag").to_string(),
        s => fill(r.say("Zu {n} % geladen"), (s * 100.0).floor() as i64),
    }
}

fn drum(r: &Reader, s: &Site) -> String {
    let now = &r.w.special;
    if now.drum_left > 0.0 {
        fill(r.say("Ruf wirkt noch {n} s"), seconds(now.drum_left))
    } else if now.drum_wait > 0.0 {
        fill(r.say("Pause noch {n} s"), seconds(now.drum_wait))
    } else if takes(r, s) {
        r.say("Alle zum bedrohten Tor").to_string()
    } else {
        r.say("Kein Gegner am Tor").to_string()
    }
}

/// Lebende Helden des Baus auf der ganzen Insel (`round_table::heroes`); `i` ist seine Stelle in `heroes_elsewhere`.
fn heroes(r: &Reader, kind: &str, i: usize) -> i64 {
    r.w.troops.iter().filter(|t| t.hero == kind).count() as i64 + r.w.special.heroes_elsewhere[i]
}

fn tea(r: &Reader, d: &SpecialData) -> Next {
    let (now, day) = (&r.w.special, r.w.cycle.day);
    if now.guest {
        return next(
            r,
            r.say("Meister wartet"),
            r.say("Bleibt als Held").to_string(),
            d.price,
        );
    }
    let effect = if heroes(r, TEA_HOUSE, 0) >= d.heroes {
        fill(r.say("Alle {n} Meister sind da"), d.heroes)
    } else if now.guest_day > day + 1 {
        fill(r.say("Nächster in {n} Tagen"), now.guest_day - day)
    } else {
        r.say("Nächster am Morgen").to_string()
    };
    next(r, r.say("Heute kein Gast"), effect, 0)
}

fn sword(r: &Reader) -> String {
    if king_sword::is_held(r.w, r.p) {
        r.say("Es ist dein bis zum Morgen")
    } else if king_sword::is_open(r.w, r.p) {
        r.say("Ein Versuch, kostenlos")
    } else if r.w.cycle.phase == "night" && r.p.sword_night == r.w.cycle.day {
        r.say("Versuch vorbei")
    } else {
        r.say("Nur bei rotem Mond")
    }
    .to_string()
}

fn table(r: &Reader, s: &Site, d: &SpecialData) -> Next {
    let seated = heroes(r, ROUND_TABLE, 1);
    let effect = fill2(r.say("{n} von {m} Plätzen besetzt"), seated, d.heroes);
    let free = takes(r, s);
    let mut out = next(r, r.say("Held ernennen"), effect, if free { d.price } else { 0 });
    if !free && seated < d.heroes {
        out.note = r.say("Kein freier Krieger").to_string();
    }
    out
}

fn omen(r: &Reader) -> String {
    match r.w.special.omen {
        Some(side) if side < 0.0 => r.say("Kommt heute von links"),
        Some(_) => r.say("Kommt heute von rechts"),
        None if r.w.cycle.phase == "dusk" => r.say("Heute keine Welle"),
        None => r.say("Zeigt sich am Abend"),
    }
    .to_string()
}
