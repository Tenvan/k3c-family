//! Schilder der gemalten Welt: eine Höhe, nur der eigene König, nie zwei übereinander.

use std::rc::Rc;

use k3c_sim::state::{Player, Site, World};

use super::board_scale;
use super::listen::{SiteFlags, StageInfo};
use super::paint::tones_of;
use super::pending::{CombatSpot, SpotState};
use super::plan::{Item, POOR_RED, Planner, STONE_GRAY, Shape};
use super::plan_board::{Kind, OVER_KING};
use super::plan_sites_cargo::FULL_CLR;
use super::sites::Candidate;
use super::testutil::{FixedSimView, StubSheets};
use crate::art::{Painted, gilt};
use crate::view::cell::{Camera, Cell, new_camera, rect};

fn planner(viewer: usize) -> Planner {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.art = Some(Rc::new(Painted::default()));
    p.viewer = Some(viewer);
    p
}

fn site(id: i64, kind: &str, x: f64, state: &str) -> Site {
    Site {
        id,
        kind: kind.into(),
        x,
        state: state.into(),
        ..Site::default()
    }
}

/// Welt mit Königen an `kings` und den Plätzen; jeder Platz ist sichtbar und bietet einen Preis an.
fn world(kings: &[f64], sites: Vec<Site>) -> (World, StageInfo) {
    let flags = SiteFlags {
        visible: true,
        payable: true,
        gold_left: 3,
        ..SiteFlags::default()
    };
    let info = StageInfo {
        flags: vec![flags; sites.len()],
        cands: sites.iter().map(|s| Candidate { id: s.id, x: s.x }).collect(),
        players: kings.to_vec(),
        ..StageInfo::default()
    };
    let king = |(i, x): (usize, &f64)| Player {
        id: i as i64 + 1,
        index: i as i64,
        x: *x,
        ..Player::default()
    };
    let players = kings.iter().enumerate().map(king).collect();
    let w = World {
        players,
        sites,
        ..World::default()
    };
    (w, info)
}

/// Legt die Plätze an und wählt die Schilder aus.
fn hung(p: &mut Planner, w: &World, info: &StageInfo) {
    p.top.clear();
    p.clear_boards(w, Some(info));
    p.sites(w, Some(info), &Camera::default());
    p.hang_boards();
}

fn texts(p: &Planner) -> Vec<&str> {
    let of = |i: &'_ &Item| i.shape == Shape::Text && i.text.parse::<i64>().is_err();
    p.top.iter().filter(of).map(|i| i.text.as_str()).collect()
}

/// Befund 6 und 11: Der hohe Turm trägt sein Schild so tief wie die Mauer, und jede Hälfte zeigt nur das ihres Königs.
#[test]
fn jede_haelfte_zeigt_das_schild_ihres_koenigs_auf_einer_hoehe() {
    let sites = vec![site(1, "tower", 10.0, "unpaid"), site(2, "wall", 40.0, "unpaid")];
    let (w, info) = world(&[10.5, 39.0], sites);
    for (viewer, name) in [(0, "Turm"), (1, "Mauer")] {
        let mut p = planner(viewer);
        hung(&mut p, &w, &info);
        assert_eq!(texts(&p), [name]);
        let coin = |i: &&Item| i.look.asset == "icons/muenze-platz";
        let low = p.top.iter().filter(coin).map(|i| i.y).fold(f64::INFINITY, f64::min);
        assert!((low - OVER_KING).abs() < 1e-9, "{name}: Münzen bei {low}");
        let high = p.top.iter().map(|i| i.y + i.size.max(i.w));
        assert!(high.fold(0.0, f64::max) < OVER_KING + 2.3, "{name}: Schild zu hoch");
    }
}

/// Befund 7, 23 und 37: Steht der Preis der Ware, entfällt der Name der Werkstatt; ohne Preis steht der Name.
#[test]
fn preis_verdraengt_den_gebaeudenamen() {
    let (w, mut info) = world(&[10.0], vec![site(1, "workshop", 10.0, "built")]);
    let mut p = planner(0);
    hung(&mut p, &w, &info);
    assert_eq!(texts(&p), ["Hammer"]);
    info.cands.clear();
    hung(&mut p, &w, &info);
    assert_eq!(texts(&p), ["Werkstatt"]);
}

/// Befund 48: Die Zahlstelle nennt ihren Namen.
#[test]
fn zahlstelle_hat_einen_namen() {
    let (w, info) = world(&[10.0], Vec::new());
    let view = FixedSimView {
        spot_near: true,
        spot_state: SpotState {
            price: 10,
            payable: true,
            ..SpotState::default()
        },
        shield_rack: (10.0, 0, true),
        ..FixedSimView::default()
    };
    let spot = CombatSpot {
        kind: "shield".into(),
        x: 10.5,
        ..CombatSpot::default()
    };
    let mut p = planner(0);
    p.clear_boards(&w, Some(&info));
    p.spot(&w, &spot, &view);
    p.hang_boards();
    assert_eq!(texts(&p), ["Schild"]);
}

/// NW10.6: Am Horn steht „Rückzug“, solange dort eine Gruppe unterwegs ist, sonst „Angriff“; für beide Monarchen.
#[test]
fn horn_nennt_angriff_oder_rueckzug() {
    let (w, info) = world(&[10.0, 10.0], Vec::new());
    let spot = CombatSpot {
        kind: "trigger".into(),
        side: 1,
        x: 10.5,
    };
    for (recall, name) in [(false, "Angriff"), (true, "Rückzug")] {
        let view = FixedSimView {
            spot_near: true,
            spot_state: SpotState {
                payable: true,
                recall,
                ..SpotState::default()
            },
            ..FixedSimView::default()
        };
        for viewer in 0..2 {
            let mut p = planner(viewer);
            p.clear_boards(&w, Some(&info));
            p.spot(&w, &spot, &view);
            p.hang_boards();
            assert_eq!(texts(&p), [name], "Monarch {viewer}");
        }
    }
}

