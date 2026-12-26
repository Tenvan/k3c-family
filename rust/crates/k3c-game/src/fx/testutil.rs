//! Hilfen der Tests des Pakets fx (Leitfaden § 6).

use std::cell::RefCell;
use std::rc::Rc;

use serde_json::Value;

use k3c_platform::TexId;
use k3c_sim::state::{Player, World};

use super::spells_recipes::RECIPES;
use super::{Fx, new};
use crate::art::brush::UNIT;
use crate::art::effect_sheets::NEEDED;
use crate::art::{Clip, Config, Library, Painted};
use crate::view::frame::{Event, Frame, Seat, Stage};

/// Ein Drawer ohne Grafik und mit fester (leerer) Aura-Quelle: `aura_of` ist bis RU18 ein Platzhalter.
pub fn new_fx() -> Fx {
    new(None, Rc::new(|_, _| Vec::new()))
}

/// Die Stufe `index` mit einer Kopie der Welt w.
pub fn stage_of(index: i64, w: &World) -> Stage {
    Stage {
        index,
        world: Some(Rc::new(w.clone())),
        ..Stage::default()
    }
}

/// Ein Ereignis der Stufe `stage` mit den Daten v.
pub fn event_of(stage: i64, v: Value) -> Event {
    Event {
        stage,
        data: v.as_object().expect("Objekt").clone(),
        ..Event::default()
    }
}

/// Plätze im Blätterstapel von `painted_lib`; übrige wiederholen das letzte Blatt.
const SHEETS: usize = 80;

/// Bibliothek mit allen Blättern der Effekte und Zauber (20 Bilder je Sekunde, eine Sekunde lang) und einem gemalten Gierling.
pub fn painted_lib() -> Rc<RefCell<Library>> {
    let clip = Clip {
        tex: TexId(0),
        glow: Some(TexId(1)),
        frames: 20,
        fps: 20.0,
        w: 10.0,
        h: 10.0,
        columns: 4,
        foot: (5.0, 5.0),
        density: UNIT,
        stride: 0.0,
    };
    let mut all = NEEDED.to_vec();
    all.extend(RECIPES.iter().flat_map(|r| r.anims().into_iter().map(|a| (r.sheet, a))));
    all.extend([
        ("zauber/spott", "krone"),
        ("gegner/gier", "idle"),
        ("gegner/gier", "death"),
    ]);
    assert!(all.len() <= SHEETS, "{} Blätter", all.len());
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    lib.painted = Some(Rc::new(Painted::of(std::array::from_fn::<_, SHEETS, _>(|i| {
        let (id, anim) = all[i.min(all.len() - 1)];
        (id, anim, clip)
    }))));
    Rc::new(RefCell::new(lib))
}

/// Effekte einer gemalten Stufe.
pub fn painted_fx() -> Fx {
    new(Some(painted_lib()), Rc::new(|_, _| Vec::new()))
}

/// Zwei Könige: Kennung 3 am Ort 2, Kennung 4 am Ort 6, beide blicken nach rechts.
pub fn two_kings() -> World {
    let king = |(index, id, x)| Player {
        id,
        index,
        x,
        facing: 1,
        ..Player::default()
    };
    World {
        players: [(0, 3, 2.0), (1, 4, 6.0)].map(king).to_vec(),
        ..World::default()
    }
}

/// Ein Frame der gemalten Oberwelt zur Zeit `clock` mit den Ereignissen `events` in Stufe 0.
pub fn forest(clock: f64, w: &World, events: &[Value]) -> Frame {
    Frame {
        clock,
        stages: vec![Stage {
            level: "forest".into(),
            ..stage_of(0, w)
        }],
        seats: vec![Seat::default()],
        events: events.iter().map(|v| event_of(0, v.clone())).collect(),
        ..Frame::default()
    }
}

/// `skillCast` des Königs `by`.
pub fn cast_of(by: i64, skill: &str, x: f64, radius: f64) -> Value {
    serde_json::json!({"type": "skillCast", "from": by, "skill": skill, "x": x, "radius": radius})
}
