//! NW8.3: Das Kartenpaket wird erst in der Nähe des fertigen Schiffs angefragt, für jeden der beiden Spieler.

use std::rc::Rc;

use super::near_ship;
use crate::hud::seachart_camera::camera_target;
use crate::hud::seachart_state::ChartSeat;
use crate::hud::seekarte::SeaView;
use crate::local::route::{load_world_def, route_of_def};
use crate::view::frame::{Frame, RouteIsland, Seat, Stage};
use crate::view::input::{Action, DeviceID, DeviceKind};
use k3c_data::scenes_sea::sea_chart;
use k3c_sim::island::WorldDef;
use k3c_sim::state::{Player, Site, SwitchState, SwitchTarget, World};

fn frame(second_x: f64, open: Option<bool>) -> Frame {
    let player = |index: i64, x: f64| Player {
        index,
        id: index + 1,
        x,
        ..Player::default()
    };
    let world = World {
        players: vec![player(0, 0.0), player(1, second_x)],
        sites: vec![Site {
            kind: "ship".to_string(),
            x: 100.0,
            ..Site::default()
        }],
        island_switch: open.map(|open| SwitchState {
            open,
            ..SwitchState::default()
        }),
        ..World::default()
    };
    let seat = |player: i64| Seat {
        player,
        device: DeviceID::new(DeviceKind::Keyboard, 0),
        monarch: player,
        stage: 0,
        lost: false,
    };
    Frame {
        stages: vec![Stage {
            index: 0,
            level: "forest".to_string(),
            world: Some(Rc::new(world)),
            ..Stage::default()
        }],
        seats: vec![seat(0), seat(1)],
        ..Frame::default()
    }
}

#[test]
fn nur_nahe_am_fertigen_schiff() {
    assert!(!near_ship(&frame(0.0, Some(true)), 30.0), "beide fern");
    assert!(near_ship(&frame(75.0, Some(true)), 30.0), "Spieler 2 nähert sich");
    assert!(!near_ship(&frame(75.0, None), 30.0), "Schiff noch nicht fertig");
}

/// Die offene Karte an der Insel `done.last()` der Welt, mit den Zielen, die die Simulation dort nennt; `None` an der letzten.
fn halt(def: &WorldDef, route: &[RouteIsland], done: &[i64]) -> Option<(SeaView, Vec<i64>)> {
    let id = |i: i64| route[usize::try_from(i).unwrap()].id.clone();
    let targets = def.targets_from(*done.last()?, |i| done.contains(&i));
    let switch = SwitchState {
        open: true,
        manual: true,
        completed: done.iter().map(|&i| id(i)).collect(),
        targets: targets
            .iter()
            .map(|&i| SwitchTarget {
                id: id(i),
                ..SwitchTarget::default()
            })
            .collect(),
        ..SwitchState::default()
    };
    let mut sea = SeaView::default();
    sea.ask();
    sea.refresh("de", "xbox", Some(&switch), route);
    (!targets.is_empty()).then_some((sea, targets))
}

/// AC-03 über alle Welten: Von jedem Halt der Reise ist jede Insel der Welt mit Blättern ganz ins Bild zu holen, auch die
/// gesperrten; die Kamera kommt dort an und hält an den Enden.
#[test]
fn der_zeiger_holt_jede_insel_jeder_welt_ins_bild() {
    let rule = sea_chart().expect("sea-chart.json");
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/worlds");
    for (world, width) in ["standard", "sengoku", "nil", "britannien"]
        .into_iter()
        .flat_map(|w| [(w, 1920.0), (w, 3200.0)])
    {
        let def = load_world_def(Some(&dir), world).expect(world);
        let route = route_of_def(&def, world);
        let mut done = vec![0];
        while let Some((mut sea, targets)) = halt(&def, &route, &done) {
            let mut seat = ChartSeat::default();
            let (mut clock, mut seen) = (0.0, vec![false; route.len()]);
            for _ in 0..route.len() {
                sea.step(&[Action::Right]);
                sea.mark_cursor();
                seat.model.sync(rule, &sea, world, 1.0);
                let mut cam = 0.0;
                for _ in 0..240 {
                    clock += 1.0 / 60.0;
                    cam = seat.glide(&rule.camera, clock, false, width);
                }
                let [left, right] = seat.model.bounds;
                assert_eq!(
                    cam,
                    camera_target(seat.model.bounds, width, seat.model.pointed_x()),
                    "{world}"
                );
                if right - left > width {
                    assert!(cam >= left && cam + width <= right + 1e-6, "Halt an den Enden");
                }
                for (p, seen) in seat.model.places.iter().zip(&mut seen) {
                    *seen |= p.x - 200.0 * p.s >= cam && p.x + 200.0 * p.s <= cam + width;
                }
            }
            assert!(seen.iter().all(|s| *s), "{world}, Halt {done:?}, {width}: {seen:?}");
            done.push(targets[0]);
        }
        assert_eq!(done.len(), route.len(), "{world}: die Reise besucht jede Insel");
    }
}
