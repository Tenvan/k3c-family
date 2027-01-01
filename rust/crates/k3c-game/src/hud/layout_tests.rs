//! Port von `native/k3c-game/hud/layout_test.go`.

use super::draw::rect_of;
use super::fonts::{REF_HEIGHT, scale_of};
use super::layout::*;
use super::leanplace::{LEAN_ANCHORS, SPLIT_ANCHORS};
use crate::view::cell::{Cell, Rectangle, rect, stats_rect};

/// Die Anker bei `cells` Ansichten.
pub(super) fn anchors(cells: i64) -> &'static [Anchor; ITEM_COUNT] {
    if cells > 1 { &SPLIT_ANCHORS } else { &LEAN_ANCHORS }
}

/// Größen wie im Spiel beim Maßstab k, alles auf einmal: Beutel mit drei Ziffern, fünf Rohstoffe, vier Medaillons.
pub(super) fn sizes_at(k: f64) -> Items {
    let mut inp = Items::default();
    let mut set = |id: ItemId, w: f64, h: f64| inp[id] = Size { w: w * k, h: h * k };
    set(ITEM_PLAYER, 170.0, 78.0);
    set(ITEM_SKILLS, 340.0, 76.0);
    set(ITEM_BANNER, 640.0, 38.0);
    set(ITEM_SHARED, 130.0, 270.0);
    set(ITEM_CLOCK, 500.0, 54.0);
    set(ITEM_BOSS, 520.0, 58.0);
    set(ITEM_TRAVEL, 520.0, 80.0);
    set(ITEM_EVENTS, 400.0, 40.0);
    set(ITEM_SAVED, 140.0, 36.0);
    set(ITEM_EYES, 110.0, 50.0);
    inp
}

/// cell_rect wie game/layout.go › CellRect: eine Zelle füllt das Fenster, zwei liegen übereinander.
fn cell_rect(win: Rectangle, n: i64, i: i64) -> Rectangle {
    if n <= 1 {
        return win;
    }
    let mid = win.min.y + win.dy() / 2;
    if i == 0 {
        return rect(win.min.x, win.min.y, win.max.x, mid);
    }
    rect(win.min.x, mid, win.max.x, win.max.y)
}

fn to_win(area: Rect) -> Rectangle {
    rect(
        area.x as i64,
        area.y as i64,
        (area.x + area.w) as i64,
        (area.y + area.h) as i64,
    )
}

fn tick_free(area: Rect) -> Rect {
    rect_of(stats_rect(to_win(area)))
}

fn windows() -> [Rectangle; 2] {
    [rect(0, 0, 1280, 720), rect(0, 0, 1920, 1080)]
}

#[test]
fn layout_ohne_ueberschneidung_pflicht_da() {
    for win in windows() {
        for n in [1, 2] {
            for i in 0..n {
                check_cell(win, n, i);
            }
        }
    }
}

#[allow(clippy::needless_range_loop)]
fn check_cell(win: Rectangle, n: i64, i: i64) {
    let name = format!("{}x{}, {} Spieler, Zelle {}", win.dx(), win.dy(), n, i);
    let area = rect_of(cell_rect(win, n, i));
    let k = win.dy() as f64 / REF_HEIGHT;
    let mut free = Vec::new();
    if i == 0 {
        free.push(tick_free(area));
    }
    let inp = sizes_at(k);
    let out = layout_by(anchors(n), &inp, area, &free, k);
    for id in 0..ITEM_COUNT {
        if !out.ok[id] {
            assert!(anchors(n)[id].rank != RANK_MUST, "{name}: Pflicht {id} fehlt");
            continue;
        }
        let r = out.at[id];
        assert!(r.inside(area), "{name}: Element {id} {r:?} nicht in der Zelle {area:?}");
        for f in &free {
            assert!(!r.overlaps(*f), "{name}: Element {id} verdeckt die Takt-Anzeige");
        }
        for o in id + 1..ITEM_COUNT {
            assert!(
                !(out.ok[o] && r.overlaps(out.at[o])),
                "{name}: Element {id} schneidet {o}"
            );
        }
    }
}

