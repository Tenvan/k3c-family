//! ECO1.7 (B-1197), B-1424: Ausrüstung von oben. Unten ohne Werkstatt geht ein freier Bürger zur Treppe, holt oben das
//! Schwert aus der Schmiede oder den Bogen vom Bogner und kehrt als Kämpfer zurück; Stufe 0 und Läufe ohne native Regeln
//! bleiben unberührt.

use super::{built_stairs, gear_above, island_totals};
use crate::island::testutil::*;
use crate::island::{Island, add_island_player};
use crate::state::{Site, Troop, World};

/// Baut oben den Platz der Art `kind` und legt mit `stock` etwas in sein Regal.
fn shelf(isl: &mut Island, kind: &str, stock: impl Fn(&mut Site)) {
    let s = isl.stages[0].sites.iter_mut().find(|s| s.kind == kind);
    let s = s.unwrap_or_else(|| panic!("{kind} oben"));
    s.state = "built".into();
    stock(s);
}

/// `bare` mit einem Schwert in der Schmiede (FG1.2: dort entsteht es).
fn island() -> Island {
    let mut isl = bare();
    shelf(&mut isl, "smithy", |s| s.swords = 1);
    isl
}

/// Eine Insel mit Stufe 0 und 1: oben leere Regale, unten eine gebaute Treppe nach oben, ein freier Bürger und kein Gegner.
fn bare() -> Island {
    let data = test_data();
    let mut isl = must_island(&data, "besorgung", &[0, 1]);
    isl.stages.iter_mut().for_each(|w| w.drops.clear()); // die Gürtel des Anfangs liegen am Boden
    let w0 = &mut isl.stages[0];
    raise_to(w0, 4); // so stehen Schmiede und Rüstkammer (B-1448)
    w0.troops.retain(|t| !t.serving()); // oben soll niemand das Schwert vor dem Besorger holen
    let w1 = &mut isl.stages[1];
    assert!(
        !w1.sites.iter().any(|s| s.kind == "workshop"),
        "unten keine Werkstatt (ECO1.6)"
    );
    let up = w1
        .sites
        .iter()
        .position(|s| s.kind == "stairsUp")
        .expect("Treppe nach oben");
    w1.sites[up].state = "built".into();
    w1.troops.retain(|t| t.is_wild());
    peasant(w1);
    isl.sync_stock();
    isl
}

fn peasant(w: &mut World) {
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: "citizen".into(),
        x: w.hub_x,
        hp: 10.0,
        max_hp: 10.0,
        anchor_x: w.hub_x,
        target_x: w.hub_x,
        ..Troop::default()
    });
}

fn craftsman(w: &mut World) {
    peasant(w);
    w.troops.iter_mut().rev().take(1).for_each(|t| t.hammer = true);
}

fn fighter(w: &mut World) {
    let (id, x) = (w.new_id(), w.hub_x);
    w.troops.push(Troop {
        id,
        kind: "warrior".into(),
        x,
        hp: 100.0,
        max_hp: 100.0,
        anchor_x: x + 1.0,
        target_x: x,
        ..Troop::default()
    });
}

fn citizens(w: &World) -> usize {
    w.troops.iter().filter(|t| t.serving()).count()
}

fn kinds(w: &World, kind: &str) -> usize {
    w.troops.iter().filter(|t| t.kind == kind).count()
}

#[test]
fn unten_ohne_werkstatt_wartet_ausruestung_oben() {
    let isl = island();
    assert!(gear_above(&isl, 1), "unten: oben liegt ein Schwert");
    assert!(!gear_above(&isl, 0), "Stufe 0 holt selbst");
}

#[test]
fn ohne_schwert_oben_geht_keiner() {
    let mut isl = island();
    isl.stages[0].sites.iter_mut().for_each(|s| s.swords = 0);
    assert!(!gear_above(&isl, 1), "nichts im Regal");
}

#[test]
fn buerger_holt_das_schwert_oben_und_kehrt_als_krieger_zurueck() {
    let data = test_data();
    let mut isl = island();
    let (mut went_up, mut back) = (false, false);
    for _ in 0..240 {
        run_island(&mut isl, &data, &[], 1.0);
        went_up |= isl.stages[0].troops.iter().any(|t| t.errand_from == 2);
        if kinds(&isl.stages[1], "warrior") == 1 {
            back = true;
            break;
        }
    }
    assert!(went_up, "der Bürger war oben");
    assert!(back, "ein Krieger steht unten");
    assert_eq!(kinds(&isl.stages[0], "warrior"), 0, "oben bleibt keiner hängen");
    assert!(
        isl.stages[0].troops.iter().all(|t| t.errand_from == 0),
        "keine Besorgung offen"
    );
    let swords: i64 = isl.stages[0].sites.iter().map(|s| s.swords).sum();
    assert_eq!(swords, 0, "das Schwert ist aus dem Regal");
}

