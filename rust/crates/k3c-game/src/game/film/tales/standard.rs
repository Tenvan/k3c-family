//! Königswald: Der Rhein erzählt von seinen fünf Inseln, aus Tannen wird ein Dorf, und in der ersten Nacht kommen die Wölfe.

use crate::game::film::set::{gate_x, site_x};
use crate::game::film::shots::{Anchor, Shot, ride, still};
use crate::view::frame::Tone;

pub(super) const SHOTS: &[Shot] = &[RIVER, SEA, VILLAGE, STAIRS, GATE];

/// Ein Reiter am jungen Rhein hält sein Pferd an.
const RIVER: Shot = Shot {
    ticks: 213,
    prerun: 45,
    hours: [0.25, 0.5],
    cam: [Anchor::King(8.0), Anchor::King(2.0)],
    zoom: [1.0, 1.35],
    tone: Tone::World,
    line: [
        "Hoch in den Bergen, wo der Rhein noch ein junger Bach ist, hält ein Reiter sein Pferd an und lauscht.",
        "High in the mountains, where the Rhine is still a young stream, a rider reins in his horse and listens.",
    ],
    set: |s| {
        s.quiet();
        let x = s.hub() - 112.0;
        s.king(x, 1);
    },
    act: |s, _| {
        let goal = s.hub() - 92.0;
        s.go(goal, 0.6)
    },
};

/// Er folgt dem Wasser, das vom Meer erzählt.
const SEA: Shot = Shot {
    ticks: 209,
    prerun: 0,
    hours: [0.6, 0.95],
    cam: [Anchor::King(3.0), Anchor::King(9.0)],
    zoom: [1.3, 0.95],
    tone: Tone::World,
    line: [
        "Das Wasser erzählt von fünf Inseln auf seinem Weg und von dem Meer, das hinter der letzten wartet.",
        "The water speaks of five islands along its way, and of the sea that waits behind the last of them.",
    ],
    set: |s| {
        s.quiet();
        let x = s.hub() - 92.0;
        s.king(x, 1);
    },
    act: |_, _| ride(1.0, false),
};

/// Aus gefällten Tannen wird ein Dorf.
const VILLAGE: Shot = Shot {
    ticks: 224,
    prerun: 0,
    hours: [1.2, 2.1],
    cam: [Anchor::Hub(-13.0), Anchor::Hub(5.0)],
    zoom: [1.1, 1.0],
    tone: Tone::World,
    line: [
        "Doch kein Schiff baut sich allein. Also ruft er Menschen zu sich, und aus gefällten Tannen wird ein Dorf.",
        "But no ship builds itself. So he calls people to him, and out of felled pines there grows a village.",
    ],
    set: |s| {
        s.quiet();
        let hub = s.hub();
        s.king(hub - 37.0, 1);
        s.folk("peasant", &[hub - 20.0, hub - 8.0, hub + 5.0, hub + 14.0]);
        s.folk("craftsman", &[hub - 11.0, hub + 9.0]);
    },
    act: |s, t| {
        match t {
            50 => s.grow(1),
            190 => s.grow(2),
            _ => {}
        }
        let goal = s.hub() - 4.0;
        s.go(goal, 0.6)
    },
};

/// Die alte Treppe unter den Wurzeln.
const STAIRS: Shot = Shot {
    ticks: 227,
    prerun: 0,
    hours: [2.3, 2.6],
    cam: [Anchor::Site("stairsDown", -1.0), Anchor::Site("stairsDown", 0.5)],
    zoom: [1.3, 1.75],
    tone: Tone::World,
    line: [
        "Unter dem Wald führen alte Treppen in die Tiefe, und niemand weiß, wer sie einst gebaut hat.",
        "Beneath the forest, old stairs lead down into the deep, and no one knows who built them long ago.",
    ],
    set: |s| {
        s.quiet();
        s.town(2);
        let x = site_x(s.world(), "stairsDown");
        s.king(x - 9.0, 1);
    },
    act: |s, _| {
        let goal = site_x(s.world(), "stairsDown") - 3.0;
        s.go(goal, 0.3)
    },
};

/// Die Wölfe kommen, und er steht am Tor.
const GATE: Shot = Shot {
    ticks: 240,
    prerun: 0,
    hours: [3.2, 3.4],
    cam: [Anchor::Gate(2.0), Anchor::Gate(5.0)],
    zoom: [1.15, 1.5],
    tone: Tone::Duel,
    line: [
        "Und wenn die Wölfe kommen, steht er am Tor, denn hinter ihm schläft ein Dorf zum ersten Mal ohne Angst.",
        "And when the wolves come, he stands at the gate, for behind him a village sleeps without fear for the first time.",
    ],
    set: |s| {
        s.quiet();
        s.town(4);
        let gate = gate_x(s.world());
        s.king(gate - 3.0, 1);
        s.folk("archer", &[gate - 0.8, gate - 5.0, gate - 6.5]);
        s.folk("warrior", &[gate - 8.0, gate - 9.5]);
        s.foes("wolf", &[gate + 17.0, gate + 24.0, gate + 32.0, gate + 39.0]);
        for wolf in &mut s.world().enemies {
            wolf.hp = 1.0; // ein Pfeil genügt, keiner kommt am Tor vorbei
        }
    },
    act: |_, _| still(),
};
