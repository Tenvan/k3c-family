//! Zweite Ebene nur aus Daten: Die Höhle zeichnet mit eigenem Licht, eine kaputte Datei trifft nur ihre Ebene, und unter
//! Tage bleiben Fenster, Feuer und Ereignisse bei sich.

use k3c_data::painted_tables::{table, with_table};
use k3c_platform::{Art, Frame as Batch, Kind, Scene};
use k3c_sim::state::{ActiveEvent, Site};

use super::painted_world_tests::stand_ins;
use super::regions_testutil::plain;
use super::*;
use crate::art::brush::{MID, UNIT};
use crate::view::cell::{new_camera, rect};
use crate::world::testutil::cycle;

pub(super) const PARTS: [Part; 5] = [Part::Far, Part::Mid, Part::Near, Part::Ground, Part::Front];

/// Welt der Ebene mit einer Burg, einem Turm und auf Wunsch einem Ereignis.
pub(super) fn world(phase: &str, event: Option<&str>) -> SimWorld {
    let mut wd = SimWorld {
        width_units: 130.0,
        hub_x: 65.0,
        cycle: cycle(phase, 0.5),
        sites: vec![Site {
            id: 1,
            kind: "tower".into(),
            x: 70.0,
            state: "built".into(),
            ..Site::default()
        }],
        ..SimWorld::default()
    };
    wd.castle.x = 65.0;
    let active = |id: &str| ActiveEvent {
        id: id.into(),
        seconds_left: 10.0,
    };
    wd.night_events = event.map(active).into_iter().collect();
    wd
}

/// Zeichnet die Ebene bei `x` und liefert Szene und Sammler.
pub(super) fn draw(level: &str, wd: &SimWorld, x: f64) -> (Scene, Batch) {
    draw_with(level, wd, x, |_, _| {})
}

/// Wie [`draw`]; `more` ändert vorher die künstlichen Stücke.
pub(super) fn draw_with(
    level: &str,
    wd: &SimWorld,
    x: f64,
    more: impl FnOnce(&mut Painted, &mut Batch),
) -> (Scene, Batch) {
    // Die Lage der Gehlinie gilt für den ganzen Prozess, sonst spränge sie mitten im Vergleich
    crate::view::cell::set_world_share_source(|| k3c_data::look::current().world_share);
    let mut batch = Batch::new();
    let mut art = stand_ins(level, &mut batch);
    more(&mut art, &mut batch);
    let r = rect(0, 0, 1920, 1080);
    let cell = Cell {
        rect: r,
        camera: new_camera(r, x, 45.3),
        ..Cell::default()
    };
    let light = crate::world::light::load_light();
    let e = Env {
        wd,
        cell: &cell,
        clock: 41.3,
        fade: 0.0,
        light: &light,
        wid: "",
        flood: None,
    };
    let mut levels = Levels::default();
    batch.begin();
    k3c_data::look::with_profile("k2c", || {
        for p in PARTS {
            levels
                .get(level, "", &art)
                .expect("Ebene offen")
                .draw(p, &mut batch, &e);
        }
    });
    batch.finish();
    let scene = batch.scene_calls().first().expect("Szene").scene;
    (scene, batch)
}

#[test]
fn hoehle_zeichnet_allein_aus_daten() {
    let (s, batch) = with_table("cave", Ok(plain("cave")), || draw("cave", &world("day", None), 65.0));
    assert!(
        (s.source.x - 1192.0).abs() < 0.01 && s.source.disc == 0.0 && s.source.strength > 0.99,
        "{:?}",
        s.source
    );
    let kinds: Vec<Kind> = batch.runs().iter().map(|r| r.kind).collect();
    for k in [Art::Far, Art::Trunk, Art::Bank, Art::Grass, Art::Front] {
        assert!(kinds.contains(&Kind::Paint(k)), "{k:?} fehlt in {kinds:?}");
    }
    assert!(!kinds.contains(&Kind::Paint(Art::Depths)), "Waldgrund gehört dem Wald");
    let (forest, _) = draw("forest", &world("day", None), 65.0);
    assert_ne!(s.tones, forest.tones, "eigene Farben");
}

