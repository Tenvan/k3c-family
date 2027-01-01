//! Britannien: Ein Reiter kommt aus dem Nebel und findet das Schwert im Stein. Ob es sich löst, zeigt der Film nicht.

use crate::game::film::set::site_x;
use crate::game::film::shots::{Anchor, Shot, ride, still};
use crate::view::frame::Tone;

pub(super) const SHOTS: &[Shot] = &[MIST, STONE, TABLE, WIZARD, MOON];

/// Auf dem Einhorn aus dem Nebel, kurz vor dem Morgen.
const MIST: Shot = Shot {
    ticks: 218,
    prerun: 45,
    hours: [3.8, 3.97],
    cam: [Anchor::King(10.0), Anchor::King(3.0)],
    zoom: [1.0, 1.35],
    tone: Tone::World,
    line: [
        "Vor den weißen Klippen liegt dichter Nebel, und aus diesem Nebel kommt ein Reiter mit einer Krone.",
        "Thick mist lies before the white cliffs, and out of that mist comes a rider with a crown.",
    ],
    set: |s| {
        s.quiet();
        s.omen_night("fog");
        let x = s.hub() - 79.0;
        s.king(x, 1);
    },
    act: |_, _| ride(0.7, false),
};

/// Das Schwert im Stein im Morgenlicht.
const STONE: Shot = Shot {
    ticks: 227,
    prerun: 0,
    hours: [0.3, 0.6],
    cam: [Anchor::Site("swordStone", -7.0), Anchor::Site("swordStone", -1.5)],
    zoom: [1.2, 1.7],
    tone: Tone::World,
    line: [
        "Er findet ein Schwert in einem Stein. Man sagt, nur in einer Nacht mit rotem Mond gibt er es frei.",
        "He finds a sword held in a stone. They say it will only let go on a night when the moon is red.",
    ],
    set: |s| {
        s.quiet();
        s.alone("swordStone");
        let x = site_x(s.world(), "swordStone");
        s.king(x - 13.0, 1);
    },
    act: |s, _| {
        let goal = site_x(s.world(), "swordStone") - 3.0;
        s.go(goal, 0.45)
    },
};

/// Eine Halle und der runde Tisch.
const TABLE: Shot = Shot {
    ticks: 191,
    prerun: 0,
    hours: [1.2, 1.9],
    cam: [Anchor::Hub(-15.0), Anchor::Hub(-56.0)],
    zoom: [1.0, 1.35],
    tone: Tone::World,
    line: [
        "Also baut er eine Halle und einen runden Tisch, an dem keiner höher sitzt als der andere.",
        "So he builds a hall, and a round table at which no one sits higher than anyone else.",
    ],
    set: |s| {
        s.quiet();
        let hub = s.hub();
        s.king(hub - 34.0, -1);
        s.folk("peasant", &[hub - 8.0, hub + 6.0, hub - 24.0]);
        let count = s.world().troops.len();
        s.folk("warrior", &[hub - 50.0, hub - 52.0, hub - 58.0, hub - 60.0]);
        for t in s.world().troops.iter_mut().skip(count) {
            t.hero = "roundTable".to_string();
        }
    },
    act: |s, t| {
        match t {
            20 => s.grow(2),
            65 => s.grow(4),
            _ => {}
        }
        let goal = s.hub() - 48.0;
        s.go(goal, 0.75)
    },
};

/// Der Zauberer am Fernrohr.
const WIZARD: Shot = Shot {
    ticks: 215,
    prerun: 0,
    hours: [2.55, 2.9],
    cam: [Anchor::Site("wizardTower", -3.0), Anchor::Site("wizardTower", -3.5)],
    zoom: [1.1, 1.4],
    tone: Tone::World,
    line: [
        "Abends steht ein Zauberer auf seinem Turm und liest in den Sternen, woher die Nacht kommen wird.",
        "In the evening a wizard stands in his tower and reads in the stars where the night will come from.",
    ],
    set: |s| {
        s.quiet();
        s.town(4);
        let x = site_x(s.world(), "wizardTower");
        s.king(x - 5.0, 1);
    },
    act: |s, t| {
        s.world().special.omen = Some(1.0);
        if t == 110 {
            s.tell("omen", "wizardTower");
        }
        still()
    },
};

/// Die Nacht des roten Mondes: Er legt die Hand an den Griff.
const MOON: Shot = Shot {
    ticks: 216,
    prerun: 0,
    hours: [3.2, 3.45],
    cam: [Anchor::Site("swordStone", 4.0), Anchor::Site("swordStone", 0.5)],
    zoom: [1.15, 1.8],
    tone: Tone::World,
    line: [
        "Und dann färbt sich der Mond rot. Er reitet zu dem Schwert zurück und legt die Hand an den Griff.",
        "And then the moon turns red. He rides back to the sword, and lays his hand upon the hilt.",
    ],
    set: |s| {
        s.quiet();
        s.town(4);
        s.omen_night("bloodMoon");
        let x = site_x(s.world(), "swordStone");
        s.king(x + 14.0, -1);
    },
    act: |s, _| {
        let goal = site_x(s.world(), "swordStone") + 1.4;
        s.go(goal, 0.5)
    },
};
