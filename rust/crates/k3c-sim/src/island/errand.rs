//! Ausrüstung von oben (ECO1.7, B-1197): Seit ECO1.6 steht die Werkstatt (Schwert, Hammer) nur in Stufe 0. Ein freier
//! Bürger einer tieferen Stufe, die selbst keine Werkstatt hat, geht dann zur Treppe nach oben (Auftrag `ascend`,
//! `unit/jobs.rs`), kommt oben an der Treppe nach unten heraus und holt dort wie jeder Bürger Schwert oder Hammer aus dem
//! Regal (`weapon_to_fetch`). Mit der Ausrüstung (oder ohne, wenn oben nichts mehr zu holen ist) kehrt er in seine Stufe
//! zurück. Liegt Ausrüstung am Boden der eigenen Stufe, holt ihn der Bürger wie bisher von dort (`pickup`).
//!
//! Nur mit den nativen Regeln (`WorldValues::native_rules`); die Go-Läufe kennen die Besorgung nicht. Der Weg ist
//! deterministisch: Stufen und Truppen in Index-Reihenfolge, je Stufe höchstens ein Bürger zugleich unterwegs nach oben.

use super::Island;
use crate::building::king_sword::carriers;
use crate::building::round_table::{HERO_KINDS, heroes_here};
use crate::state::common::event;
use crate::state::links::{barracks_bonus, fighters, troop_limit, weapons_in_flight};
use crate::state::{Troop, World};
use crate::unit::warrior::has_shelf;

/// Der Auftrag, der den Bürger zur Treppe nach oben führt; `amount` 1 heißt: an der Treppe angekommen.
pub const ASCEND: &str = "ascend";

