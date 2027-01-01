//! Eigener Fluss je Tiefe (B-1413): Mit seinen Bildern zeichnet die Ebene ihn, fehlt eines, bleibt der bisherige.

use k3c_data::painted_tables::{table, with_table};
use k3c_platform::{Flow, Frame as Batch, Kind, TexId};

use super::level_tests::{draw_with, world};
use super::regions_testutil::plain;
use super::*;

const DEPTHS: [&str; 4] = ["cave", "mine", "ironhold", "crystal"];

/// Ergänzt die Bilder des eigenen Flusses außer `skip` und nennt sie mit ihrer Textur.
fn fill(level: &str, art: &mut Painted, batch: &mut Batch, skip: usize) -> Vec<(String, TexId)> {
    let own = table(level).expect(level).flowing().expect("eigener Fluss");
    let blank = art
        .still("landschaft/nebel")
        .or_else(|| art.still("landschaft/wasser-striche"))
        .expect("Vorlage");
    let mut out: Vec<(String, TexId)> = Vec::new();
    while let Err(e) = ready::pieces(level, &own, art) {
        let id = e.strip_suffix(" fehlt").expect("fehlendes Stück").to_string();
        let tex = batch.texture(&[255; 16], 2, 2);
        art.add_still(&id, crate::art::Clip { tex, ..blank });
        out.push((id, tex));
        if out.len() == skip {
            break;
        }
    }
    out
}

fn flow(w: &k3c_data::painted::WaterLook) -> Flow {
    Flow {
        calm: w.calm,
        sparkle: w.sparkle,
        path: w.path,
        rings: w.rings,
        clear: w.clear,
    }
}

/// B-1413/AC-01: Jede Tiefe zeichnet ihr Ufer, vor und nach dem Wasser, und ihre Wasserwerte kommen in der Szene an.
#[test]
fn jede_tiefe_zeichnet_ihren_eigenen_fluss() {
    for level in DEPTHS {
        let mut new = Vec::new();
        let (scene, batch) = with_table(level, Ok(plain(level)), || {
            draw_with(level, &world("day", None), 40.0, |art, b| {
                new = fill(level, art, b, usize::MAX);
            })
        });
        let own = table(level).expect(level).flowing().expect("eigener Fluss");
        assert_eq!(scene.flow, flow(&own.water_look), "{level}");
        assert_eq!(scene.tones.water, own.at(1.5).water, "{level}");
        let water = batch.runs().iter().position(|r| r.kind == Kind::Water).expect("Wasser");
        let runs = batch.runs();
        let near = |t: TexId| {
            (
                runs[..water].iter().any(|r| r.tex == Some(t)),
                runs[water..].iter().any(|r| r.tex == Some(t)),
            )
        };
        for (id, t) in new
            .iter()
            .filter(|(id, _)| id.starts_with("fluss-") && !id.ends_with(|c: char| c.is_ascii_digit()))
        {
            let under = own.rows.under.iter().any(|r| r.names().contains(id));
            assert_eq!(near(*t), (true, !under), "{level}: {id} vor und nach dem Wasser");
        }
    }
}

/// Fehlt auch nur ein Bild, zeichnet die Ebene ganz mit ihrem bisherigen Fluss, nie halb.
#[test]
fn fehlendes_bild_faellt_auf_den_bisherigen_fluss_zurueck() {
    for level in DEPTHS {
        let base = table(level).expect(level);
        for skip in [0, 1] {
            let mut new = Vec::new();
            let (scene, batch) = with_table(level, Ok(plain(level)), || {
                draw_with(level, &world("day", None), 40.0, |art, b| {
                    if skip > 0 {
                        new = fill(level, art, b, skip);
                    }
                })
            });
            assert_eq!(scene.flow, flow(&base.water_look), "{level}, {skip} Bilder");
            assert_eq!(scene.tones.water, base.at(1.5).water, "{level}");
            assert!(
                !new.iter().any(|(_, t)| batch.runs().iter().any(|r| r.tex == Some(*t))),
                "{level}: halber Fluss"
            );
        }
    }
}
