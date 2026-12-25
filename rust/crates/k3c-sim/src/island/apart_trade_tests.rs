//! Bezahlen und gemeinsamer Vorrat aus zwei Ebenen, dazu Bürger auf dem Weg zwischen den Ebenen.

use super::*;
use k3c_data::hub::Stock;

fn set_wood(isl: &mut Island, wood: i64) {
    isl.stock = Stock {
        wood,
        ..Stock::default()
    };
    isl.sync_stock();
}

fn tower(w: &World) -> &crate::state::Site {
    w.sites.iter().find(|s| s.kind == "tower").expect("Turm")
}

/// Turm der Stufe: Gold ist voll, das Material fehlt noch.
fn order_tower(w: &mut World) {
    w.enemies.clear();
    w.troops.clear();
    let s = w.sites.iter_mut().find(|s| s.kind == "tower").expect("Turm");
    s.state = "waitingMaterial".into();
}

/// Zwei Türme in zwei Ebenen, im selben Takt fällig, Holz für einen: Einer bekommt es, der andere wartet, nichts wird
/// negativ. Kommt Holz nach, baut auch der zweite.
#[test]
fn vorrat_reicht_nur_fuer_eine_ebene() {
    let (data, mut isl) = split("vorrat", &[0, 1]);
    let cost = crate::hub::site_cost(&isl.stages[0], None, tower(&isl.stages[0])).wood;
    assert!(cost > 0);
    isl.stages.iter_mut().for_each(order_tower);
    set_wood(&mut isl, cost + 3);
    tick(&mut isl, &data, &[]);
    let states = |isl: &Island| [0, 1].map(|i| tower(&isl.stages[i]).state.clone());
    assert_eq!(
        states(&isl),
        ["waitingWorker", "waitingMaterial"],
        "die obere Ebene zuerst"
    );
    assert_eq!(isl.stock.wood, 3);
    assert!(
        isl.stages.iter().all(|w| w.stock == isl.stock),
        "beide sehen denselben Rest"
    );
    set_wood(&mut isl, cost);
    tick(&mut isl, &data, &[]);
    assert_eq!(states(&isl), ["waitingWorker", "waitingWorker"]);
    assert_eq!(isl.stock.wood, 0);
}

/// Räumt die Stufe leer und liefert einen Bauplatz, der gerade Münzen nimmt und mindestens drei kostet (ID, Ort, Preis).
fn open_site(w: &mut World) -> (i64, f64, i64) {
    w.enemies.clear();
    w.troops.clear();
    w.coins.clear();
    w.hub_level = 3;
    let v = crate::world::vals(w);
    let price = |s: &crate::state::Site| crate::hub::site_cost(w, None, s).gold;
    let open =
        |s: &&crate::state::Site| s.state == "unpaid" && price(s) >= 3 && crate::economy::site_payable(w, &v, None, s);
    let s = w.sites.iter().find(open).expect("offener Bauplatz");
    (s.id, s.x, price(s))
}

fn paid(w: &World, id: i64) -> (String, i64) {
    let s = w.site(id).expect("Platz");
    (s.state.clone(), s.paid_gold)
}

/// Beide zahlen im selben Takt, jeder in seiner Ebene: getrennte Beutel, getrennte Plätze.
#[test]
fn beide_zahlen_zugleich_in_zwei_ebenen() {
    let (data, mut isl) = split("zahlen", &[0, 1]);
    let sites = [0, 1].map(|i| open_site(&mut isl.stages[i]));
    for i in [0, 1] {
        put(&mut isl, i, sites[i as usize].1);
        king_mut(&mut isl, i).gold = 20;
    }
    set_wood(&mut isl, 0);
    for _ in 0..150 {
        tick(&mut isl, &data, &[0, 1]);
    }
    for (i, (id, _, cost)) in sites.into_iter().enumerate() {
        let (state, gold) = (paid(&isl.stages[i], id).0, king(&isl, i as i64).gold);
        assert!(state != "unpaid", "Ebene {i}: {state}");
        assert_eq!(gold, 20 - cost, "Ebene {i}");
    }
}