/// Jede Tiefe öffnet und zeichnet; außer dem Wald brennt überall das feste Licht unter Tage.
#[test]
fn alle_ebenen_zeichnen() {
    for level in ["forest", "cave", "mine", "ironhold", "crystal"] {
        let (s, batch) = draw(level, &world("day", None), 40.0);
        assert!(batch.paint_calls().len() > 20, "{level} zeichnet fast nichts");
        assert_eq!(s.night == 1.0, level != "forest", "{level}");
    }
}

/// Was hängt (Ketten, Tiegel, Auslass in der Kaimauer), berührt keinen Boden und bekommt seine Farbe nicht; der Pfeiler
/// daneben steht und behält sie.
#[test]
fn haengende_stuecke_bleiben_ohne_bodenfarbe() {
    let mut tex = Vec::new();
    let (_, batch) = draw_with("ironhold", &world("day", None), 40.0, |art, batch| {
        let mut own = |id: &str, foot: f32| {
            let c = art.still(id).expect(id);
            let t = batch.texture(&[255; 16], 2, 2);
            art.add_still(
                id,
                crate::art::Clip {
                    tex: t,
                    foot: (200.0, foot),
                    ..c
                },
            );
            tex.push((id.to_string(), t, foot > 150.0));
        };
        // Fußpunkte wie gemalt: oben an der Aufhängung, unter der Gehlinie, unten am Sockel
        for (id, foot) in [
            ("eisen/kette-haken-1", 4.0),
            ("eisen/kette-bogen-1", 14.0),
            ("eisen/tiegel", 4.0),
            ("eisen/auslass", -16.0),
            ("eisen/pfeiler-mitte-1", 292.0),
            ("eisen/mast-1", 292.0),
        ] {
            own(id, foot);
        }
    });
    let mut seen = [0, 0];
    for r in batch.runs().iter().filter(|r| r.kind == Kind::Paint(Art::Body)) {
        let Some((id, _, stands)) = tex.iter().find(|t| Some(t.1) == r.tex) else {
            continue;
        };
        for p in &batch.paint_calls()[r.first as usize..(r.first + r.count) as usize] {
            assert_eq!(p.rows[5][3], if *stands { 1.0 } else { 0.0 }, "{id}");
            seen[usize::from(*stands)] += 1;
        }
    }
    assert!(seen[0] >= 2 && seen[1] >= 1, "hängend und stehend im Bild: {seen:?}");
}

/// Eine Quelle ohne Wiederholung bleibt auf jeder Insel jeder Welt im Bild, von einem Ende zum anderen; was an ihr hängt,
/// wandert mit ihr.
#[test]
fn einzelne_quelle_bleibt_auf_jeder_insel_im_bild() {
    // Vom Ordner, nicht eingebettet: Die EXE bringt nur eine der Welten mit
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data");
    let src = k3c_data::Source::Dir(dir);
    let json = |f: &str| -> serde_json::Value { serde_json::from_str(&src.read(f).expect(f)).expect(f) };
    let mut single = 0;
    for level in ["cave", "mine", "ironhold", "crystal"] {
        let t = table(level).expect(level);
        if t.light.every > 0.0 {
            continue;
        }
        single += 1;
        let biome = json(&format!("biomes/{level}.json"));
        let (depth, chunk) = (
            biome["depth"].to_string(),
            biome["chunkWidthUnits"].as_f64().expect("Breite"),
        );
        for w in ["standard", "nil", "sengoku", "britannien"] {
            for island in json(&format!("worlds/{w}.json"))["islands"].as_array().expect("Inseln") {
                let half = island["chunkCounts"][&depth].as_f64().expect("Chunks") * chunk / 2.0;
                let away = (half * f64::from(UNIT)) as f32 * t.light.scroll;
                let (l, r) = (t.light.x - away, t.light.x + away);
                assert!(l > 0.0 && r < 2.0 * MID, "{level}, {w} {}: {l} … {r}", island["id"]);
            }
        }
        let rows = t.rows.lists().into_iter().flat_map(|(_, l)| l);
        for row in rows.filter(|r| r.kind == k3c_data::painted::Kind::One && r.x == t.light.x) {
            assert_eq!(row.scroll, t.light.scroll, "{} läuft von der Quelle weg", row.piece);
        }
    }
    assert!(single > 0, "die Kristallhöhle hat eine einzelne Quelle");
}

