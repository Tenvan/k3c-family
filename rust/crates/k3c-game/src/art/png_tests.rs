//! Tests zu png.rs: Farbarten, Vormultiplizieren und kaputte Dateien.

use std::path::{Path, PathBuf};

use ::png::{BitDepth, ColorType, Encoder};

use super::{read_png, read_png_raw};
use crate::art::testutil::temp_dir;

/// Schreibt ein Bild mit einer Zeile und `w` Punkten.
fn write(dir: &Path, color: ColorType, w: u32, data: &[u8]) -> PathBuf {
    let path = dir.join("a.png");
    let mut enc = Encoder::new(std::fs::File::create(&path).unwrap(), w, 1);
    enc.set_color(color);
    enc.set_depth(BitDepth::Eight);
    let mut out = enc.write_header().unwrap();
    out.write_image_data(data).unwrap();
    out.finish().unwrap();
    path
}

#[test]
fn vormultiplizieren_wie_go() {
    // Werte aus image/draw (NRGBA → RGBA, draw.Src): (200,128) → 100, (255,255) → 255, (10,0) → 0
    let data = [200, 200, 200, 128, 255, 255, 255, 255, 10, 10, 10, 0];
    let path = write(&temp_dir("png"), ColorType::Rgba, 3, &data);
    let img = read_png(&path).unwrap();
    assert_eq!((img.width, img.height), (3, 1));
    assert_eq!(img.pix, [100, 100, 100, 128, 255, 255, 255, 255, 0, 0, 0, 0]);
}

#[test]
fn roh_gelesen_bleiben_die_farben() {
    let data = [200, 100, 50, 128, 10, 20, 30, 0];
    let path = write(&temp_dir("png-roh"), ColorType::Rgba, 2, &data);
    let img = read_png_raw(&path).unwrap();
    assert_eq!((img.width, img.height), (2, 1));
    assert_eq!(img.pix, data, "halb durchsichtige Punkte bleiben unverändert");
}

#[test]
fn roh_gelesen_nur_rgba() {
    let path = write(&temp_dir("png-grau"), ColorType::Grayscale, 1, &[7]);
    let e = read_png_raw(&path).unwrap_err();
    assert!(e.contains("RGBA erwartet"), "{e}");
}

#[test]
fn andere_farbarten_werden_rgba() {
    let dir = temp_dir("png-arten");
    let pix = |color, data: &[u8]| read_png(&write(&dir, color, 1, data)).unwrap().pix;
    assert_eq!(pix(ColorType::Rgb, &[1, 2, 3]), [1, 2, 3, 255]);
    assert_eq!(pix(ColorType::Grayscale, &[9]), [9, 9, 9, 255]);
    assert_eq!(pix(ColorType::GrayscaleAlpha, &[200, 128]), [100, 100, 100, 128]);
}

#[test]
fn kaputte_oder_fehlende_datei_ist_ein_fehler() {
    let dir = temp_dir("png-kaputt");
    let path = dir.join("unsinn.png");
    std::fs::write(&path, b"kein Bild").unwrap();
    for p in [path, dir.join("fehlt.png")] {
        assert!(read_png(&p).is_err(), "{}", p.display());
        assert!(read_png_raw(&p).is_err(), "{}", p.display());
    }
}