/// Halb bezahlt, dann die Treppe: Die Münzen liegen wieder am Platz in der alten Ebene, keine geht verloren.
#[test]
fn halb_bezahlt_und_die_treppe_genommen() {
    let (data, mut isl) = apart("halb", &[0, 1]);
    let (id, x, _) = open_site(&mut isl.stages[0]);
    let far = isl.stages[0].hub_x - 150.0;
    put(&mut isl, 1, far);
    put(&mut isl, 0, x);
    king_mut(&mut isl, 0).gold = 10;
    for _ in 0..60 {
        if paid(&isl.stages[0], id).1 < 2 {
            tick(&mut isl, &data, &[0]);
        }
    }
    assert_eq!(paid(&isl.stages[0], id), ("unpaid".into(), 2));
    to_stairs(&mut isl, 0, DOWN);
    tick(&mut isl, &data, &[0]);
    assert_eq!(isl.stage_of(0), Some(0), "gehalten ist kein neuer Druck");
    take_stairs(&mut isl, &data, 0, DOWN);
    let (w, gold) = (&isl.stages[0], king(&isl, 0).gold);
    assert_eq!(paid(w, id), ("unpaid".into(), 0));
    assert_eq!(
        gold + w.coins.len() as i64,
        10,
        "Beutel {gold}, am Boden {}",
        w.coins.len()
    );
}

/// Rohstoffe aus beiden Ebenen in einem Takt: Beide Mengen kommen an, das Lager-Maximum gilt für die Insel.
#[test]
fn beide_ebenen_liefern_im_selben_takt() {
    let (data, mut isl) = split("liefern", &[0, 1]);
    set_wood(&mut isl, 10);
    let v = isl.values().clone();
    for i in 0..2 {
        let mut r = isl.stage_ref(i, &data.difficulty);
        std::mem::swap(&mut isl.stock, &mut isl.stages[i].stock);
        crate::economy::add_stock(&mut isl.stages[i], &v, Some(&r), "wood", 5);
        std::mem::swap(&mut isl.stock, &mut isl.stages[i].stock);
        r.over = false;
        isl.put_stage_ref(r);
    }
    isl.sync_stock();
    assert_eq!(isl.stock.wood, 20);
    assert!(isl.stages.iter().all(|w| w.stock.wood == 20));
}

/// Insel mit einem Schwert oben im Regal und einem freien Bürger unten; beide Monarchen getrennt.
fn errand_island() -> (Data, Island) {
    let (data, mut isl) = split("besorgung", &[0, 1]);
    let w = &mut isl.stages[0];
    w.enemies.clear();
    w.troops.clear();
    let si = build_site(w, "workshop");
    w.sites[si].swords = 1;
    let w = &mut isl.stages[1];
    w.enemies.clear();
    w.troops.clear();
    builder(w);
    w.troops[0].hammer = false;
    (data, isl)
}

/// Rechnet, bis der Bürger oben angekommen ist.
fn until_upstairs(isl: &mut Island, data: &Data) {
    let mut seconds = 0.0;
    while isl.stages[0].troops.iter().all(|t| t.errand_from == 0) {
        tick(isl, data, &[]);
        seconds += DT;
        assert!(seconds < 60.0, "der Bürger geht nicht hinauf");
    }
}

fn below(isl: &Island) -> Vec<&str> {
    isl.stages[1].troops.iter().map(|t| t.kind.as_str()).collect()
}

/// Der Bürger holt sein Schwert auch, wenn die Monarchen währenddessen über Kreuz wechseln.
#[test]
fn buerger_unterwegs_waehrend_beide_wechseln() {
    let (data, mut isl) = errand_island();
    until_upstairs(&mut isl, &data);
    assert!(below(&isl).is_empty());
    take_stairs(&mut isl, &data, 0, DOWN);
    take_stairs(&mut isl, &data, 1, UP);
    run(&mut isl, &data, 60.0);
    assert_eq!(below(&isl), ["warrior"], "mit Schwert zurück");
    assert!(isl.stages[0].troops.is_empty(), "oben bleibt keiner");
}

/// Reißt der Rückweg ab (Treppe oben zerstört), kommt er trotzdem heim.
#[test]
fn buerger_unterwegs_ohne_treppe_oben() {
    let (data, mut isl) = errand_island();
    until_upstairs(&mut isl, &data);
    let id = isl.stages[0].sites.iter().find(|s| s.kind == DOWN).expect("Treppe").id;
    crate::state::common::destroy_site(&mut isl.stages[0], id);
    run(&mut isl, &data, 60.0);
    assert_eq!(below(&isl), ["warrior"]);
}
