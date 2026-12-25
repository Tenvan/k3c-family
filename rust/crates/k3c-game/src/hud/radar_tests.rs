//! Tests zu `radar.rs` (Go hat keinen eigenen Test für `radar.go`; Stichproben der reinen Rechnung).

use super::radar::*;
use crate::view::cell::Camera;
use k3c_level::types::Entity;
use k3c_sim::state::{Enemy, Player, ResourceNode, Site, World};

#[test]
fn unit_pos_klemmt_und_nullbreite() {
    assert_eq!(unit_pos(50.0, 100.0), 0.5);
    assert_eq!(unit_pos(-5.0, 100.0), 0.0);
    assert_eq!(unit_pos(500.0, 100.0), 1.0);
    assert_eq!(unit_pos(5.0, 0.0), 0.0);
}

#[test]
fn radar_marker_reihenfolge() {
    let mut w = World {
        width_units: 100.0,
        portals: vec![10.0],
        sites: vec![
            Site {
                kind: "stairsUp".to_string(),
                x: 20.0,
                ..Default::default()
            },
            Site {
                kind: "wall".to_string(),
                x: 30.0,
                ..Default::default()
            },
        ],
        enemies: vec![Enemy {
            x: 40.0,
            ..Default::default()
        }],
        players: vec![Player {
            index: 1,
            x: 50.0,
            ..Default::default()
        }],
        ..Default::default()
    };
    w.castle.x = 5.0;
    w.level.entities = vec![Entity {
        kind: "exit".to_string(),
        x: 90.0,
        ..Default::default()
    }];
    let mut out = Vec::new();
    radar_markers(&mut out, &w, 1);
    let kinds: Vec<_> = out.iter().map(|m| m.kind).collect();
    assert_eq!(
        kinds,
        [
            RadarKind::Castle,
            RadarKind::Portal,
            RadarKind::StairsUp,
            RadarKind::Enemy,
            RadarKind::Player
        ]
    );
    assert!(out[4].own && !out[4].down && out[4].index == 1 && out[4].pos == 0.5);
    radar_markers(&mut out, &w, -1);
    assert_eq!(out.len(), 5, "Puffer wird geleert");
    assert!(!out[4].own);
}

#[test]
fn radar_view_und_groesse() {
    let k = Camera {
        x: 50.0,
        scale: 10.0,
        center: 100.0,
        half: 100.0,
    };
    let (from, to) = radar_view(&k, 100.0);
    assert_eq!((from, to), (0.4, 0.6));
    assert_eq!(radar_size(800.0, 1.0), (400.0, 20.0));
    assert_eq!(radar_size(4000.0, 2.0), (1280.0, 40.0));
}

fn radar_world() -> World {
    let site = |kind: &str, x: f64| Site {
        kind: kind.to_string(),
        x,
        ..Default::default()
    };
    let entity = |kind: &str, x: f64| Entity {
        kind: kind.to_string(),
        x,
        ..Default::default()
    };
    let mut w = World {
        width_units: 1000.0,
        portals: vec![100.0, 900.0],
        sites: vec![site("stairsUp", 250.0), site("stairsDown", 750.0), site("wall", 300.0)],
        enemies: [0.0, 1000.0, -20.0, 1300.0, 500.0]
            .iter()
            .map(|&x| Enemy {
                x,
                ..Default::default()
            })
            .collect(),
        players: vec![
            Player {
                index: 0,
                x: 500.0,
                ..Default::default()
            },
            Player {
                index: 1,
                x: 250.0,
                crown: Some(Default::default()),
                ..Default::default()
            },
        ],
        ..Default::default()
    };
    w.castle.x = 500.0;
    w.level.entities = vec![entity("tree", 40.0), entity("exit", 1000.0), entity("harbor", 600.0)];
    w.nodes = [("copperVein", 700.0), ("crystalVein", 800.0), ("tree", 810.0)]
        .iter()
        .map(|&(kind, x)| ResourceNode {
            kind: kind.to_string(),
            x,
            ..Default::default()
        })
        .collect();
    w.enemies.push(Enemy {
        x: 900.0,
        boss: true,
        ..Default::default()
    });
    w
}

/// Go: `kampf_test.go › TestRadarMarker` (Radar-Teil von RU20.3).
#[test]
fn radar_marker() {
    let mut ms = Vec::new();
    radar_markers(&mut ms, &radar_world(), 0);
    let pos = |kind: RadarKind| -> Vec<f64> { ms.iter().filter(|m| m.kind == kind).map(|m| m.pos).collect() };
    let checks = [
        (RadarKind::Castle, vec![0.5]),
        (RadarKind::Portal, vec![0.1, 0.9]),
        (RadarKind::Exit, vec![]), // B-1385: kein Tiefen-Eingang
        (RadarKind::StairsUp, vec![0.25]),
        (RadarKind::StairsDown, vec![0.75]),
        (RadarKind::Harbor, vec![0.6]),
        (RadarKind::Vein(Ore::Copper), vec![0.7]),
        (RadarKind::Vein(Ore::Crystal), vec![0.8]),
        (RadarKind::Boss, vec![0.9]),
        (RadarKind::Enemy, vec![0.0, 1.0, 0.0, 1.0, 0.5]),
        (RadarKind::Player, vec![0.5, 0.25]),
    ];
    for (kind, want) in checks {
        assert_eq!(pos(kind), want, "Art {kind:?}");
    }
    let last = &ms[ms.len() - 2..];
    assert!(
        last[0].kind == RadarKind::Player && last[0].own && !last[1].own && last[1].down && last[1].index == 1,
        "Monarchen zuletzt, nur der eigene eigen, gefallen markiert: {last:?}"
    );
    let mut w0 = World::default();
    w0.castle.x = 5.0;
    radar_markers(&mut ms, &w0, -1);
    assert_eq!(ms[0].pos, 0.0, "Breite 0 rechnet nicht durch null");
}

