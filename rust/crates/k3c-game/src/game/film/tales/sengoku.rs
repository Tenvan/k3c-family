//! Sengoku: Nach dem Krieg wächst eine Burg mit Laternen und Teehaus. Im Taifun ruft die große Trommel alle an ein Tor.

use crate::game::film::set::{gate_x, site_x};
use crate::game::film::shots::{Anchor, Shot, ride, still};
use crate::view::frame::Tone;
use k3c_sim::state::PlayerCommand;

pub(super) const SHOTS: &[Shot] = &[SILENCE, LANTERNS, DOJO, TYPHOON, DRUM];

/// Im Morgendunst aus dem Wald vor die stillen Reisfelder.
const SILENCE: Shot = Shot {
    ticks: 233,
    prerun: 45,
    hours: [0.1, 0.4],
    cam: [Anchor::King(9.0), Anchor::King(3.0)],
    zoom: [0.95, 1.3],
    tone: Tone::World,
    line: [
        "Der Krieg ist über die Reisfelder gezogen. In die Stille danach reitet einer, der eine Krone trägt.",
        "War has passed over the rice fields. Into the silence it left behind rides someone who wears a crown.",
    ],
    set: |s| {
        s.quiet();
        s.fair();
        let x = s.hub() - 75.0; // aus dem Wald vor die Reisterrassen, das erste Haus bleibt noch außerhalb
        s.king(x, 1);
    },
    act: |_, _| ride(0.7, false),
};

/// Die Burg wächst, Laternen steigen, das Teehaus hat Gäste.
const LANTERNS: Shot = Shot {
    ticks: 270,
    prerun: 0,
    hours: [2.1, 2.5],
    cam: [Anchor::Hub(-9.0), Anchor::Hub(-61.0)],
    zoom: [1.0, 1.1],
    tone: Tone::Feast,
    line: [
        "Bald wächst dort eine neue Burg, Laternen steigen in den Abend, und im Teehaus dampft der erste Tee.",
        "Soon a new castle rises there, lanterns drift into the evening, and in the tea house the first tea is steaming.",
    ],
    set: |s| {
        s.quiet();
        s.fair();
        let hub = s.hub();
        s.king(hub - 60.0, 1);
        s.folk("peasant", &[hub - 7.0, hub + 6.0, hub - 24.0, hub - 60.0, hub - 67.0]);
    },
    act: |s, t| {
        match t {
            20 => s.grow(2),
            65 => s.grow(4),
            _ => {}
        }
        s.world().special.guest = true;
        let goal = s.hub() - 57.0;
        s.go(goal, 0.3)
    },
};

/// Neue Klingen im Dojo: Zwei Krieger holen sich ein Katana, während die Wolken des Taifuns aufziehen.
const DOJO: Shot = Shot {
    ticks: 209,
    prerun: 0,
    hours: [2.5, 2.75],
    cam: [Anchor::Site("ninjaDojo", 2.0), Anchor::Site("ninjaDojo", 0.0)],
    zoom: [1.75, 2.5],
    tone: Tone::World,
    line: [
        "Im Dojo liegen neue Klingen bereit, und wer ein Katana nimmt, kämpft von nun an wie ein Schatten.",
        "In the dojo new blades are waiting, and whoever takes up a katana fights like a shadow from then on.",
    ],
    set: |s| {
        s.quiet();
        s.storm();
        s.town(4);
        let x = site_x(s.world(), "ninjaDojo");
        s.king(x - 5.0, 1);
        s.arm("ninjaDojo", 3);
        s.folk("warrior", &[x + 9.0, x + 14.0]);
    },
    act: |_, _| still(),
};

/// Der Taifun und die Feinde im Regen.
const TYPHOON: Shot = Shot {
    ticks: 213,
    prerun: 0,
    hours: [3.1, 3.2],
    cam: [Anchor::Gate(15.0), Anchor::Gate(9.0)],
    zoom: [1.15, 1.5],
    tone: Tone::World,
    line: [
        "Dann kommt der Taifun. Jeder Schritt wird schwer, und durch den Regen nähern sich die Feinde.",
        "Then comes the typhoon. Every step grows heavy, and through the rain the enemy draws near.",
    ],
    set: |s| {
        s.quiet();
        s.town(4);
        s.storm();
        let gate = gate_x(s.world());
        let drum = site_x(s.world(), "drumTower");
        s.king(drum - 0.6, 1);
        s.foes("goblin", &[gate + 21.0, gate + 24.0, gate + 28.0]);
        s.foes("greed", &[gate + 22.5, gate + 26.0, gate + 31.0]);
    },
    act: |_, _| still(),
};

/// Die große Trommel ruft alle an das bedrohte Tor.
const DRUM: Shot = Shot {
    ticks: 213,
    prerun: 0,
    hours: [3.25, 3.4],
    cam: [Anchor::Site("drumTower", 1.0), Anchor::Gate(3.0)],
    zoom: [1.35, 1.2],
    tone: Tone::Duel,
    line: [
        "Da schlägt die große Trommel, und alle, die kämpfen können, laufen zu dem Tor, das sie braucht.",
        "Then the great drum sounds, and everyone who can fight runs to the gate that needs them.",
    ],
    set: |s| {
        s.quiet();
        s.town(4);
        s.storm();
        let gate = gate_x(s.world());
        let drum = site_x(s.world(), "drumTower");
        s.king(drum - 0.6, 1);
        s.purse(12);
        (s.world().special.drum_left, s.world().special.drum_wait) = (0.0, 0.0);
        s.folk("warrior", &[drum - 9.0, drum - 7.4, drum + 4.0]);
        s.folk("archer", &[drum - 11.0, drum - 5.8, drum + 6.0]);
        s.folk("ninja", &[drum - 13.0]);
        s.foes("goblin", &[gate + 16.0, gate + 19.0, gate + 23.0]);
        s.foes("greed", &[gate + 17.5, gate + 21.0]);
    },
    act: |_, t| PlayerCommand {
        pay: (30..33).contains(&t),
        ..still()
    },
};
