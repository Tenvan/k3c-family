//! Rechte Hälfte der Tafel (`board.rs`): die nächste Stufe mit Bild, Wirkung und Preis, oder die Ware eines Ladens, und was
//! außer dem Preis noch fehlt. Liest nur; was etwas kostet und wann es geht, entscheidet die Simulation.

use k3c_data::buildings::Cost;
use k3c_sim::economy::view::WAITING_NEXT_ISLAND;
use k3c_sim::hub::{hub_steps, locked_by_hub, next_level, site_cost};
use k3c_sim::island::founding::FOUNDATION;
use k3c_sim::island::houses::is_house;
use k3c_sim::state::Site;
use k3c_sim::state::site_view::site_hub_level_of;
use k3c_sim::unit::hammer::{place_product, sword_rack};
use k3c_sim::unit::ninja::{DOJO, blade_of};
use k3c_sim::world::ship::{SHIP_KIND, ship_base_stages};
use k3c_sim::world::vals;

use super::board::{Reader, fill, fill2};
use super::board_special::special_next;
use super::building_texts::castle_name;
use super::buildings::{Look, hub_look_of, site_look, site_stage, stairs_gate};
use super::plan_cost::item_icon;
use super::sites::{WaitReason, castle_wait, shelf_count, wait_at};
use crate::view::board::{Next, Price};

/// Die Burg: ihr nächster Ausbauschritt.
pub(super) fn castle_next(r: &Reader) -> Next {
    let e = r.view.economy_of(r.w);
    let level = r.w.hub_level.max(1);
    let Some(up) = e.hub_upgrade else {
        return full(r, hub_look_of(level, 3, "").main);
    };
    let (step, steps) = (r.w.hub_step.max(1), hub_steps(r.w));
    let m = &up.material;
    let cost = Cost {
        gold: up.gold,
        wood: m.wood,
        stone: m.stone,
        copper: m.copper,
        iron: m.iron,
        crystal: m.crystal,
    };
    let why = castle_wait(r.w, &up.state, e.danger);
    Next {
        title: castle_name(r.words, level + 1).to_string(),
        picture: r.picture(hub_look_of(level + 1, 1, "").main),
        effect: if steps > 1 {
            fill2(r.say("Schritt {n} von {m}"), step, steps)
        } else {
            r.gain("castle")
        },
        price: due(r, &cost, up.paid, &up.state),
        note: wait_note(r, why, &up.state),
    }
}

/// Der Platz `s` in Stufe `level` von `top`.
pub(super) fn site_next(r: &Reader, s: &Site, level: i64, top: i64) -> Next {
    if s.state != "built" {
        return open_next(r, s);
    }
    if let Some(ware) = ware_next(r, s) {
        return ware;
    }
    if let Some(special) = special_next(r, s) {
        return Next {
            picture: r.picture(look_of(r, s, level.max(1))),
            ..special
        };
    }
    let (w, isl) = (r.w, r.w.island_ref_view());
    if let Some(l) = next_level(w, isl.as_ref(), s) {
        let why = wait_at(w, s, r.view.economy_of(w).danger).0;
        return Next {
            price: due(r, &l.cost, s.upgrade_paid, &s.upgrade),
            note: wait_note(r, why, &s.upgrade),
            ..step_up(r, s, level + 1, l.hp)
        };
    }
    let next = locked_by_hub(w, s).and_then(|n| {
        let v = vals(w);
        let l = v
            .buildings
            .get(&s.kind)?
            .levels
            .get(usize::try_from(n - 1).ok()?)?
            .clone();
        Some((n, l))
    });
    if let Some((n, l)) = next {
        return Next {
            price: r.price(&k3c_sim::state::island_ref::cheap(isl.as_ref(), &l.cost), 0),
            note: fill(r.say("Erst ab Burg Stufe {n}"), n),
            ..step_up(r, s, n, l.hp)
        };
    }
    if level > 0 && level < top && is_house(&s.kind) {
        // Niemand kauft es: Es steigt mit der Burg
        return Next {
            title: fill(r.say("Stufe {n}"), level + 1),
            picture: r.picture(look_of(r, s, level + 1)),
            effect: r.say("wächst mit der Burg").to_string(),
            ..Next::default()
        };
    }
    full(r, look_of(r, s, level.max(1)))
}