/// Go: `kampf_test.go › TestRadarAusschnittUndGroesse`.
#[test]
fn radar_ausschnitt_und_groesse() {
    let k = Camera {
        x: 500.0,
        scale: 10.0,
        half: 500.0,
        ..Default::default()
    };
    assert_eq!(radar_view(&k, 1000.0), (0.45, 0.55), "Ausschnitt");
    let k0 = Camera {
        x: 0.0,
        scale: 10.0,
        half: 500.0,
        ..Default::default()
    };
    assert_eq!(radar_view(&k0, 1000.0), (0.0, 0.05), "am Rand begrenzt");
    assert_eq!(radar_size(1920.0, 1.0), (640.0, 20.0), "1920");
    assert_eq!(radar_size(1000.0, 1.0).0, 500.0, "schmal: halbe Breite");
}

/// LA1.3 (AC-03): Der Kompass nennt die Biome der Insel in Reihenfolge der Stufen, in jeder Stufe (HB1.3).
#[test]
fn kompass_zeigt_die_biome_der_insel() {
    use super::testutil::two_players;
    use crate::view::frame::Stage;
    let (w, mut f) = two_players(0);
    assert_eq!(
        island_biomes("de", &f.stages),
        "Oberwelt (Wald)",
        "eine Stufe: ihr Biom"
    );
    f.stages.push(Stage {
        index: 1,
        depth: 1,
        level: "cave".to_string(),
        world: None,
    });
    assert_eq!(island_biomes("de", &f.stages), "Oberwelt (Wald) · Tiefe 1 (Höhle)");
    assert_eq!(island_biomes("en", &f.stages), "Overworld (forest) · Depth 1 (cave)");
    assert_ne!(biomes_key("de", &f.stages), biomes_key("en", &f.stages));
    let mut h = super::testutil::hud();
    h.listen(&f);
    assert_eq!(
        h.seats[0].biomes_s, "Oberwelt (Wald) · Tiefe 1 (Höhle)",
        "Hub zeigt die Zeile"
    );
    let mut w2 = w.clone();
    w2.biome.id = "cave".to_string();
    f.stages[1].world = Some(std::rc::Rc::new(w2));
    f.seats[0].stage = 1;
    f.seats[0].monarch = 0;
    h.listen(&f);
    assert_eq!(
        h.seats[0].biomes_s, "Oberwelt (Wald) · Tiefe 1 (Höhle)",
        "HB1.3: auch unter der Oberfläche"
    );
}

/// ECO1.2 (AC-02): Das HUD hält das Siegel des Grads der Partie; ohne Angabe (alter Stand) das des Standardgrads.
#[test]
fn hud_zeigt_das_siegel_des_grads() {
    let (_, mut f) = super::testutil::two_players(0);
    let mut h = super::testutil::hud();
    h.listen(&f);
    assert_eq!(h.seats[0].seal, "icons/siegel-normal", "ohne Grad: Standardgrad");
    f.campaign.grade = "hard".to_string();
    h.listen(&f);
    assert_eq!(h.seats[0].seal, "icons/siegel-hard");
}

/// B-1326: Das Spiel lädt nur gemeldete Assets; die Siegel stehen darum in `HUD_ASSETS`.
#[test]
fn siegel_des_grads_sind_hud_assets() {
    for (grade, asset) in crate::view::seal::SEAL_ART {
        assert!(
            super::icons::HUD_ASSETS.contains(&asset),
            "Siegel {grade} ({asset}) fehlt in HUD_ASSETS"
        );
    }
    assert!(super::icons::HUD_ASSETS.is_sorted(), "HUD_ASSETS bleibt sortiert");
}

/// B-1385 AC-04: Den Punkt für den Tiefen-Eingang gibt es nur ohne native Regeln.
#[test]
fn radar_ohne_tiefen_eingang() {
    let mut w = radar_world();
    let exits = |w: &World| {
        let mut ms = Vec::new();
        radar_markers(&mut ms, w, 0);
        ms.iter().filter(|m| m.kind == RadarKind::Exit).count()
    };
    assert_eq!(exits(&w), 0);
    w.vals = Some(Default::default()); // Go-Werte: native_rules false
    assert_eq!(exits(&w), 1);
}