/// B-1424, AC-01: Der Bogen liegt beim Bogner; wer ihn holt, kommt als Schütze zurück.
#[test]
fn buerger_holt_den_bogen_oben_und_kehrt_als_schuetze_zurueck() {
    let data = test_data();
    let mut isl = bare();
    shelf(&mut isl, "bowyer", |s| s.bows = 1);
    let above = kinds(&isl.stages[0], "archer");
    for _ in 0..240 {
        run_island(&mut isl, &data, &[], 1.0);
        if kinds(&isl.stages[1], "archer") == 1 {
            break;
        }
    }
    assert_eq!(kinds(&isl.stages[1], "archer"), 1, "ein Schütze steht unten");
    assert_eq!(kinds(&isl.stages[0], "archer"), above, "oben bleibt keiner hängen");
}

/// B-1424, AC-02: Leere Regale und ein volles Truppen-Limit halten den Bürger unten; ein Hammer zählt trotz Limit.
#[test]
fn volles_limit_oder_leeres_regal_haelt_ihn_unten() {
    let data = test_data();
    let mut empty = bare();
    for kind in ["workshop", "smithy", "bowyer"] {
        shelf(&mut empty, kind, |_| {});
    }
    let mut full = island();
    shelf(&mut full, "bowyer", |s| s.bows = 1);
    let (have, limit) = island_totals(&full);
    for _ in have..limit {
        fighter(&mut full.stages[0]);
    }
    for (name, isl) in [("leeres Regal", &mut empty), ("volles Limit", &mut full)] {
        assert!(!gear_above(isl, 1), "{name}: nichts zu holen");
        run_island(isl, &data, &[], 30.0);
        assert_eq!(citizens(&isl.stages[1]), 1, "{name}: der Bürger ist unten");
        assert!(
            isl.stages[0].troops.iter().all(|t| t.errand_from == 0),
            "{name}: keiner oben"
        );
    }
    shelf(&mut full, "workshop", |s| s.hammers = 1);
    assert!(gear_above(&full, 1), "für den Hammer geht er auch bei vollem Limit");
}

/// B-1424: Es laufen nie mehr Bürger los, als Ausrüstung im Regal liegt (Beispiel: zwei Schwerter, drei Bürger), auch mit
/// zwei Königen, je einer oben und unten.
#[test]
fn nie_mehr_laeufer_als_ausruestung() {
    let data = test_data();
    let mut isl = island();
    shelf(&mut isl, "smithy", |s| s.swords = 2);
    (0..2).for_each(|_| peasant(&mut isl.stages[1]));
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 1);
    isl.stages.iter_mut().for_each(craftsman); // sonst legt die Burg am Morgen einen Gürtel hin
    let mut most = 0;
    for _ in 0..240 * 30 {
        run_island(&mut isl, &data, &[], DT / 2.0);
        let swords: i64 = isl.stages[0].sites.iter().map(|s| s.swords).sum();
        let going = |w: &World| {
            let on_way = |t: &&Troop| {
                t.job
                    .as_ref()
                    .is_some_and(|j| j.r#type == "ascend" || j.r#type == "fetchSword")
            };
            w.troops.iter().filter(on_way).count() as i64
        };
        let runners = going(&isl.stages[0]) + going(&isl.stages[1]);
        assert!(runners <= swords, "{runners} Läufer für {swords} Schwerter");
        most = most.max(runners);
    }
    assert!(most > 0, "keiner ging los");
    assert_eq!(kinds(&isl.stages[1], "warrior"), 2, "zwei Krieger unten");
    assert_eq!(citizens(&isl.stages[1]), 2, "der dritte und der Handwerker blieben");
}

/// B-1392: Speichern mitten in der Besorgung: Der Bürger steht oben, holt nach dem Laden seine Waffe und kehrt in seine Ebene
/// zurück. Ein Stand mit einer Herkunft, die es nicht gibt, lässt ihn oben.
#[test]
fn speichern_mitten_in_der_besorgung() {
    let data = test_data();
    let mut isl = island();
    while !isl.stages[0].troops.iter().any(|t| t.errand_from == 2) {
        run_island(&mut isl, &data, &[], DT);
        assert!(isl.stages[0].time < 60.0, "er kommt oben an");
    }
    let raw = save_json(&isl, "2026-12-25T00:00:00Z");
    let mut back = load_island(&data, &raw);
    assert!(
        back.stages[0].troops.iter().any(|t| t.errand_from == 2),
        "die Herkunft steht im Stand"
    );
    back.stages.iter_mut().for_each(|w| w.drops.clear());
    run_island(&mut back, &data, &[], 60.0);
    assert_eq!(
        (kinds(&back.stages[0], "warrior"), kinds(&back.stages[1], "warrior")),
        (0, 1)
    );
    let mut odd = load_island(&data, &raw.replace("\"errandFrom\":2", "\"errandFrom\":9"));
    run_island(&mut odd, &data, &[], 60.0);
    assert_eq!(
        (kinds(&odd.stages[0], "warrior"), kinds(&odd.stages[1], "warrior")),
        (1, 0)
    );
    assert!(
        odd.stages[0].troops.iter().all(|t| t.errand_from == 0),
        "er zählt nicht länger als angekommen"
    );
}