/// Das nähere Schild gewinnt, was es verdeckt, entfällt; es steht höchstens ein Preis.
#[test]
fn schilder_verdecken_sich_nie() {
    let (w, info) = world(&[10.0], Vec::new());
    let mut p = planner(0);
    p.clear_boards(&w, Some(&info));
    let text = |s: &'static str, x: f64| move |p: &mut Planner| p.label_sized(x, OVER_KING, s, POOR_RED, 0.7);
    p.board(13.0, Kind::Note, text("wartet auf Bauer", 13.0));
    p.board(10.0, Kind::Note, text("wartet auf Material", 10.0));
    p.board(17.5, Kind::Note, text("fern", 17.5));
    p.board(30.0, Kind::Note, text("zu fern", 30.0));
    p.hang_boards();
    assert_eq!(texts(&p), ["wartet auf Material", "fern"]);
}

/// Der Balken der Burg steht zwischen Schild und Krone und bleibt stehen, wenn ein Schild hängt; auf Papier bleibt er, wo er war.
#[test]
fn burgbalken_unter_dem_schild() {
    let (mut w, info) = world(&[10.0], vec![site(1, "wall", 10.0, "unpaid")]);
    (w.castle.x, w.castle.hp, w.castle.max_hp) = (10.0, 50.0, 100.0);
    let cam = new_camera(rect(0, 0, 1920, 1080), 10.0, 45.0);
    let mut p = planner(0);
    for grow in [1.0, 1.4] {
        p.top.clear();
        p.clear_boards(&w, Some(&info));
        p.boards.grow = grow;
        p.sites(&w, Some(&info), &cam);
        p.castle(&w, None, &cam);
        p.hang_boards();
        assert_eq!(texts(&p), ["Mauer"]);
        let bar = p.top.iter().find(|i| i.shape == Shape::Gauge).expect("Balken der Burg");
        let top = bar.y + crate::actors::gauge::HIGH;
        assert!(top < OVER_KING, "Balken bis {top} ragt ins Schild");
    }
    let mut paper = Planner::new(Some(StubSheets::rc()));
    paper.castle(&w, None, &cam);
    assert!(paper.top.iter().any(|i| (i.y - 306.0 / 32.0).abs() < 1e-9));
}

/// Befund 12: Im geteilten Bild schrumpfen Schilder höchstens um 15 %.
#[test]
fn schilder_bleiben_im_geteilten_bild_gross() {
    k3c_data::look::with_profile("k2c", || {
        let look = k3c_data::look::current();
        let cell = |h: i64, n: usize| {
            let mut c = Cell {
                rect: rect(0, 0, 1920, h),
                ..Cell::default()
            };
            c.camera = new_camera(c.rect, 0.0, look.cell_scale(c.world_rect().dy() as f64, n));
            c
        };
        let (one, two) = (cell(1080, 1), cell(540, 2));
        assert!((board_scale(&one, 1) - 1.0).abs() < 1e-9);
        let share = board_scale(&two, 2) * two.camera.scale / one.camera.scale;
        assert!((share - 0.85).abs() < 0.01, "Anteil {share}");
    });
}

/// Befund 24: Voll glüht rot, Gesperrtes ist silbern, Kaufbares golden.
#[test]
fn farbe_der_schrift_sagt_ob_man_kaufen_kann() {
    assert_eq!(tones_of(FULL_CLR), gilt::EMBER);
    assert_eq!(tones_of(POOR_RED), gilt::EMBER);
    assert_eq!(tones_of(STONE_GRAY), gilt::SILVER);
    assert_eq!(tones_of(super::plan::GOLD), gilt::GILT);
}

/// Befund 43 und 44: volle Balken fehlen, Risse liegen als gemaltes Stück auf der Wand statt als Linien im Himmel.
#[test]
fn schaden_liegt_auf_der_wand() {
    let mut s = site(1, "smithy", 10.0, "built");
    (s.hp, s.max_hp) = (20.0, 100.0);
    let (w, info) = world(&[60.0], vec![s]);
    let mut p = planner(0);
    hung(&mut p, &w, &info);
    assert!(p.top.iter().all(|i| i.shape != Shape::Line));
    assert_eq!(p.top.iter().filter(|i| i.shape == Shape::Gauge).count(), 1);
    assert!(p.body.iter().any(|i| i.look.asset == "objekte/riss-3"));
    p.top.clear();
    p.bar(0.0, 0.0, 1.0, 1.0, POOR_RED);
    assert!(p.top.is_empty(), "voller Balken");
}

/// Die Brüstung (`actors::towers`) ist genauso abgedunkelt wie der beschädigte Turm darunter.
#[test]
fn bruestung_so_dunkel_wie_der_turm() {
    use super::buildings::{DAMAGE_SHADE, damage_stage};
    for hp in [100.0, 80.0, 50.0, 10.0] {
        let shade = DAMAGE_SHADE[damage_stage("built", hp, 100.0) as usize];
        assert!(
            (crate::actors::towers::wear(hp, 100.0) - (1.0 - shade)).abs() < 1e-6,
            "{hp}"
        );
    }
}
