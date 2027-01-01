//! B-1333: Münzen sammeln, zahlen, übergeben und beim Bauen helfen.
use super::testutil::*;
use super::{CompanionCommand, find};
use crate::state::{Coin, Job, Site, Troop, World};

fn pay() -> CompanionCommand {
    CompanionCommand {
        pay: true,
        ..CompanionCommand::default()
    }
}

fn coin(w: &mut World, x: f64) {
    let id = w.new_id();
    w.coins.push(Coin {
        id,
        x,
        ..Coin::default()
    });
}

/// Ein unbezahlter Turm am Begleiter, andere Plätze sind weg.
fn tower(w: &mut World) -> i64 {
    let (id, x) = (w.new_id(), w.companions.list[0].x);
    w.sites = vec![Site {
        id,
        kind: "tower".into(),
        x,
        state: "unpaid".into(),
        ..Site::default()
    }];
    w.hub_level = 9;
    id
}

#[test]
fn er_sammelt_bis_der_beutel_voll_ist() {
    let (_, _, mut isl) = with_companion(2);
    let max = cfg(&isl).purse_max;
    let w = &mut isl.stages[0];
    let x = w.companions.list[0].x;
    for _ in 0..max + 3 {
        coin(w, x);
    }
    let events = alone(w, &go(0.0), 0.1);
    assert_eq!((w.companions.list[0].gold, w.coins.len()), (max, 3));
    assert_eq!(named(&events, "coinPickup")[0]["companion"], 2);
}

