//! Der zweite Teil des Drehbuchs: Jede Klasse zeigt ihre Zauber auf einer Lichtung, danach fällt der Häuptling im Wald. Der
//! König wirkt die Fertigkeiten mit den Regeln der Simulation; die Bühne sorgt nur dafür, dass genug Gegner da sind und zur
//! rechten Zeit fallen.

use k3c_sim::state::PlayerCommand;

use super::set::{Set, glade_x, lair_x, wall_x};
use super::shots::{Anchor, Shot, ride, still};
use crate::view::frame::Tone;

/// Der Endboss der Oberwelt.
const CHIEF: &str = "forestChieftain";
/// B-1521: So nah (Units) muss ein Gegner stehen, damit der König zuschlägt.
pub(super) const STRIKE: f64 = 2.0;

/// Befehl: Fertigkeit im Platz `slot` (1 … 4).
fn cast(slot: i64) -> PlayerCommand {
    PlayerCommand { skill: slot, ..still() }
}

/// Lichtung ohne Bäume im Blick, König in der Mitte mit Blick nach rechts.
fn glade(s: &mut Set, skills: [&str; 4]) -> f64 {
    s.quiet();
    let x = glade_x(s.world());
    s.clear(x - 7.0, x + 13.0);
    s.raze(x - 7.0, x + 30.0);
    s.king(x, 1);
    s.school(skills);
    x
}

/// Tank: Eisenwall hält die Meute auf, Spott zieht sie an, der Schildstoß wirft sie zurück.
pub(super) const TANK: Shot = Shot {
    ticks: 230,
    prerun: 10,
    hours: [3.42, 3.45],
    cam: [Anchor::Glade(1.0), Anchor::Glade(3.0)],
    zoom: [1.35, 1.7],
    tone: Tone::Duel,
    line: [
        "Da stellt sich der Tank vor die Seinen und weicht keinen Schritt.",
        "Then the tank steps in front of his people, and does not yield an inch.",
    ],
    set: |s| {
        let x = glade(s, ["ironWall", "taunt", "shieldBash", "lastStand"]);
        s.foes("goblin", &[x + 9.0, x + 11.0, x + 13.5]);
        s.foes("greed", &[x + 10.0, x + 12.4, x + 15.0]);
    },
    act: |s, t| {
        if t == 190 {
            s.weaken(1.0);
        }
        match t {
            24..=26 => cast(1),
            96..=98 => cast(2),
            // Der Stoß reicht nur zwei Units weit
            150..=186 if s.foe_within(1.9) => cast(3),
            _ => PlayerCommand {
                attack: t > 186 && t % 24 == 0 && s.foe_ahead(STRIKE),
                ..still()
            },
        }
    },
};

/// Zauberer: Feuerball, Eiswall, Gewitter.
pub(super) const MAGE: Shot = Shot {
    ticks: 270,
    prerun: 10,
    hours: [3.45, 3.49],
    cam: [Anchor::Glade(4.0), Anchor::Glade(5.0)],
    zoom: [1.5, 1.05],
    tone: Tone::Duel,
    line: [
        "Der Zauberer ruft Feuer, Eis und Sturm, bis die Nacht taghell wird.",
        "The mage calls fire, ice and storm, until the night is bright as day.",
    ],
    set: |s| {
        let x = glade(s, ["fireball", "iceWall", "lightningStorm", "meteor"]);
        s.foes("greed", &[x + 10.0, x + 11.0, x + 12.2]);
    },
    act: |s, t| {
        let x = glade_x(s.world());
        match t {
            0..=38 => s.harden(),
            // Einschlag 0,62 Sekunden nach dem Wirken
            39 => s.slay(16.0),
            44 => s.foes("goblin", &[x + 14.0, x + 15.8, x + 17.4]),
            134 => s.weaken(16.0), // der Sturm braucht gut anderthalb Sekunden
            _ => {}
        }
        match t {
            20..=22 => cast(1),
            // Der Eiswall reicht acht Units weit
            60..=124 if s.foe_within(7.8) => cast(2),
            130..=132 => cast(3),
            _ => still(),
        }
    },
};

