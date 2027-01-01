//! Lichter der Streuung: höchstens 24 je Zelle, die nächsten zur Mitte; Deko hält Abstand.

use k3c_data::painted::{Kind, Painted as Table};
use k3c_data::painted_tables::table;
use k3c_platform::{Frame as Batch, Lamp};
use k3c_sim::campaign::new_world;
use k3c_sim::state::World as SimWorld;
use k3c_sim::world::Options;

use crate::art::brush::{Brush, View};
use crate::view::cell::{Cell, new_camera, rect};
use crate::world::painted::cover::Cover;
use crate::world::painted::heaven::{Heaven, Seat, hub_points};
use crate::world::painted::lamps::Nearest;
use crate::world::painted::painted_world_tests::{stand_ins, stand_ins_in};
use crate::world::painted::pieces::{Drawn, Pieces};
use crate::world::painted::places::Places;
use crate::world::painted::regions::Regions;
use crate::world::painted::scenery::Scenery;
use crate::world::painted::woods::Woods;
use crate::world::painted::{Keep, ready};

#[test]
#[allow(clippy::cast_precision_loss)]
fn nur_die_naechsten_lampen_bleiben() {
    let mut n = Nearest::default();
    for i in 0..60_u16 {
        let away = f32::from((i * 37) % 60);
        n.offer(
            away,
            Lamp {
                x: away,
                ..Lamp::default()
            },
        );
    }
    let xs: Vec<f32> = n.list().map(|l| l.x).collect();
    assert_eq!(xs, (0..24).map(|i| i as f32).collect::<Vec<_>>());
}

/// Bauplätze, Rohstoffe, Portale, Ausgänge und die Burg einer Welt, unabhängig von [`Keep`] gesammelt.
fn taken(wd: &SimWorld) -> Vec<f64> {
    let sites = wd.sites.iter().map(|s| s.x);
    let things = wd.nodes.iter().map(|n| n.x).chain(wd.portals.iter().copied());
    let ways = wd.level.entities.iter().map(|e| e.x).chain([wd.castle.x]);
    sites.chain(things).chain(ways).collect()
}

/// Zeilen ohne `clear`, die trotzdem nichts verdecken: hohes Holz und Eisen in `near` oder `mid`, also hinter Bauten und
/// Schildern (`Layer::BUILDINGS` liegt nach `Layer::NEAR`).
const BEHIND: [(&str, &str); 2] = [("mine", "mine/stuetzwerk-tief"), ("ironhold", "eisen/mast")];

fn name(r: &k3c_data::painted::Row) -> &str {
    if r.family.is_empty() { &r.piece } else { &r.family }
}

/// AC-41, AC-49, AC-58: In echten Leveln steht kein Stück mit `clear` näher an Bauplatz, Rohstoff, Portal oder Ausgang,
/// als `clear` verlangt; die Säulen ohne `clear` liegen hinter allem, was der Spieler braucht.
#[test]
fn saeulen_halten_abstand_in_echten_leveln() {
    let layers = [crate::view::layer::Layer::MID, crate::view::layer::Layer::NEAR];
    assert!(layers.iter().all(|l| *l < crate::view::layer::Layer::BUILDINGS));
    for (depth, level) in [(2_i64, "mine"), (3, "ironhold"), (4, "crystal")] {
        let table = table(level).expect("Tabelle");
        let mut batch = Batch::new();
        let art = stand_ins(level, &mut batch);
        let pieces = ready::pieces(level, &table, &art).expect("Stücke");
        for (_, behind) in BEHIND.iter().filter(|b| b.0 == level) {
            let back = pieces.mid.iter().chain(&pieces.near);
            assert!(
                back.filter(|d| name(&d.row) == *behind).count() > 0,
                "{behind} liegt vorn"
            );
        }
        let rows = clear_rows(&pieces);
        assert!(!rows.is_empty(), "{level}: keine Zeile mit clear");
        let mut seen = vec![0_usize; rows.len()];
        for n in 0..6 {
            let wd = new_world(depth, &format!("abstand-{n}"), Options::default()).expect("Welt");
            assert_eq!(wd.biome.id, level, "Tiefe und Ebene passen");
            ride(&table, &pieces, &wd, &rows, &mut seen);
        }
        for (d, n) in rows.iter().zip(seen) {
            assert!(n > 0, "{level}: {} steht nirgends", name(&d.row));
        }
    }
}