/// Eine kaputte Datei der Höhle lässt den Wald gemalt, und die Höhle zeichnet nichts Gemaltes.
#[test]
fn kaputte_datei_trifft_nur_ihre_ebene() {
    let mut batch = Batch::new();
    let art = stand_ins("forest", &mut batch);
    let mut levels = Levels::default();
    with_table("cave", Err("data/painted/cave.json: far[2].ramp: …".into()), || {
        assert!(levels.get("cave", "", &art).is_none());
        assert!(levels.get("cave", "", &art).is_none(), "bleibt zu, ohne neu zu prüfen");
        assert!(levels.get("forest", "", &art).is_some());
    });
    let open: Vec<&str> = levels
        .0
        .iter()
        .filter(|(_, l)| matches!(l, Level::Open(_)))
        .map(|(id, _)| id.as_str())
        .collect();
    assert_eq!(open, ["forest"]);
}

/// Jede Quelle behält ihre Form, auch links vom Hub; Nummer 0 ist die erste.
#[test]
fn form_folgt_der_nummer_der_quelle() {
    let mut batch = Batch::new();
    let clip = stand_ins("forest", &mut batch).still("landschaft/burg").expect("Stück");
    let clips: Vec<_> = [1.0_f32, 2.0, 3.0].map(|w| crate::art::Clip { w, ..clip }).to_vec();
    let widths: Vec<f32> = (-3..=3)
        .filter_map(|n| super::scenery::by_number(&clips, n))
        .map(|c| c.w)
        .collect();
    assert_eq!(widths, [1.0, 2.0, 3.0, 1.0, 2.0, 3.0, 1.0]);
    assert!(super::scenery::by_number(&[], 0).is_none());
}

/// Der Blutmond tönt im Wald alles, in der Höhle nur, was durch das Loch fällt, und tiefer (fernes Licht) gar nichts.
#[test]
fn ereignis_toent_unter_tage_nur_das_loch() {
    let (red, calm) = (world("night", Some("bloodMoon")), world("night", None));
    let (forest, plain) = (draw("forest", &red, 65.0).0, draw("forest", &calm, 65.0).0);
    assert_ne!(forest.tint, plain.tint, "Himmel und Land im Wald");
    let (cave, plain) = (draw("cave", &red, 65.0).0, draw("cave", &calm, 65.0).0);
    assert_eq!(cave.tint, plain.tint, "Fels und Figuren behalten ihre Farbe");
    assert_ne!(cave.tones, plain.tones, "das Loch wird rot");
    // AC-06: Ohne Loch gibt es nichts zu tönen
    for level in ["mine", "ironhold", "crystal"] {
        let (deep, plain) = (draw(level, &red, 65.0).0, draw(level, &calm, 65.0).0);
        assert_eq!(deep.tint, plain.tint, "{level}: Tönung");
        assert_eq!(deep.tones, plain.tones, "{level}: Farben");
    }
}

/// Fenster (`night`) und Lampen der Bauten sind unter Tage zu jeder Stunde gleich hell, im Wald nicht.
#[test]
fn fenster_und_feuer_brennen_unter_tage_immer_gleich() {
    let lights = |level: &str, phase: &str| {
        let (s, b) = draw(level, &world(phase, None), 65.0);
        let l: Vec<_> = b.lamps().iter().map(|l| (l.x, l.y, l.r, l.k, l.color)).collect();
        (s.night, l)
    };
    let noon = lights("cave", "day");
    assert!(noon.0 == 1.0 && !noon.1.is_empty());
    for phase in ["dawn", "dusk", "night"] {
        assert_eq!(lights("cave", phase), noon, "{phase}");
    }
    assert_ne!(lights("forest", "day"), lights("forest", "night"));
}