#[test]
fn layout_ohne_freiflaeche_am_anker() {
    let (area, k) = (Rect::new(0.0, 0.0, 1920.0, 1080.0), 1.0);
    let mut inp = sizes_at(k);
    inp[ITEM_CLOCK] = Size::default(); // sie wiche dem Bossbalken
    let at = layout_by(&LEAN_ANCHORS, &inp, area, &[], k).at;
    let a = |id: ItemId| LEAN_ANCHORS[id];
    assert_eq!(
        (at[ITEM_PLAYER].x, at[ITEM_PLAYER].y),
        (a(ITEM_PLAYER).dx, a(ITEM_PLAYER).dy)
    );
    assert_eq!(at[ITEM_BOSS].x + at[ITEM_BOSS].w / 2.0, 960.0, "Boss mittig");
    let (eyes, skills) = (at[ITEM_EYES], at[ITEM_SKILLS]);
    assert_eq!(1920.0 - eyes.x - eyes.w, a(ITEM_EYES).dx, "Augen rechts");
    assert_eq!(1080.0 - skills.y - skills.h, a(ITEM_SKILLS).dy, "Medaillons unten");
    assert!(
        at[ITEM_SHARED].y >= at[ITEM_PLAYER].y + at[ITEM_PLAYER].h,
        "Vorrat steht unter dem Beutel"
    );
}

#[test]
fn layout_weicht_einer_freiflaeche_aus() {
    let (area, k) = (Rect::new(0.0, 0.0, 1280.0, 360.0), 720.0 / REF_HEIGHT);
    let mut inp = Items::default();
    inp[ITEM_EYES] = sizes_at(k)[ITEM_EYES];
    let base = layout_by(&SPLIT_ANCHORS, &inp, area, &[], k).at[ITEM_EYES];
    let out = layout_by(&SPLIT_ANCHORS, &inp, area, &[base], k);
    let r = out.at[ITEM_EYES];
    assert!(
        out.ok[ITEM_EYES] && !r.overlaps(base) && r.inside(area),
        "{r:?} auf {base:?}"
    );
}

#[test]
fn layout_zu_klein_faellt_nach_rang() {
    let area = Rect::new(0.0, 0.0, 500.0, 160.0);
    let mut inp = Items::default();
    for id in [ITEM_PLAYER, ITEM_CLOCK, ITEM_SAVED] {
        inp[id] = Size { w: 300.0, h: 46.0 };
    }
    let out = layout_by(&LEAN_ANCHORS, &inp, area, &[], 1.0);
    assert!(
        out.ok[ITEM_PLAYER] && out.ok[ITEM_CLOCK] && !out.ok[ITEM_SAVED],
        "Pflicht und Rang 1 bleiben, „gesichert“ fällt weg: {:?}",
        out.ok
    );
}

#[test]
fn layout_nicht_gezeigt_bleibt_leer() {
    let mut inp: Items = [Size::default(); ITEM_COUNT];
    inp[ITEM_PLAYER] = Size { w: 100.0, h: 20.0 };
    let out = layout_by(&LEAN_ANCHORS, &inp, Rect::new(0.0, 0.0, 800.0, 600.0), &[], 1.0);
    for (id, shown) in out.ok.iter().enumerate() {
        assert!(id == ITEM_PLAYER || !shown, "Element {id} ohne Größe gezeigt");
    }
}

#[test]
fn scale_of_zellen() {
    let c = Cell {
        rect: rect(0, 360, 1280, 720),
        ..Cell::default()
    };
    let k = scale_of(&c, 2);
    assert!(k == 720.0 / 1080.0, "zwei Zellen à 360 px: Maßstab {k}");
    let c = Cell {
        rect: rect(0, 0, 1920, 1080),
        ..Cell::default()
    };
    let k = scale_of(&c, 1);
    assert!(k == 1.0, "1080 px: Maßstab {k}");
}