/// Alle Streu-Zeilen der Ebene, die Abstand verlangen.
fn clear_rows(pieces: &Pieces) -> Vec<&Drawn> {
    let lists = [
        &pieces.far,
        &pieces.mid,
        &pieces.near,
        &pieces.path,
        &pieces.over,
        &pieces.ground,
        &pieces.front,
    ];
    lists
        .into_iter()
        .flatten()
        .chain(pieces.places.iter().flat_map(|s| &s.rows))
        .filter(|d| d.row.kind == Kind::Scatter && d.row.clear > 0.0)
        .collect()
}

/// Reitet durch die Welt, prüft jedes gestreute Stück und zählt in `seen`, wie oft jede Zeile stand.
fn ride(table: &Table, pieces: &Pieces, wd: &SimWorld, rows: &[&Drawn], seen: &mut [usize]) {
    let (mut keep, mut places) = (Keep::default(), Places::default());
    keep.update(wd);
    places.update(wd, &pieces.places, &keep.places);
    let taken = taken(wd);
    let mut batch = Batch::new();
    let mut cam = 0.0;
    while cam <= wd.width_units {
        let at = Seat {
            v: view(cam),
            hub: hub_points(wd.hub_x),
            clock: 1.0,
        };
        let sky = Heaven::at(table, 1.5, &at);
        let woods = Woods::default();
        let scenery = Scenery {
            cover: Cover {
                woods: &woods,
                shade: &table.shade,
                light: &table.light,
                seat: at,
            },
            sky: &sky,
            light: &table.light,
            seat: at,
            wd,
            keep: &keep.places,
            places: &places,
            landmarks: &Places::default(),
            regions: &Regions::default(),
            sites: &pieces.places,
            clock: 1.0,
            ambient: [1.0; 3],
            storm: false,
            shown: 1.0,
        };
        for (d, count) in rows.iter().zip(seen.iter_mut()) {
            assert!((d.row.scroll - 1.0).abs() < 1e-6, "clear nur auf der Spielebene");
            let mut b = Brush {
                dst: &mut batch,
                v: at.v,
            };
            scenery.spots(&mut b, d, |_, b, spot| {
                let u = b.v.units(spot.at.x);
                let near = taken.iter().map(|t| (t - u).abs()).fold(f64::INFINITY, f64::min);
                // Spielraum für die Rundung aus dem Bildpunkt
                assert!(
                    near > d.row.clear - 1e-3,
                    "{}: bei {u:.2}, Abstand {near:.2}",
                    name(&d.row)
                );
                *count += 1;
            });
        }
        cam += 20.0;
    }
}

/// Die ganze Ansicht mit der Kamera bei `x` Units.
fn view(x: f64) -> View {
    let r = rect(0, 0, 1920, 1080);
    View::new(&Cell {
        rect: r,
        camera: new_camera(r, x, 45.3),
        ..Cell::default()
    })
}

/// Was einmal frei gehalten wurde, bleibt frei, auch wenn der Baum gefällt ist.
#[test]
fn abstand_bleibt_nach_dem_faellen() {
    let mut wd = k3c_sim::state::World {
        seed: "a".into(),
        portals: vec![30.0, 10.0],
        ..k3c_sim::state::World::default()
    };
    let mut k = Keep::default();
    k.update(&wd);
    assert_eq!(k.places, [0.0, 10.0, 30.0]);
    wd.portals = vec![12.0];
    k.update(&wd);
    assert_eq!(k.places, [0.0, 10.0, 12.0, 30.0]);
    wd.seed = "b".into();
    k.update(&wd);
    assert_eq!(k.places, [0.0, 12.0]);
}

/// B-1417: Eine Streuung zeigt das Holz ihrer Bäume nur, wo eine Welt es malt (Kiefern in Britannien); sonst bleibt alles wie es war.
#[test]
fn holz_der_streuung_nur_wo_es_gemalt_ist() {
    let mut batch = Batch::new();
    let mut art = stand_ins_in("forest", "britannien", &mut batch);
    let table = table("britannien").expect("Tabelle");
    let firs = |art: &crate::art::Painted| {
        let p = ready::pieces("forest", &table, art).expect("Stücke");
        let d = p.near.iter().find(|d| d.row.family == "landschaft/tanne");
        d.map(|d| (d.clips.len(), d.second.len())).expect("Tannen")
    };
    assert_eq!(firs(&art), (1, 0));
    let wood = art.still("landschaft/tanne-1").expect("Tanne");
    art.add_still("landschaft/tanne-1-stamm", wood);
    assert_eq!(firs(&art), (1, 1));
}