/// Alles erreicht: Die Tafel sagt es statt eines Preises.
fn full(r: &Reader, look: Look) -> Next {
    Next {
        title: r.say("Fertig").to_string(),
        picture: r.picture(look),
        effect: r.say("voll ausgebaut").to_string(),
        ..Next::default()
    }
}

/// Nächste Stufe `n` mit `hp` Leben: Titel, Bild und Wirkung.
#[allow(clippy::cast_possible_truncation)]
fn step_up(r: &Reader, s: &Site, n: i64, hp: f64) -> Next {
    let v = vals(r.w);
    let spell = v.buildings.get(&s.kind).map_or(0, |b| b.spell.from_level);
    let effect = if spell > 0 && n == spell {
        r.say("wirkt selbst Zauber").to_string()
    } else if s.kind == SHIP_KIND {
        ship_gain(r, n)
    } else if s.kind == "barracks" {
        // Zuschlag je Stufe wie `building::barracks::barracks_bonus`
        let per = v.buildings.get(&s.kind).map_or(0, |b| b.troop_limit.per_building);
        let bonus = |l: i64| per * (l + 1) / 2;
        let now = r.view.economy_of(r.w).troop_limit;
        fill2(
            r.say("{n} statt {m} Kämpfer"),
            now + bonus(n) - bonus(s.level.max(1)),
            now,
        )
    } else {
        fill2(
            r.say("hält {n} statt {m} aus"),
            hp.round() as i64,
            s.max_hp.round() as i64,
        )
    };
    Next {
        title: fill(r.say("Stufe {n}"), n),
        picture: r.picture(look_of(r, s, n)),
        effect,
        ..Next::default()
    }
}

/// Was der Abschnitt `n` des Schiffs bringt: Fahrbereit ist es mit dem letzten, danach kommt nur noch der Laderaum.
fn ship_gain(r: &Reader, n: i64) -> String {
    let base = ship_base_stages(r.w);
    if n < base {
        fill2(r.say("Bauabschnitt {n} von {m}"), n, base)
    } else if n > base {
        r.say("lädt Truppen und Material").to_string()
    } else {
        r.gain(SHIP_KIND)
    }
}

/// Bild des Platzes in der Stufe `n`, so wie es nach dem Bau dasteht.
fn look_of(r: &Reader, s: &Site, n: i64) -> Look {
    if s.kind == FOUNDATION {
        return hub_look_of(1, 1, "").main;
    }
    if Some(s.kind.as_str()) == r.w.hermit_cfg.as_ref().map(|c| c.hub_site.id.as_str()) {
        let own =
            r.w.hermit
                .as_ref()
                .and_then(|h| super::plan_hermit::building_asset(&h.building));
        return own.map_or(Look::default(), |a| Look::new(a, "stand"));
    }
    stairs_gate(&s.kind, &r.w.biome.id).unwrap_or_else(|| site_look(&s.kind, "built", site_stage(&s.kind, n, n)))
}

/// Ein Platz, auf dem noch nichts steht.
fn open_next(r: &Reader, s: &Site) -> Next {
    let (w, isl) = (r.w, r.w.island_ref_view());
    let kind = s.kind.as_str();
    let need = site_hub_level_of(w, s);
    let house = is_house(kind) && vals(w).native_rules;
    let stage = if house { need.max(w.hub_level) } else { s.fallen.max(1) };
    let mut out = Next {
        title: if s.fallen > 0 {
            r.say("Aufbauen")
        } else {
            r.say("Bauen")
        }
        .to_string(),
        picture: r.picture(look_of(r, s, stage)),
        effect: if s.fallen > 0 {
            r.say("zum halben Preis").to_string()
        } else if kind == SHIP_KIND {
            ship_gain(r, 1)
        } else {
            r.gain(kind)
        },
        ..Next::default()
    };
    if s.state == "unpaid" {
        if need > w.hub_level {
            out.note = fill(r.say("Erst ab Burg Stufe {n}"), need);
        } else if house {
            out.note = r.say("wächst mit der Burg").to_string();
        } else if r.view.site_needs_clearing(w, s) {
            out.note = r.say("Erst Bäume roden").to_string();
        }
        if !house {
            out.price = r.price(&site_cost(w, isl.as_ref(), s), s.paid_gold);
        }
        return out;
    }
    let danger = r.view.economy_of(w).danger;
    out.price = due(r, &site_cost(w, isl.as_ref(), s), s.paid_gold, &s.state);
    out.note = wait_note(r, wait_at(w, s, danger).0, &s.state);
    if out.note.is_empty() {
        out.note = r.say("Wird gerade gebaut").to_string();
    }
    out
}

