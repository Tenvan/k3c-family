//! AC-46: höchstens 24 Punktlichter je Zelle in der Mine, gezählt über die ganze gemalte Szene (Zeilen, Orte, Lagerfeuer,
//! Fackeln, Portale) an echten Leveln, zu zweit und voll ausgebaut. Die Mine hat keine leuchtenden Adern (`props`).

use k3c_platform::Frame as Batch;
use k3c_sim::campaign::new_world;
use k3c_sim::world::Options;

use super::painted_world_tests::stand_ins;
use super::*;
use crate::view::cell::{new_camera, rect};

/// Obergrenze je Zelle aus B-1363.
const MOST: usize = 24;

#[test]
fn mine_bleibt_unter_der_grenze_der_punktlichter() {
    crate::view::cell::set_world_share_source(|| k3c_data::look::current().world_share);
    let light = crate::world::light::load_light();
    let mut batch = Batch::new();
    let art = stand_ins("mine", &mut batch);
    let mut full = 0;
    for n in 0..6 {
        let mut wd = new_world(2, &format!("licht-{n}"), Options::default()).expect("Welt");
        assert_eq!(wd.biome.id, "mine");
        wd.sites.iter_mut().for_each(|s| s.state = "built".into());
        wd.hub_level = 1; // Lagerfeuer und Burg-Fackeln zugleich
        let mut levels = Levels::default();
        k3c_data::look::with_profile("k2c", || {
            // Die obere Hälfte zu zweit: Ihr kleinerer Maßstab zeigt am meisten Welt
            let r = rect(0, 0, 1920, 540);
            let mut half = Cell {
                rect: r,
                ..Cell::default()
            };
            let scale = k3c_data::look::current().cell_scale(half.world_rect().dy() as f64, 2);
            let mut x = 0.0;
            while x <= wd.width_units {
                half.camera = new_camera(r, x, scale);
                let e = Env {
                    wd: &wd,
                    cell: &half,
                    clock: 41.3,
                    fade: 0.0,
                    light: &light,
                    wid: "",
                    flood: None,
                };
                batch.begin();
                levels
                    .get("mine", "", &art)
                    .expect("Ebene offen")
                    .draw(Part::Far, &mut batch, &e);
                batch.finish();
                let n = batch.lamps().len();
                assert!(n <= MOST, "{n} Punktlichter bei x = {x}");
                full = full.max(n);
                x += 1.0;
            }
        });
    }
    assert!(full > 12, "keine volle Stelle gemessen: {full}");
}
