//! Reise über der lebenden Welt: kein Kasten, jede Insel an ihrem Platz, nichts ragt aus dem Rand.

use k3c_platform::NullCanvas;

use super::super::draw::Page;
use super::super::saves_preview::PreviewNode;
use super::super::scenic::geom;
use super::*;
use crate::view::cell::rect;

fn journey() -> Preview {
    let n = |done, ship| PreviewNode {
        done,
        ship,
        trophy: "",
        painted: "",
    };
    Preview {
        on: true,
        cols: vec![
            vec![n(true, false)],
            vec![n(false, true), n(false, false)],
            vec![n(false, false)],
        ],
        ..Preview::default()
    }
}

#[test]
fn inseln_nach_etappen() {
    let at = places(&journey(), (1200.0, 600.0), 400.0, 1.0);
    assert_eq!(at[0], (0, 0, 1300.0, 400.0));
    assert_eq!(
        (at[1].3, at[2].3),
        (354.0, 446.0),
        "zwei Inseln einer Etappe liegen übereinander"
    );
    assert_eq!(at[3].2, 1700.0);
}

#[test]
fn kein_kasten_und_nichts_ohne_reise() {
    let mut p = Painter::new(None, None);
    let mut g = geom(rect(0, 0, 1920, 1080), &Page::default());
    let mut c = NullCanvas::default();
    p.world_preview(&mut c, &g, &journey(), 1.0);
    assert!(
        c.shapes > 10 && c.rects <= 2,
        "nur die Krone hat Rechtecke: {}",
        c.rects
    );
    let mut c = NullCanvas::default();
    p.world_preview(&mut c, &g, &Preview::default(), 1.0);
    g.row_w = 1560.0;
    p.world_preview(&mut c, &g, &journey(), 1.0);
    assert_eq!(
        (c.shapes, c.rects),
        (0, 0),
        "ohne Reise oder ohne Platz bleibt die Stelle leer"
    );
}
