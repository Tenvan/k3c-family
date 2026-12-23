//! Laden gemalter Blätter: Raster, Fußpunkt, fehlende und kaputte Ordner.

use super::*;
use crate::art::testutil::temp_dir;
use k3c_platform::NullCanvas;

fn png(path: &Path, w: u32, h: u32) {
    let mut enc = ::png::Encoder::new(std::fs::File::create(path).unwrap(), w, h);
    enc.set_color(::png::ColorType::Rgba);
    enc.set_depth(::png::BitDepth::Eight);
    let mut out = enc.write_header().unwrap();
    out.write_image_data(&vec![255; (w * h * 4) as usize]).unwrap();
    out.finish().unwrap();
}

/// Ein Ordner mit einer Figur aus drei Bildern in zwei Spalten.
fn figure(name: &str, manifest: &str) -> PathBuf {
    let root = temp_dir(name);
    let dir = root.join("gemalt/truppen/bauer");
    std::fs::create_dir_all(&dir).unwrap();
    png(&dir.join("lauf.png"), 8, 12);
    std::fs::write(dir.join("manifest.json"), manifest).unwrap();
    root
}

const GUT: &str = r#"{"animationen":{"lauf":{"frames":3,"fps":10,"datei":"lauf.png","rahmen":[-2,-4,4,6],"frameW":4,"frameH":6,"spalten":2,"weg":1.5,"punkte":{"hand":[[1,-2],[2,-2],[3,-2]]}}}}"#;

#[test]
fn raster_und_fusspunkt_stimmen() {
    let root = figure("gemalt-gut", GUT);
    let p = Painted::load(&root, &mut NullCanvas::default())
        .unwrap()
        .expect("Ordner da");
    let c = *p.clip("truppen/bauer", "lauf").expect("Bewegung");
    assert_eq!((c.w, c.h, c.foot), (4.0, 6.0, (2.0, 4.0)));
    assert_eq!(c.density, 32.0, "ein Punkt je Rahmen-Einheit");
    assert_eq!(
        c.src(2),
        Rect::new(0.0, 6.0, 4.0, 6.0),
        "drittes Bild in der zweiten Zeile"
    );
    assert_eq!(c.src(3), c.src(0), "läuft um");
    assert_eq!((c.once(9.0), c.at(0.25), c.stride), (2, 2, 1.5));
    assert_eq!(
        p.point("truppen/bauer", "lauf", "hand", 4),
        Some([2.0, -2.0]),
        "Merkpunkt läuft mit um"
    );
    assert_eq!(p.point("truppen/bauer", "lauf", "fuss", 0), None);
    assert_eq!(p.stills("truppen/").len(), 0, "Lauf ist kein ruhendes Bild");
}

#[test]
fn ohne_ordner_bleibt_es_beim_papier() {
    let root = temp_dir("gemalt-leer");
    assert!(Painted::load(&root, &mut NullCanvas::default()).unwrap().is_none());
}

#[test]
fn falsche_masse_sind_ein_fehler_mit_namen() {
    let cases = [
        ("schmal", "\"spalten\":2", "\"spalten\":3"),
        ("niedrig", "\"frames\":3", "\"frames\":5"),
        ("ohne-rahmen", "\"rahmen\":[-2,-4,4,6],", ""),
        ("ohne-breite", "\"frameW\":4,", ""),
        ("ohne-datei", "lauf.png", "fehlt.png"),
        ("halbes-manifest", "\"spalten\":2,\"weg\"", "\"spa"),
    ];
    for (name, from, to) in cases {
        let root = figure(&format!("gemalt-{name}"), &GUT.replace(from, to));
        let e = Painted::load(&root, &mut NullCanvas::default())
            .expect_err(name)
            .to_string();
        assert!(e.contains("bauer"), "{name}: {e}");
    }
}
