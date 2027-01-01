//! Ägypten: Ein Reiter folgt dem großen Fluss, eine Stadt aus Stein entsteht, und nachts wacht die Sphinx.

use crate::game::film::set::{gate_x, portal_x, site_x};
use crate::game::film::shots::{Anchor, Shot, ride, still};
use crate::view::frame::Tone;

pub(super) const SHOTS: &[Shot] = &[RIVER, CITY, GAUGE, SAND, SPHINX];

/// Auf dem Kamel am Fluss entlang.
const RIVER: Shot = Shot {
    ticks: 206,
    prerun: 45,
    hours: [0.3, 0.7],
    cam: [Anchor::King(9.0), Anchor::King(3.0)],
    zoom: [1.0, 1.3],
    tone: Tone::World,
    line: [
        "Ein Reiter folgt dem großen Fluss von der Quelle an, denn wo Wasser ist, können Menschen leben.",
        "A rider follows the great river from its source, for where there is water, people can live.",
    ],
    set: |s| {
        s.quiet();
        s.fair();
        let x = s.hub() - 110.0;
        s.king(x, 1);
    },
    act: |_, _| ride(0.8, false),
};

/// Stadt und Sonnentempel wachsen im Mittagslicht.
const CITY: Shot = Shot {
    ticks: 194,
    prerun: 0,
    hours: [1.2, 1.85],
    cam: [Anchor::Hub(-14.0), Anchor::Hub(-54.0)],
    zoom: [1.0, 1.2],
    tone: Tone::Feast,
    line: [
        "Bald steht dort eine Stadt aus Stein, und in ihrem Tempel sammelt sich das Licht der Sonne.",
        "Soon a city of stone stands there, and in its temple the light of the sun is gathered.",
    ],
    set: |s| {
        s.quiet();
        s.fair();
        let hub = s.hub();
        s.king(hub - 59.0, 1);
        s.folk("peasant", &[hub - 8.0, hub + 5.0, hub - 22.0, hub - 40.0, hub - 47.0]);
    },
    act: |s, t| {
        match t {
            25 => s.grow(2),
            70 => s.grow(4),
            _ => {}
        }
        s.world().special.sun = 1.0;
        let goal = s.hub() - 50.0;
        s.go(goal, 0.4)
    },
};

/// Am Nilpegel: Abends steigt das Wasser, mit der Nacht tritt der Fluss über die Ufer.
const GAUGE: Shot = Shot {
    ticks: 233,
    prerun: 0,
    hours: [2.6, 3.02],
    cam: [Anchor::Site("nileGauge", -3.0), Anchor::Site("nileGauge", 0.0)],
    zoom: [1.25, 1.65],
    tone: Tone::Feast,
    line: [
        "Der Nilpegel zählt die Nächte bis zur Flut, denn am Tag danach bringt jeder gepflanzte Baum das Doppelte.",
        "The Nile gauge counts the nights until the flood, for on the day after, every planted tree yields double.",
    ],
    set: |s| {
        s.quiet();
        s.storm();
        s.town(4);
        let x = site_x(s.world(), "nileGauge");
        s.king(x - 8.0, 1);
        s.folk("peasant", &[x + 3.5, x + 6.0]);
    },
    act: |s, t| {
        if t == 40 || t == 130 {
            s.tell("nileGauge", "nileGauge");
        }
        let goal = site_x(s.world(), "nileGauge") - 4.0;
        s.go(goal, 0.3)
    },
};

/// Im Sandsturm kommen Skorpione und dann die Gier aus dem Portal.
const SAND: Shot = Shot {
    ticks: 225,
    prerun: 0,
    hours: [3.05, 3.15],
    cam: [Anchor::Portal(-3.0), Anchor::Portal(-9.0)],
    zoom: [1.15, 1.6],
    tone: Tone::World,
    line: [
        "Wenn es dunkel wird, bewegt sich der Sand. Erst kommen die Skorpione, und dann kommt die Gier.",
        "When darkness falls, the sand begins to move. First come the scorpions, and then comes the greed.",
    ],
    set: |s| {
        s.quiet();
        s.storm();
        s.town(4);
        s.omen_night("sandstorm");
        let p = portal_x(s.world());
        s.clear(p - 26.0, p + 10.0);
        let hub = s.hub();
        s.king(hub + 4.0, 1); // außer Sicht
    },
    act: |s, t| {
        let p = portal_x(s.world());
        match t {
            20 | 50 | 80 => s.foes("wolf", &[p]),
            115 | 140 | 165 | 190 => s.foes("greed", &[p]),
            _ => {}
        }
        still()
    },
};

/// Die Sphinx vertreibt die Meute.
const SPHINX: Shot = Shot {
    ticks: 256,
    prerun: 0,
    hours: [3.2, 3.4],
    cam: [Anchor::Gate(-2.0), Anchor::Gate(2.0)],
    zoom: [1.3, 1.15],
    tone: Tone::Duel,
    line: [
        "Doch über das Tor wacht die Sphinx. Einmal in jeder Nacht genügt ihr Blick, und die Meute flieht in die Dunkelheit.",
        "But the sphinx watches over the gate. Once each night, a single look from her sends the pack fleeing into the dark.",
    ],
    set: |s| {
        s.quiet();
        s.storm();
        s.town(4);
        s.omen_night("sandstorm");
        s.world().special.sphinx_night = 0;
        let gate = gate_x(s.world());
        s.king(gate - 10.0, 1);
        s.folk("archer", &[gate - 2.0, gate - 11.5]);
        s.foes("wolf", &[gate + 21.0, gate + 23.0, gate + 25.0]);
        s.foes("greed", &[gate + 19.0, gate + 22.0, gate + 24.0]);
    },
    act: |_, _| still(),
};