/// Wie viele Bürger der Stufe gerade den Auftrag `typ` haben.
fn fetching(w: &World, typ: &str) -> i64 {
    let n = w
        .troops
        .iter()
        .filter(|t| t.job.as_ref().is_some_and(|j| j.r#type == typ))
        .count();
    n as i64
}

/// Liegt in den Regalen der Oberfläche (Werkstatt, Schmiede, Bogner) mehr, als Bürger schon danach unterwegs sind, oben
/// wie auf dem Weg zur Treppe? Hämmer zählen immer, Schwerter und Bögen nur bis zum Truppen-Limit (`weapon_to_fetch`).
fn surface_gear(isl: &Island) -> bool {
    let w = &isl.stages[0];
    let (all, limit) = island_totals(isl); // EQ1.4: das Truppen-Limit gilt für die ganze Insel
    let shelves = w.sites.iter().filter(|s| has_shelf(s));
    let (arms, hammers) = shelves.fold((0, 0), |(a, h), s| (a + s.swords + s.bows, h + s.hammers));
    let arms = arms - fetching(w, "fetchSword") - fetching(w, "fetchBow");
    let free = arms.min(limit - all).max(0) + (hammers - fetching(w, "fetchHammer")).max(0);
    let climbing: i64 = isl.stages[1..].iter().map(|w| fetching(w, ASCEND)).sum();
    // gerade angekommen: Den Auftrag am Regal bekommt er erst im nächsten Takt
    let arrived = |t: &&Troop| t.errand_from > 0 && t.serving() && !t.hammer && t.job.is_none();
    free > climbing + w.troops.iter().filter(arrived).count() as i64
}

/// Die gebaute Treppe der Art `kind` in `w` (Ort), `None` ohne.
pub fn built_stairs(w: &World, kind: &str) -> Option<f64> {
    w.sites
        .iter()
        .find(|s| s.kind == kind && s.state == "built")
        .map(|s| s.x)
}

/// Kämpfer der Stufe plus die Bürger, die gerade eine Kämpfer-Waffe holen (sie zählen für das Limit mit).
fn committed(w: &World) -> i64 {
    fighters(w) + weapons_in_flight(w, usize::MAX)
}

/// Kämpfer und Truppen-Limit der ganzen Insel: Basis einmal, Zuschlag je gebauter Kaserne in jeder Stufe.
pub fn island_totals(isl: &Island) -> (i64, i64) {
    let all = isl.stages.iter().map(committed).sum();
    let bonus: i64 = isl.stages.iter().skip(1).map(barracks_bonus).sum();
    (all, troop_limit(&isl.stages[0]) + bonus)
}

/// Setzt `fighters_elsewhere` und `limit_elsewhere` der Stufe `i` (nur native Regeln, sonst 0).
pub fn share_limit(isl: &mut Island, i: usize) {
    let native = isl.values().native_rules;
    let (all, _) = island_totals(isl);
    let bonus: i64 = isl.stages.iter().map(barracks_bonus).sum();
    let w = &mut isl.stages[i];
    let (own_f, own_b) = (committed(w), barracks_bonus(w));
    w.fighters_elsewhere = if native { all - own_f } else { 0 };
    w.limit_elsewhere = if native { bonus - own_b } else { 0 };
    if native && i == 0 {
        // B-1418: Helden unter Tage und an Bord behalten ihren Platz an Tafel und im Teehaus, die beide oben stehen
        let below = |kind| isl.stages.iter().skip(1).map(|w| heroes_here(w, kind)).sum::<i64>();
        let aboard = |kind| isl.cargo.load.iter().filter(|c| c.hero == kind).count() as i64;
        isl.stages[0].special.heroes_elsewhere = HERO_KINDS.map(|kind| below(kind) + aboard(kind));
    }
}

/// Setzt `swords_elsewhere` jeder Stufe. Läuft nach den Wechseln: Reitet der König mit dem Königsschwert die Treppe hinab, steckt
/// es oben auch für einen Takt nicht im Stein (B-1418).
pub fn share_swords(isl: &mut Island) {
    let all: i64 = isl.stages.iter().map(carriers).sum();
    for w in &mut isl.stages {
        w.special.swords_elsewhere = all - carriers(w);
    }
}

/// `IslandRef::gear_above` der Stufe `i`: Oben liegt mehr, als schon Bürger holen, in den Regalen der Stufe liegt nichts und
/// eine gebaute Treppe nach oben; nur mit nativen Regeln.
pub fn gear_above(isl: &Island, i: usize) -> bool {
    if i == 0 || !isl.values().native_rules {
        return false;
    }
    let w = &isl.stages[i];
    // B-1511: Eine eigene Werkstatt hält die Bürger nur, solange hier etwas bereitliegt
    let own = w
        .sites
        .iter()
        .any(|s| has_shelf(s) && s.hammers + s.bows + s.swords > 0);
    !own && built_stairs(w, "stairsUp").is_some() && surface_gear(isl)
}

/// Hat der Bürger oben etwas geholt (Beruf, Kämpfer) oder gibt es für ihn nichts zu tun?
fn done_upstairs(t: &Troop) -> bool {
    let equipped = !t.serving() || t.hammer;
    equipped || t.job.is_none()
}

/// Wartezeit in Sekunden, bevor ein Bürger nach einem Weg ohne Fund wieder nach oben geht (Gegner oder volles Limit oben
/// lassen `weapon_to_fetch` leer, sonst pendelte er alle zwei Takte).
const FUTILE_WAIT: f64 = 60.0;

/// Ein Schritt der Besorgungen nach den Stufenschritten: erst die Rückkehr aus Stufe 0, dann der Aufstieg derer, die an
/// der Treppe stehen. Neu Angekommene warten einen Takt, damit sie oben einen Auftrag finden, bevor sie zurückgeschickt
/// werden. `dt` lässt die Wartezeiten nach einem Weg ohne Fund ablaufen.
pub fn step_errands(isl: &mut Island, dt: f64) {
    if isl.stages.len() < 2 || !isl.values().native_rules {
        return;
    }
    for t in isl.stages.iter_mut().flat_map(|w| w.troops.iter_mut()) {
        if t.errand_wait > 0.0 {
            t.errand_wait = (t.errand_wait - dt).max(0.0);
        }
    }
    let stages = isl.stages.len();
    // Ein Index außerhalb kommt nur aus einem beschädigten Spielstand: Der Bürger bleibt oben
    let home = |t: &Troop| {
        usize::try_from(t.errand_from - 1)
            .ok()
            .filter(|i| *i > 0 && *i < stages)
    };
    for t in isl.stages[0].troops.iter_mut().filter(|t| t.errand_from != 0) {
        if home(t).is_none() {
            t.errand_from = 0; // sonst zählte er in `surface_gear` für immer als angekommen
        }
    }
    let mut down: Vec<(usize, Troop)> = Vec::new();
    let mut ti = 0;
    while ti < isl.stages[0].troops.len() {
        let t = &isl.stages[0].troops[ti];
        match home(t).filter(|_| !t.fleeing && done_upstairs(t)) {
            Some(i) => down.push((i, take(&mut isl.stages[0], ti))),
            None => ti += 1,
        }
    }
    let mut up: Vec<Troop> = Vec::new();
    for (i, stage) in isl.stages.iter_mut().enumerate().take(stages).skip(1) {
        let mut ti = 0;
        while ti < stage.troops.len() {
            let arrived = stage.troops[ti]
                .job
                .as_ref()
                .is_some_and(|j| j.r#type == ASCEND && j.amount == 1);
            if arrived {
                let mut t = take(stage, ti);
                t.errand_from = i as i64 + 1;
                up.push(t);
            } else {
                ti += 1;
            }
        }
    }
    for (i, t) in down {
        let x = built_stairs(&isl.stages[i], "stairsUp").unwrap_or(isl.stages[i].hub_x);
        let futile = t.serving() && !t.hammer;
        place(&mut isl.stages[i], t, x, 0);
        if futile && let Some(back) = isl.stages[i].troops.last_mut() {
            back.errand_wait = FUTILE_WAIT;
        }
    }
    for t in up {
        let x = built_stairs(&isl.stages[0], "stairsDown").unwrap_or(isl.stages[0].hub_x);
        let from = t.errand_from;
        place(&mut isl.stages[0], t, x, from);
    }
}

/// Nimmt die Truppe `ti` aus der Stufe; gibt ihre Aufträge frei und löst sie aus Gruppe und Schlange.
pub(super) fn take(w: &mut World, ti: usize) -> Troop {
    crate::unit::jobs::release_job(w, ti);
    crate::combat::leave_squad(w, ti);
    let t = w.troops.remove(ti);
    // EQ1.5: Die Figur verschwindet an der Treppe; der Hinweis lässt die Anzeige sie dort ausblenden
    w.events.push(event(
        serde_json::json!({"type": "stairsLeave", "x": t.x, "kind": t.kind}),
    ));
    t
}

/// Stellt die Truppe als neue Truppe der Stufe an die Treppe `x`: neue ID, ohne Auftrag; Art, Leben, Beruf, Heldentitel und Münzen bleiben.
pub(crate) fn place(w: &mut World, old: Troop, x: f64, errand_from: i64) {
    let id = w.new_id();
    // Kämpfer: Seite (`anchor_x` links oder rechts der Burg) der schwächer besetzten Seite der Stufe, nicht der Treppe
    let anchor_x = if old.serving() {
        x
    } else {
        let left = w
            .troops
            .iter()
            .filter(|t| !t.serving() && !t.is_wild() && t.anchor_x < w.hub_x)
            .count();
        let right = w
            .troops
            .iter()
            .filter(|t| !t.serving() && !t.is_wild() && t.anchor_x >= w.hub_x)
            .count();
        if left <= right { w.hub_x - 1.0 } else { w.hub_x + 1.0 }
    };
    // EQ1.5: ... und an der Treppe der anderen Stufe wieder erscheinen (Einblenden)
    w.events.push(event(
        serde_json::json!({"type": "stairsArrive", "x": x, "kind": old.kind, "id": id}),
    ));
    w.troops.push(Troop {
        id,
        kind: old.kind,
        x,
        hp: old.hp,
        max_hp: old.max_hp,
        anchor_x,
        target_x: x,
        profession: old.profession,
        hammer: old.hammer,
        hero: old.hero,
        purse: old.purse,
        errand_from,
        ..Troop::default()
    });
}

#[cfg(test)]
#[path = "errand_tests.rs"]
mod errand_tests;

#[cfg(test)]
#[path = "errand_takt_tests.rs"]
mod errand_takt_tests;
