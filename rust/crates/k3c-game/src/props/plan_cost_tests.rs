use k3c_data::buildings::Cost;

use super::plan::{GOLD, Item, Planner, Shape};
use super::plan_cost::{NAME, Offer, TEXT};
use super::testutil::{StubSheets, camera};

fn cost() -> Cost {
    Cost {
        wood: 20,
        stone: 5,
        ..Cost::default()
    }
}

fn texts(items: &[Item]) -> Vec<&str> {
    items
        .iter()
        .filter(|i| i.shape == Shape::Text)
        .map(|i| i.text.as_str())
        .collect()
}

/// HB1.1: Kosten stehen als Icon mit Zahl neben dem Namen, darunter die Münzen, vorn die Ware.
#[test]
fn kosten_als_icons_mit_zahl_und_namen() {
    let mut p = Planner::new(Some(StubSheets::rc()));
    let offer = Offer {
        coins: (3, 1),
        name: "Hammer",
        cost: &cost(),
        clr: GOLD,
        ware: "workshop",
    };
    p.offer(0.0, &offer);
    p.hang_boards();
    let sprites = |k: &'static str| {
        p.top
            .iter()
            .filter(move |i| i.shape == Shape::Sprite && i.look.asset.starts_with(k))
    };
    let coins: Vec<&str> = sprites("icons/muenze").map(|i| i.look.anim).collect();
    assert_eq!(coins, ["voll", "idle", "idle"], "drei Münz-Plätze, einer bezahlt");
    let icons: Vec<&Item> = sprites("icons/icon-").collect();
    let names: Vec<&str> = icons.iter().map(|i| i.look.asset).collect();
    assert_eq!(names, ["icons/icon-guertel", "icons/icon-holz", "icons/icon-stein"]);
    assert!(icons.iter().all(|i| i.w > 0.0 && i.w < 1.0), "verkleinert");
    assert_eq!(texts(&p.top), ["Hammer", "20", "5"]);
    let sizes = p.top.iter().filter(|i| i.shape == Shape::Text).map(|i| i.size);
    assert_eq!(sizes.collect::<Vec<_>>(), [NAME, TEXT, TEXT]);
}

/// Bis zwölf Münzen im Bogen, mehr in Reihen zu zehn.
#[test]
fn preis_ist_kurz() {
    let mut p = Planner::new(Some(StubSheets::rc()));
    let coins = |p: &Planner| {
        let all = p.top.iter().filter(|i| i.look.asset == "icons/muenze-platz");
        all.map(|i| (i.look.anim, i.y)).collect::<Vec<_>>()
    };
    p.coin_bow(0.0, 2.0, 5, 2);
    let row = coins(&p);
    assert_eq!(row.iter().filter(|c| c.0 == "voll").count(), 2);
    assert_eq!(row.len(), 5);
    assert!(
        row[2].1 > row[0].1 && (row[0].1 - row[4].1).abs() < 1e-9,
        "flacher Bogen: {row:?}"
    );
    p.top.clear();
    p.coin_bow(0.0, 2.0, 25, 5);
    let rows = coins(&p);
    assert_eq!(rows.len(), 25, "jeder Preis steht als Münzen da");
    assert_eq!(rows.iter().filter(|c| c.0 == "voll").count(), 5);
    assert!(
        rows[0].1 < rows[10].1 && rows[10].1 < rows[20].1,
        "drei Reihen: {rows:?}"
    );
    assert!(texts(&p.top).is_empty());
}

/// B-1492: Liegendes Werkzeug ist zu sehen, je Art mit seinem Icon.
#[test]
fn werkzeug_am_boden_wird_gezeichnet() {
    use k3c_sim::state::{ItemDrop, World};
    let drop = |kind: &str, x: f64| ItemDrop {
        kind: kind.to_string(),
        x,
        ..ItemDrop::default()
    };
    let w = World {
        drops: vec![drop("hammer", 10.0), drop("archer", 11.0), drop("warrior", 900.0)],
        ..World::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.gear(&w, &camera(10.0));
    let got: Vec<&str> = p.top.iter().map(|i| i.look.asset).collect();
    assert_eq!(got, ["icons/icon-guertel", "icons/icon-bogen"]);
}