/// Was von den Kosten noch aussteht: alles, solange Gold offen ist, nur das Material, wenn darauf gewartet wird.
fn due(r: &Reader, c: &Cost, paid: i64, state: &str) -> Vec<Price> {
    match state {
        "" | "unpaid" => r.price(c, paid),
        "waitingMaterial" | WAITING_NEXT_ISLAND => r.price(&Cost { gold: 0, ..c.clone() }, 0),
        _ => Vec::new(),
    }
}

/// Der Wartegrund; bei fehlendem Material nennt ihn schon der rote Preis.
fn wait_note(r: &Reader, why: WaitReason, state: &str) -> String {
    match why {
        WaitReason::None if state == "waitingWorker" => r.say("Wird gerade gebaut").to_string(),
        WaitReason::None => String::new(),
        WaitReason::Worker => r.say("Wartet auf Bauer").to_string(),
        WaitReason::Danger => r.say("Gebaut wird erst am Tag").to_string(),
        WaitReason::Material => r.say("Wartet auf Material").to_string(),
    }
}

/// Läden verkaufen Ware: ihr Preis, solange im Regal Platz ist, und warum sie sonst liegen bleibt.
fn ware_next(r: &Reader, s: &Site) -> Option<Next> {
    let v = vals(r.w);
    let isl = r.w.island_ref_view();
    let kind = s.kind.as_str();
    let (cost, rack, paid, busy) = match kind {
        "workshop" | "bowyer" | "armory" => {
            let p = place_product(&v, s);
            (p.cost, p.rack, s.bow_paid_gold, s.craft_done > 0.0)
        }
        "smithy" | DOJO => {
            let cost = v.troops.get(blade_of(kind).0).map(|t| t.cost.clone())?;
            (cost, sword_rack(&v, kind), s.sword_paid_gold, s.sword_done > 0.0)
        }
        _ => return None,
    };
    let held = if kind == DOJO { s.swords } else { shelf_count(s) };
    let e = r.view.economy_of(r.w);
    // Ein Ninja war schon Krieger: Am Dojo gilt das Limit nicht
    let limit = matches!(kind, "bowyer" | "smithy") && held > 0 && e.troop_limit > 0 && e.fighters >= e.troop_limit;
    let (name, icon) = match kind {
        "workshop" => (r.say("Gürtel"), item_icon(kind)),
        "bowyer" => (r.say("Bogen"), item_icon(kind)),
        "armory" => (r.say("Rüstung"), item_icon(kind)),
        DOJO => (r.say("Katana"), item_icon("smithy")),
        _ => (r.say("Schwert"), item_icon(kind)),
    };
    let room = held + i64::from(busy) < rack;
    let cost = k3c_sim::state::island_ref::cheap(isl.as_ref(), &cost);
    Some(Next {
        title: name.to_string(),
        picture: (icon.to_string(), "idle"),
        effect: fill2(r.say("{n} von {m} im Regal"), held, rack),
        price: if room { r.price(&cost, paid) } else { Vec::new() },
        note: if limit {
            fill2(r.say("Limit {n}/{m}: Kaserne bauen"), e.fighters, e.troop_limit)
        } else if !room {
            r.say("Regal ist voll").to_string()
        } else {
            String::new()
        },
    })
}
