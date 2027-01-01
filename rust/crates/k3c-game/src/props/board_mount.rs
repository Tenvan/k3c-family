//! Die Tafel am Gatter (B-1433): Name, Preis und Fähigkeit des Reittiers, Tempo und Ausdauer im Vergleich zum eigenen Tier
//! des Königs, der davorsteht. Alle Werte stehen in `data/mounts.json`, der Name in `data/building-texts.json`; der Satz zur
//! Fähigkeit folgt aus ihrer Art und ihren Werten.

use k3c_data::buildings::Cost;
use k3c_data::mounts::{MountAbility, MountEntry};
use k3c_sim::state::mount_view::MountGate;
use k3c_sim::state::purse::purse_max_of;
use k3c_sim::world::vals;

use super::board::{Reader, fill};
use super::building_texts::mount_name;
use super::plan_sites_gate::steed_look;
use crate::view::board::{Board, Gauge, Next, Steed};

/// Die Balken reichen bis zum Doppelten des Pferds: Sein Hufeisen sitzt in der Mitte.
const FULL: f64 = 2.0;

/// Tempo im Galopp und Ausdauer.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Power {
    tempo: f64,
    stamina: f64,
}

impl Power {
    /// Das Pferd, auf dem jeder König beginnt.
    fn horse(r: &Reader) -> Power {
        let m = &vals(r.w).monarch.mount;
        Power {
            tempo: m.speed_factor * m.sprint_factor,
            stamina: r.w.stamina.max,
        }
    }

    fn of(e: &MountEntry, horse: Power) -> Power {
        Power {
            tempo: e.speed_factor * e.sprint_factor,
            stamina: if e.stamina_max > 0.0 {
                e.stamina_max
            } else {
                horse.stamina
            },
        }
    }
}

/// Die Tafel des Gatters `g` für den König `r.p`; `None`, wenn der Katalog das Tier nicht kennt.
pub(super) fn mount_board(r: &Reader, g: &MountGate) -> Option<Board> {
    let catalog = r.w.mounts_cfg.as_ref()?;
    let (mount, price) = g.stands_for(r.p.index);
    let entry = catalog.entry(mount);
    if entry.is_none() && !mount.is_empty() {
        return None;
    }
    let horse = Power::horse(r);
    let own = catalog.entry(&r.p.mount).map_or(horse, |e| Power::of(e, horse));
    let power = entry.map_or(horse, |e| Power::of(e, horse));
    let gauge = |label: &str, value: f64, own: f64, horse: f64| Gauge {
        label: r.say(label).to_string(),
        value: (value / (FULL * horse)).clamp(0.0, 1.0),
        own: (own / (FULL * horse)).clamp(0.0, 1.0),
    };
    let owns = r.p.mount == mount;
    let free = !owns && price == 0; // hier zurückgelassen (B-1579)
    let look = steed_look(mount);
    let riding = if r.p.mount.is_empty() {
        r.say("dein Pferd")
    } else {
        r.say("dein Tier")
    };
    Some(Board {
        title: mount_name(r.words, if mount.is_empty() { "horse" } else { mount }).to_string(),
        purpose: match entry {
            Some(e) => strength(r, e, power, horse),
            None => r.say("Treu, ohne besondere Stärke").to_string(),
        },
        next: if owns || free { Next::default() } else { offer(r, price) },
        steed: Some(Steed {
            picture: r.picture(look),
            gauges: [
                gauge("Tempo", power.tempo, own.tempo, horse.tempo),
                gauge("Ausdauer", power.stamina, own.stamina, horse.stamina),
            ],
            legend: riding.to_string(),
            owned: if free {
                r.say("Tausch kostet nichts").to_string()
            } else if owns {
                r.say("Gehört dir").to_string()
            } else {
                String::new()
            },
            iron: r.w.biome.id == "ironhold",
        }),
        ..Board::default()
    })
}

/// Preis und was dem König noch fehlt.
fn offer(r: &Reader, price: i64) -> Next {
    let purse = purse_max_of(r.w, r.p, r.w.island_ref_view().as_ref());
    let note = if price > purse {
        fill(r.say("Beutel fasst nur {n}"), purse)
    } else if price > r.p.gold {
        fill(r.say("Dir fehlen {n} Gold"), price - r.p.gold)
    } else {
        String::new()
    };
    Next {
        price: r.price(
            &Cost {
                gold: price,
                ..Cost::default()
            },
            0,
        ),
        note,
        ..Next::default()
    }
}

/// Die Stärke des Tiers in einem Satz: seine Fähigkeit, sonst was es dem Pferd voraushat.
#[allow(clippy::cast_possible_truncation)]
fn strength(r: &Reader, e: &MountEntry, p: Power, horse: Power) -> String {
    let more = |v: f64, base: f64| ((v / base - 1.0) * 100.0).round() as i64;
    let (tempo, stamina) = (more(p.tempo, horse.tempo), more(p.stamina, horse.stamina));
    let Some(a) = &e.ability else {
        return match (tempo > 0, stamina > 0) {
            (true, true) => fill(r.say("{n} % schneller und ausdauernder"), tempo),
            (true, false) => fill(r.say("{n} % schneller im Galopp"), tempo),
            (false, true) if stamina == 100 => r.say("Hält doppelt so lange durch").to_string(),
            (false, true) => fill(r.say("Hält {n} % länger durch"), stamina),
            (false, false) => String::new(),
        };
    };
    match a {
        MountAbility::ForestRest { factor } if *factor == 2.0 => {
            r.say("Erholt sich im Wald doppelt so schnell").to_string()
        }
        MountAbility::ForestRest { factor } => {
            let times = factor.to_string().replace('.', r.say(","));
            r.say("Erholt sich im Wald {n}-mal so schnell").replace("{n}", &times)
        }
        MountAbility::Heal { .. } => r.say("Heilt Leute in seiner Nähe").to_string(),
        MountAbility::Trample { .. } => r.say("Rennt Gegner im Galopp um").to_string(),
        MountAbility::Chill { .. } => r.say("Gegner vor ihm werden langsamer").to_string(),
        MountAbility::NightRun { factor } => fill(r.say("Läuft nachts {n} % schneller"), more(*factor, 1.0)),
        MountAbility::Embers { .. } => r.say("Zieht eine Glutspur").to_string(),
        MountAbility::TirelessNight {} => r.say("Galoppiert nachts, ohne zu ermüden").to_string(),
    }
}