/// Heiler an der Mauer: Göttlicher Schild, dann heilt er erst einen Krieger, zuletzt alle.
pub(super) const HEALER: Shot = Shot {
    ticks: 210,
    prerun: 30,
    hours: [3.49, 3.52],
    cam: [Anchor::Wall(-4.5), Anchor::Wall(-3.0)],
    zoom: [1.4, 1.65],
    tone: Tone::Duel,
    line: [
        "Der Heiler hält seine Hand über alles, was lebt.",
        "The healer holds a hand over everything that lives.",
    ],
    set: |s| {
        s.quiet();
        s.build(4);
        let wall = wall_x(s.world());
        s.clear(wall - 3.0, wall + 22.0);
        s.king(wall - 6.0, 1);
        s.school(["divineShield", "groupHeal", "heal", "resurrection"]);
        s.folk("archer", &[wall - 2.0, wall - 3.4, wall - 4.9]);
        s.folk("warrior", &[wall - 1.0, wall - 2.6]);
        s.foes("goblin", &[wall + 9.0, wall + 11.0, wall + 14.0]);
    },
    act: |s, t| {
        match t {
            76 | 138 => s.wound(0.4),
            110 => s.weaken(1.0),
            _ => {}
        }
        match t {
            20..=22 => cast(1),
            78..=80 => cast(3),
            140..=142 => cast(2),
            _ => still(),
        }
    },
};

/// Dieb: Er verschwindet im Rauch, die Goblins laufen an ihm vorbei, dann sticht er von hinten zu.
pub(super) const THIEF: Shot = Shot {
    ticks: 210,
    prerun: 10,
    hours: [3.52, 3.55],
    cam: [Anchor::Glade(3.0), Anchor::Glade(-0.5)],
    zoom: [1.4, 1.75],
    tone: Tone::Duel,
    line: [
        "Und der Dieb? Den sieht man erst, wenn es zu spät ist.",
        "And the thief? You only see him when it is too late.",
    ],
    set: |s| {
        let x = glade(s, ["smokeBomb", "backstab", "", ""]);
        s.foes("goblin", &[x + 17.5, x + 20.5]); // so nah, dass der Stich deutlich vor der Abblende trifft
    },
    act: |s, t| {
        // Erst wenn sie vorbei sind: Geschwächte Goblins fliehen zum Portal (B-1425) und kämen nie am König vorbei.
        if s.foe_passed() {
            s.weaken(10.0); // der Stich genügt
        }
        match t {
            22..=24 => cast(1),
            // Er wendet das Pferd zum Rücken des Goblins
            40.. if s.foe_passed() => PlayerCommand {
                move_x: -0.3,
                ..cast(2)
            },
            _ => still(),
        }
    },
};

/// Tief im Wald: Der König kommt von der Burg her und steht vor dem Häuptling.
pub(super) const BOSS_LAIR: Shot = Shot {
    ticks: 240,
    prerun: 4,
    hours: [3.55, 3.57],
    cam: [Anchor::Lair(13.0), Anchor::Lair(3.0)],
    zoom: [1.0, 1.35],
    tone: Tone::Boss,
    line: [
        "Nur einer fürchtet sie nicht. Tief im Wald wartet der Häuptling.",
        "Only one does not fear them. Deep in the forest, the chieftain is waiting.",
    ],
    set: |s| {
        s.quiet();
        let x = lair_x(s.world());
        s.clear(x - 5.0, x + 26.0);
        s.raze(x - 7.0, x + 30.0);
        s.king(x + 19.0, -1);
        s.boss(CHIEF, x);
        s.folk("archer", &[x + 21.0, x + 22.6, x + 24.2]);
        s.folk("warrior", &[x + 17.8, x + 23.0]);
    },
    act: |s, _| {
        let x = lair_x(s.world());
        if s.king_x() > x + 8.5 {
            ride(-0.8, false)
        } else {
            still()
        }
    },
};

/// Der Kampf: Schild, Feuerball, Gewitter, zuletzt der Meteor.
pub(super) const BOSS_FIGHT: Shot = Shot {
    ticks: 440,
    prerun: 6,
    hours: [3.57, 3.72],
    cam: [Anchor::Lair(4.0), Anchor::Lair(3.0)],
    zoom: [1.45, 1.2],
    tone: Tone::Boss,
    line: ["", ""],
    set: |s| {
        s.quiet();
        let x = lair_x(s.world());
        s.clear(x - 5.0, x + 16.0);
        s.king(x + 8.5, -1);
        s.boss(CHIEF, x);
        s.school(["divineShield", "fireball", "lightningStorm", "meteor"]);
        s.folk("archer", &[x + 10.6, x + 12.2, x + 13.8]);
        s.folk("warrior", &[x + 5.0, x + 6.4]);
    },
    act: |s, t| {
        // Er steht, bis der Meteor 1,35 Sekunden nach dem Wirken einschlägt
        match t {
            ..=340 => s.harden(),
            341 => s.slay(16.0),
            _ => {}
        }
        // beim Meteor sieht er den Häuptling an
        if (296..=340).contains(&t) {
            s.face_foe();
        }
        match t {
            30..=32 => cast(1),
            90..=92 => cast(2),
            170..=172 => cast(3),
            300..=302 => cast(4),
            _ => PlayerCommand {
                attack: t > 210 && t < 280 && t % 26 == 0 && s.foe_ahead(STRIKE),
                ..still()
            },
        }
    },
};
