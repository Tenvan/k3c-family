//! Lage der Skill-Seite: Jedes Medaillon hat seinen Platz in der Zelle, nichts überdeckt sich, die Reihenfolge des Menüs läuft
//! durch die Spalten.

use super::*;
use crate::hud::skillmenu::menu_entries;

fn entries() -> Vec<MenuEntry> {
    menu_entries(Vec::new(), &[], 1, &|_| true, true)
}

/// Zellen mit einer und zwei Ansichten, 16:9 und 16:10, dazu ein kleines Fenster.
fn cells() -> [(Rect, f64, &'static Look); 6] {
    [
        (Rect::new(0.0, 0.0, 1920.0, 1080.0), 1.0, &FULL),
        (Rect::new(0.0, 0.0, 1728.0, 1080.0), 1.0, &FULL),
        (Rect::new(0.0, 0.0, 1280.0, 720.0), 2.0 / 3.0, &FULL),
        (Rect::new(0.0, 540.0, 1920.0, 540.0), 1.0, &HALF),
        (Rect::new(0.0, 540.0, 1728.0, 540.0), 1.0, &HALF),
        (Rect::new(0.0, 360.0, 1280.0, 360.0), 2.0 / 3.0, &HALF),
    ]
}

#[test]
fn medaillons_liegen_frei() {
    let es = entries();
    for (cell, k, l) in cells() {
        let p = place(cell, k, l, &es);
        assert_eq!(p.spots.len(), es.len() - 1, "Respec steht im Fuß");
        assert!(p.pitch >= 66.0 * k, "Abstand {} beim Maßstab {k}", p.pitch);
        for (i, a) in p.spots.iter().enumerate() {
            let r = p.pitch / 2.0;
            assert!(a.0 - r >= cell.x && a.0 + r <= cell.x + cell.w, "{i} neben der Zelle");
            assert!(a.1 + r <= p.detail.y + 0.01, "{i} liegt auf der Auswahl");
            for b in &p.spots[..i] {
                assert!((a.0 - b.0).hypot(a.1 - b.1) >= p.pitch - 0.01, "{i} überdeckt");
            }
            for (_, x, y) in &p.heads {
                let below = a.1 - r >= y + l.head_h * k - 0.01;
                assert!(
                    below || a.1 + r <= y + 0.01 || (a.0 - x).abs() > p.column / 2.0,
                    "{i} auf einer Überschrift"
                );
            }
        }
        assert!(p.detail.y + p.detail.h <= p.foot && p.foot + l.key_h * k <= cell.y + cell.h);
    }
}

#[test]
fn reihenfolge_laeuft_durch_die_spalten() {
    let es = entries();
    for (cell, k, l) in cells() {
        let p = place(cell, k, l, &es);
        for (i, w) in p.spots.windows(2).enumerate() {
            let ((x0, y0), (x1, y1)) = (w[0], w[1]);
            let same = es[i].line == es[i + 1].line;
            assert!(
                !same || y1 > y0 || (y1 == y0 && x1 > x0),
                "{} → {}",
                es[i].id,
                es[i + 1].id
            );
        }
        // Vier Klassen auf einer Höhe, der Geldsack unter der letzten
        let y: Vec<f64> = p.heads.iter().map(|h| h.2).collect();
        assert!(
            y.len() == 5 && y[..4].iter().all(|v| *v == y[0]) && y[4] > y[0],
            "{y:?}"
        );
        assert_eq!(p.heads[4].1, p.heads[3].1);
    }
}

#[test]
fn ohne_eintraege_bleibt_die_seite_leer() {
    let p = place(Rect::new(0.0, 0.0, 1920.0, 1080.0), 1.0, &FULL, &[]);
    assert!(p.spots.is_empty() && p.heads.is_empty() && p.pitch.is_finite());
}
