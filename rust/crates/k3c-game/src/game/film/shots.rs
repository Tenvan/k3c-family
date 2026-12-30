//! Das Drehbuch: gut hundert Sekunden vom ersten Licht bis zum nächsten Morgen. Wege und Stellen hängen an Burg, Lager, Portal
//! und Mauer der Insel, nie an festen Koordinaten. Die Zauber der Klassen und der Kampf gegen den Endboss stehen in `duels.rs`.

use k3c_sim::state::PlayerCommand;

use super::duels::{BOSS_FIGHT, BOSS_LAIR, HEALER, MAGE, STRIKE, TANK, THIEF};
use super::set::{Set, camp_x, portal_x, wall_x};
use crate::view::frame::Tone;

/// Bezugspunkt der Kamera mit Abstand in Units.
#[derive(Clone, Copy, Debug)]
pub enum Anchor {
    Hub(f64),
    King(f64),
    Camp(f64),
    Portal(f64),
    Wall(f64),
    /// Lichtung der Zauber (`set::glade_x`)
    Glade(f64),
    /// Lichtung des Endbosses (`set::lair_x`)
    Lair(f64),
    /// das Tor rechts (`set::gate_x`)
    Gate(f64),
    /// Bauplatz einer Art (`set::site_x`)
    Site(&'static str, f64),
}

/// Eine Einstellung.
pub struct Shot {
    /// Dauer im Bild (30 = 1 s)
    pub ticks: i64,
    /// Takte unter Schwarz, damit alle in Bewegung sind
    pub prerun: i64,
    /// gezeigte Tageszeit am Anfang und am Ende
    pub hours: [f64; 2],
    pub cam: [Anchor; 2],
    /// Maßstab der Kamera am Anfang und am Ende (1 = wie im Spiel); die Kulisse braucht am Ende 1
    pub zoom: [f64; 2],
    pub tone: Tone,
    /// Zeile am unteren Rand, deutsch und englisch; leer = keine
    pub line: [&'static str; 2],
    pub set: fn(&mut Set),
    /// Auftritt je Takt (Vorlauf zählt negativ): Aufträge an die Bühne und der Befehl an den König
    pub act: fn(&mut Set, i64) -> PlayerCommand,
}

pub(super) fn ride(dir: f64, sprint: bool) -> PlayerCommand {
    PlayerCommand {
        move_x: dir,
        sprint,
        ..PlayerCommand::default()
    }
}

pub(super) fn still() -> PlayerCommand {
    PlayerCommand::default()
}

/// Alle Einstellungen in ihrer Reihenfolge.
pub const SHOTS: &[Shot] = &[
    RIDE, CAMP, GROWTH, SUNSET, PORTAL, WALL, TANK, MAGE, HEALER, THIEF, BOSS_LAIR, BOSS_FIGHT, MORNING,
];

/// Der König reitet durch den Morgenwald.
const RIDE: Shot = Shot {
    ticks: 285,
    prerun: 45,
    hours: [0.30, 0.62],
    cam: [Anchor::King(9.0), Anchor::King(3.0)],
    zoom: [1.0, 1.3],
    tone: Tone::World,
    line: [
        "Tief im Wald, wo der Fluss am leisesten fließt, reitet ein König und sucht eine neue Heimat.",
        "Deep in the forest, where the river runs quietest, a king rides out to find a new home.",
    ],
    set: |s| {
        s.quiet();
        let x = s.hub() - 150.0;
        s.king(x, 1);
    },
    act: |_, _| ride(1.0, false),
};

/// Am Lager heuert er die ersten Leute an.
const CAMP: Shot = Shot {
    ticks: 300,
    prerun: 60,
    hours: [0.95, 1.12],
    cam: [Anchor::Camp(-7.0), Anchor::Camp(1.0)],
    zoom: [1.25, 1.69],
    tone: Tone::World,
    line: [
        "An einem kleinen Feuer findet er Menschen, die nichts mehr haben als Hoffnung. Ein paar Münzen genügen, und sie folgen ihm.",
        "By a small fire he finds people who have nothing left but hope. A few coins are enough, and they follow him.",
    ],
    set: |s| {
        s.quiet();
        let camp = camp_x(s.world());
        s.king(camp - 27.0, 1);
        s.purse(12);
        s.folk("vagrant", &[camp - 2.4, camp + 1.8, camp + 3.6]);
    },
    act: |s, t| {
        let camp = camp_x(s.world());
        if s.king_x() < camp - 4.5 {
            return ride(1.0, false);
        }
        PlayerCommand {
            pay: t % 24 < 4 && t < 220,
            ..still()
        }
    },
};

/// Aus dem Feuer wächst die Burg, je Zeitsprung eine Stufe.
const GROWTH: Shot = Shot {
    ticks: 360,
    prerun: 30,
    hours: [1.25, 2.18],
    cam: [Anchor::Hub(-13.0), Anchor::Hub(9.0)],
    zoom: [1.0, 1.0],
    tone: Tone::World,
    line: [
        "Stein um Stein, Winter um Winter, wird aus dem Feuer eine Burg.",
        "Stone by stone, winter by winter, the fire becomes a castle.",
    ],
    set: |s| {
        s.quiet();
        let hub = s.hub();
        s.king(hub - 7.0, 1);
        s.folk("peasant", &[hub - 18.0, hub - 11.0, hub + 5.0, hub + 13.0, hub + 21.0]);
        s.folk("archer", &[hub + 26.0, hub - 24.0]);
    },
    act: |s, t| {
        match t {
            70 => s.raise(2, 14.0),
            160 => s.raise(3, 14.0),
            250 => s.raise(4, 14.0),
            _ => {}
        }
        ride(if (t / 90) % 2 == 0 { 0.35 } else { 0.0 }, false)
    },
};

/// Galopp nach Hause in der Abendsonne.
const SUNSET: Shot = Shot {
    ticks: 270,
    prerun: 45,
    hours: [2.28, 2.42],
    cam: [Anchor::King(10.0), Anchor::King(5.0)],
    zoom: [1.49, 1.0],
    tone: Tone::World,
    line: [
        "Doch jeden Abend, wenn die Sonne hinter den Bäumen versinkt, treibt er sein Pferd nach Hause.",
        "But every evening, when the sun sinks behind the trees, he spurs his horse for home.",
    ],
    set: |s| {
        s.quiet();
        s.build(4);
        let hub = s.hub();
        s.king(hub - 75.0, 1);
    },
    act: |_, _| ride(1.0, true),
};

/// Das Portal öffnet sich.
const PORTAL: Shot = Shot {
    ticks: 225,
    prerun: 20,
    hours: [3.05, 3.12],
    cam: [Anchor::Portal(-3.0), Anchor::Portal(-9.0)],
    zoom: [1.1, 1.69],
    tone: Tone::World,
    line: [
        "Denn mit der Nacht kommt die Gier. Und sie will nur eines: die Krone.",
        "For with the night comes the greed. And it wants only one thing: the crown.",
    ],
    set: |s| {
        s.quiet();
        let p = portal_x(s.world());
        s.foes("greed", &[p - 1.0, p, p + 1.2]);
    },
    act: |s, t| {
        let p = portal_x(s.world());
        if t > 0 && t % 34 == 0 {
            let unit = if t % 68 == 0 { "goblin" } else { "greed" };
            s.foes(unit, &[p]);
        }
        still()
    },
};

/// Die Mauer hält der ersten Welle stand.
const WALL: Shot = Shot {
    ticks: 330,
    prerun: 30,
    hours: [3.25, 3.42],
    cam: [Anchor::Wall(-4.0), Anchor::Wall(-1.8)],
    zoom: [1.25, 1.72],
    // B-1518: Hier trifft der Angriff auf die Mauer: die Kampfmusik setzt mit dem Bild ein.
    tone: Tone::Duel,
    line: ["", ""],
    set: |s| {
        s.quiet();
        s.build(4);
        let wall = wall_x(s.world());
        s.clear(wall - 3.0, wall + 22.0); // sonst kämpfen sie vor einem dunklen Stamm
        s.king(wall - 11.5, 1); // zwischen zwei Fackeln, nicht vor dem Turm
        s.folk("archer", &[wall - 2.0, wall - 3.4, wall - 4.9, wall - 6.2]);
        s.folk("warrior", &[wall - 1.0, wall - 9.0]);
        s.foes(
            "greed",
            &[wall + 13.0, wall + 15.5, wall + 18.0, wall + 21.0, wall + 23.5],
        );
        s.foes("goblin", &[wall + 17.0, wall + 26.0]);
    },
    act: |s, t| {
        let wall = wall_x(s.world());
        if t == 150 {
            s.foes("wolf", &[wall + 24.0, wall + 27.0]);
        }
        PlayerCommand {
            attack: t > 200 && t % 30 == 0 && s.foe_ahead(STRIKE),
            ..still()
        }
    },
};

/// Der nächste Morgen; diese Einstellung läuft als Kulisse des Menüs weiter.
const MORNING: Shot = Shot {
    ticks: 270,
    prerun: 60,
    hours: [0.34, 0.58],
    cam: [Anchor::Hub(-17.0), Anchor::Hub(-9.0)],
    zoom: [1.35, 1.0],
    tone: Tone::Ending,
    line: ["", ""],
    set: |s| {
        s.quiet();
        s.build(4);
        let hub = s.hub();
        s.king(hub - 14.0, 1);
        s.folk("peasant", &[hub - 4.0, hub + 6.0, hub + 12.0]);
        s.folk("archer", &[hub + 3.0, hub - 10.0]);
        s.folk("warrior", &[hub + 8.0]);
    },
    act: |s, _| {
        let hub = s.hub();
        if s.king_x() < hub - 6.0 {
            ride(0.45, false)
        } else {
            still()
        }
    },
};