/// Steht der Monarch dabei, sammelt er zuerst.
#[test]
fn der_monarch_sammelt_zuerst() {
    let (data, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    w.players[0].x = w.companions.list[0].x;
    let (x, gold) = (w.players[0].x, w.players[0].gold);
    coin(w, x);
    once(&mut isl, &data, &go(0.0));
    assert_eq!(
        (isl.stages[0].players[0].gold, isl.stages[0].companions.list[0].gold),
        (gold + 1, 0)
    );
}

/// Er zahlt aus dem eigenen Beutel an derselben Stelle wie ein Monarch; Loslassen gibt die Anzahlung zurück.
#[test]
fn er_zahlt_aus_dem_eigenen_beutel() {
    let (_, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    let id = tower(w);
    let price = crate::world::links::site_cost(w, None, &w.sites[0]).gold;
    w.companions.list[0].gold = price + 2;
    let royal: Vec<i64> = w.players.iter().map(|p| p.gold).collect();
    let events = alone(w, &pay(), 0.1);
    assert_eq!(
        (w.site(id).expect("Platz").paid_gold, w.companions.list[0].gold),
        (1, price + 1)
    );
    assert_eq!(named(&events, "coinGive")[0]["companion"], 2);
    alone(w, &go(0.0), 0.1);
    assert_eq!(
        (w.site(id).expect("Platz").paid_gold, w.coins.len()),
        (0, 1),
        "losgelassen: zurück"
    );
    w.coins.clear();
    w.companions.list[0].gold = price;
    alone(w, &pay(), 0.3 * (price + 1) as f64);
    assert_eq!(w.site(id).expect("Platz").state, "waitingMaterial");
    assert_eq!((w.companions.list[0].gold, w.players.len()), (0, 2));
    assert_eq!(
        w.players.iter().map(|p| p.gold).collect::<Vec<_>>(),
        royal,
        "die Monarchen zahlen nichts"
    );
}

/// Übergabe durch Fallenlassen, in beide Richtungen.
#[test]
fn muenzen_wechseln_den_besitzer() {
    let (data, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    w.sites.clear();
    w.hub_site = None;
    w.players[0].x = w.companions.list[0].x;
    w.companions.list[0].gold = 3;
    let gold = w.players[0].gold;
    once(&mut isl, &data, &pay());
    run(&mut isl, &data, &go(0.0), 0.6);
    let state = |isl: &crate::island::Island| (isl.stages[0].players[0].gold, isl.stages[0].companions.list[0].gold);
    assert_eq!(state(&isl), (gold + 1, 2));
    let drop = vec![crate::state::PlayerCommand {
        pay: true,
        ..Default::default()
    }];
    run_with(&mut isl, &data, &drop, &go(0.0), 1.0 / 30.0);
    run(&mut isl, &data, &go(0.0), 0.6);
    assert_eq!(state(&isl), (gold, 3));
}

/// Wer allein wirft und stehen bleibt, hebt nicht gleich wieder auf; nach dem Weggehen schon.
#[test]
fn eigene_muenze_bleibt_liegen_solange_er_dort_steht() {
    let (data, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    w.sites.clear();
    w.hub_site = None;
    let x = w.players[0].x - 10.0;
    (w.companions.list[0].x, w.companions.list[0].gold) = (x, 1);
    once(&mut isl, &data, &pay());
    run(&mut isl, &data, &go(0.0), 3.0);
    assert_eq!((isl.stages[0].coins.len(), find(&isl, 2).expect("da").1.gold), (1, 0));
    run(&mut isl, &data, &go(-1.0), 1.0);
    run(&mut isl, &data, &go(1.0), 1.2);
    assert_eq!((isl.stages[0].coins.len(), find(&isl, 2).expect("da").1.gold), (0, 1));
}

/// Fortschritt der Baustelle nach einer Sekunde; der Arbeiter ist nur an der Baustelle oder fehlt.
fn progress(worker: bool, cmd: &CompanionCommand) -> (f64, Option<i64>) {
    let (_, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    let id = tower(w);
    w.sites[0].state = "waitingWorker".into();
    if worker {
        let (tid, x) = (w.new_id(), w.sites[0].x);
        w.troops.push(Troop {
            id: tid,
            kind: "citizen".into(),
            x,
            job: Some(Job {
                r#type: "build".into(),
                site_id: id,
                ..Job::default()
            }),
            ..Troop::default()
        });
    }
    alone(w, cmd, 1.0);
    (w.sites[0].build_progress, w.companions.list[0].building)
}

#[test]
fn er_beschleunigt_nur_laufende_baustellen() {
    let (done, at) = progress(true, &go(0.0));
    let seconds = k3c_data::load_all(&k3c_data::Source::Embedded)
        .expect("Daten")
        .buildings["tower"]
        .build_seconds;
    assert!((done - 1.0 / seconds).abs() < 1e-6, "{done}");
    assert!(at.is_some());
    assert_eq!(progress(false, &go(0.0)), (0.0, None), "ohne Arbeiter baut er nicht");
    assert_eq!(progress(true, &go(1.0)).1, None, "im Laufen hilft er nicht");
}

/// Mit Arbeiter im echten Takt: Die Baustelle ist mit Helfer etwa doppelt so schnell fertig.
#[test]
fn mit_helfer_ist_der_bau_eher_fertig() {
    let ticks = |helps: bool| {
        let (data, _, mut isl) = with_companion(2);
        let w = &mut isl.stages[0];
        let id = tower(w);
        w.sites[0].state = "waitingWorker".into();
        let (tid, x) = (w.new_id(), w.sites[0].x);
        w.troops.push(Troop {
            id: tid,
            kind: "citizen".into(),
            hammer: true,
            x,
            hp: 40.0,
            max_hp: 40.0,
            anchor_x: w.hub_x,
            ..Troop::default()
        });
        if !helps {
            super::leave(&mut isl, 2);
        }
        for i in 0..1800 {
            once(&mut isl, &data, &go(0.0));
            if isl.stages[0].site(id).is_none_or(|s| s.state == "built") {
                return i;
            }
        }
        panic!("nicht fertig")
    };
    let (slow, fast) = (ticks(false), ticks(true));
    assert!(fast * 10 < slow * 7, "allein {slow}, mit Helfer {fast}");
}

/// Er zahlt jeden Bau und Ausbau mit: Treppe, Schiff, Turm und die nächste Stufe. Besondere Bauten kommen mit dem Hub-Ausbau.
#[test]
fn er_zahlt_jeden_bau_und_ausbau() {
    for (kind, state) in [
        ("stairsDown", "unpaid"),
        ("ship", "unpaid"),
        ("tower", "unpaid"),
        ("tower", "built"),
    ] {
        let (_, _, mut isl) = with_companion(2);
        let w = &mut isl.stages[0];
        tower(w);
        (w.sites[0].kind, w.sites[0].state) = (kind.into(), state.into());
        w.companions.list[0].gold = 1;
        alone(w, &pay(), 0.1);
        let s = &w.sites[0];
        assert_eq!(
            (s.paid_gold + s.upgrade_paid, w.companions.list[0].gold),
            (1, 0),
            "{kind}"
        );
    }
}

/// Auslösen bleibt beim Monarchen: Am fertigen besonderen Bau fällt je Druck höchstens eine Münze, sonst geschieht nichts.
#[test]
fn besondere_bauten_loest_er_nicht_aus() {
    for kind in ["drumTower", "teaHouse", "swordStone", "roundTable"] {
        let (_, _, mut isl) = with_companion(2);
        let w = &mut isl.stages[0];
        tower(w);
        (w.sites[0].kind, w.sites[0].state) = (kind.into(), "built".into());
        w.special.guest = true;
        w.nodes.clear();
        let before = w.special.clone();
        w.companions.list[0].gold = 20;
        if kind == "teaHouse" {
            let v = crate::world::vals(w);
            let king = crate::state::Player {
                x: w.sites[0].x,
                ..w.players[0].clone()
            };
            let quote = crate::building::special::quote(w, &v, &king);
            assert!(quote.is_some(), "der Monarch könnte hier auslösen");
        }
        let events = alone(w, &pay(), 2.0);
        assert!(
            named(&events, "specialUsed").is_empty() && w.special == before,
            "{kind}"
        );
        assert_eq!(named(&events, "coinDrop").len(), 1, "{kind}: gehalten");
    }
}

/// Horn, Banner und Händler gehören den Monarchen, Schild und Schnellreiseportal zahlt er mit.
#[test]
fn horn_banner_und_haendler_bleiben_beim_monarchen() {
    use crate::combat::spots::{CombatSpot, SpotKind};
    use crate::economy::PayTarget;
    let spot = |kind| PayTarget::Combat {
        spot: CombatSpot {
            kind,
            ..CombatSpot::default()
        },
        key: String::new(),
    };
    let may = super::work::may_pay;
    assert!(!may(&spot(SpotKind::Trigger)) && !may(&spot(SpotKind::Banner)));
    assert!(!may(&PayTarget::Merchant("sell".into())) && !may(&PayTarget::Merchant("buy".into())));
    assert!(may(&spot(SpotKind::Shield)) && may(&spot(SpotKind::Gate)) && may(&PayTarget::Site(1)));
}

/// Verlorene Münzen des Monarchen lässt er liegen, solange dessen Sperre gilt; danach darf er sie nehmen.
#[test]
fn verlorenes_gold_des_monarchen_bleibt_liegen() {
    let (_, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    w.players[0].x = w.companions.list[0].x;
    crate::crown::hit_coins(w, 0, 1);
    let (at, until) = (w.coins[0].x, w.coins[0].blocked_until);
    w.companions.list[0].x = at;
    alone(w, &go(0.0), until - w.time - 0.1);
    assert_eq!((w.coins.len(), w.companions.list[0].gold), (1, 0));
    alone(w, &go(0.0), 0.2);
    assert_eq!((w.coins.len(), w.companions.list[0].gold), (0, 1));
}

/// Eine losgelassene Anzahlung des Monarchen ist keine Übergabe.
#[test]
fn die_anzahlung_des_monarchen_gehoert_ihm() {
    let (data, _, mut isl) = with_companion(2);
    let w = &mut isl.stages[0];
    let id = tower(w);
    w.players[0].x = w.companions.list[0].x;
    let hold = vec![crate::state::PlayerCommand {
        pay: true,
        ..Default::default()
    }];
    run_with(&mut isl, &data, &hold, &go(0.0), 0.8);
    let w = &isl.stages[0];
    assert!(
        w.site(id).expect("Platz").paid_gold > 0,
        "{:?} {:?}",
        w.sites,
        w.players[0]
    );
    run(&mut isl, &data, &go(0.0), 1.0);
    let w = &isl.stages[0];
    assert_eq!(w.site(id).expect("Platz").paid_gold, 0);
    assert_eq!(w.companions.list[0].gold, 0, "der Begleiter nimmt sie nicht");
    assert!(!w.coins.is_empty());
}