/// Ein Beruf schließt Waffe und Gürtel aus (`weapon_to_fetch`): Der Bergmann geht nicht vergeblich nach oben.
#[test]
fn bergmann_geht_nicht_nach_ausruestung() {
    let data = test_data();
    let mut isl = island();
    isl.stages[1]
        .troops
        .iter_mut()
        .for_each(|t| t.profession = "miner".into());
    for _ in 0..30 {
        run_island(&mut isl, &data, &[], 1.0);
        assert!(isl.stages[0].troops.iter().all(|t| t.errand_from == 0), "er war oben");
    }
}

#[test]
fn ohne_native_regeln_gibt_es_keine_besorgung() {
    let mut isl = island();
    let mut v = (*isl.values()).clone();
    v.native_rules = false;
    let v = std::sync::Arc::new(v);
    isl.stages
        .iter_mut()
        .for_each(|w| w.vals = Some(std::sync::Arc::clone(&v)));
    assert!(!gear_above(&isl, 1), "Go-Lauf");
}

/// Findet der Besorger oben nichts (hier: Gegner am Regal), pendelt er nicht, sondern wartet unten `FUTILE_WAIT` ab.
#[test]
fn ohne_fund_oben_kein_pendeln() {
    let data = test_data();
    let mut isl = island();
    isl.stages[0].sites.iter_mut().for_each(|s| s.hammers = 0);
    let ups = |isl: &Island| isl.stages[0].troops.iter().filter(|t| t.errand_from == 2).count();
    // oben nimmt ein anderer Bürger das Schwert (Auftrag fetchSword), sobald der Besorger oben ankommt
    let mut trips = 0;
    let mut was_up = false;
    for _ in 0..300 {
        if ups(&isl) == 1 && !was_up {
            was_up = true;
            trips += 1;
            let w0 = &mut isl.stages[0];
            w0.sites.iter_mut().for_each(|s| s.swords = 0); // das Regal ist leer, der Besuch war umsonst
        } else if ups(&isl) == 0 {
            was_up = false;
        }
        run_island(&mut isl, &data, &[], 1.0 / 30.0);
    }
    assert_eq!(trips, 1, "ein Weg, danach Wartezeit statt Pendeln");
}

/// EQ1.5 (B-1209) AC-01: Der Besorger bleibt über den Wechsel als Figur erhalten (Art, Leben) und meldet Verlassen und
/// Erscheinen an der Treppe, damit die Anzeige ein- und ausblendet.
#[test]
fn besorger_bleibt_ueber_den_wechsel_erhalten() {
    let data = test_data();
    let mut isl = island();
    let (hp, max_hp) = {
        let t = isl.stages[1].troops.iter().find(|t| !t.is_wild()).expect("Bürger");
        (t.hp, t.max_hp)
    };
    let stairs_down = built_stairs(&isl.stages[0], "stairsDown").unwrap_or(isl.stages[0].hub_x);
    let (mut arrived, mut left, mut shown) = (false, false, false);
    let has = |ev: &[crate::state::Event], t: &str| ev.iter().any(|e| e.get("type") == Some(&t.into()));
    for _ in 0..240 {
        let ev = run_island(&mut isl, &data, &[], 1.0);
        left |= has(&ev[1], "stairsLeave");
        shown |= has(&ev[0], "stairsArrive");
        if let Some(t) = isl.stages[0].troops.iter().find(|t| t.errand_from == 2) {
            arrived = true;
            assert_eq!((t.kind.as_str(), t.hp, t.max_hp), ("citizen", hp, max_hp));
            assert!((t.x - stairs_down).abs() < 40.0, "oben beginnt der Weg an der Treppe");
            break;
        }
    }
    assert!(arrived, "der Besorger erscheint oben");
    assert!(left && shown, "Verlassen und Erscheinen werden gemeldet");
}

/// AC-03: gleiche Eingabe, gleicher Ablauf.
#[test]
fn besorgung_ist_deterministisch() {
    let data = test_data();
    let snap = |isl: &Island| -> Vec<(usize, i64, String, f64)> {
        isl.stages
            .iter()
            .enumerate()
            .flat_map(|(i, w)| w.troops.iter().map(move |t| (i, t.errand_from, t.kind.clone(), t.x)))
            .collect()
    };
    let (mut a, mut b) = (island(), island());
    for _ in 0..120 {
        run_island(&mut a, &data, &[], 1.0);
        run_island(&mut b, &data, &[], 1.0);
        assert_eq!(snap(&a), snap(&b));
    }
}

/// Ausnahmefall: Die Treppe ist weg, der Besorger bricht ab und bleibt in seiner Stufe.
#[test]
fn ohne_treppe_bleibt_der_besorger_unten() {
    let data = test_data();
    let mut isl = island();
    isl.stages[1].sites.iter_mut().for_each(|s| {
        if s.kind == "stairsUp" {
            s.state = "unpaid".into();
        }
    });
    run_island(&mut isl, &data, &[], 30.0);
    assert!(
        isl.stages[0].troops.iter().all(|t| t.errand_from == 0),
        "keiner ging hinauf"
    );
}
