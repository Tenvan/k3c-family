//! Wechsel: zugleich, über Kreuz, durch alle Ebenen, und was am Ankunftsort steht.

use super::*;
use crate::enemies::testutil::spawn;

#[test]
fn beide_im_selben_takt_in_dieselbe_ebene() {
    let (data, mut isl) = apart("zugleich", &[0, 1]);
    to_stairs(&mut isl, 0, DOWN);
    to_stairs(&mut isl, 1, DOWN);
    tick(&mut isl, &data, &[0, 1]);
    assert_eq!(stages(&isl), (Some(1), Some(1)));
    let w = &isl.stages[1];
    assert_eq!(w.players.iter().map(|p| p.index).collect::<Vec<_>>(), [0, 1]);
    assert_ne!(w.players[0].id, w.players[1].id);
    assert_eq!((w.players[0].x, w.players[1].x), (w.hub_x - 3.0, w.hub_x + 3.0));
    assert_eq!(count(&w.events, "arrived"), 2);
}

#[test]
fn ueber_kreuz_im_selben_takt() {
    let (data, mut isl) = split("kreuz", &[0, 1]);
    for (i, gold) in [(0, 7), (1, 11)] {
        let p = king_mut(&mut isl, i);
        (p.gold, p.stamina_used, p.shield, p.shield_for) = (gold, 20.0 + i as f64, 5.0, 60.0);
    }
    let skills = [king(&isl, 0).skills.clone(), king(&isl, 1).skills.clone()];
    to_stairs(&mut isl, 0, DOWN);
    to_stairs(&mut isl, 1, UP);
    tick(&mut isl, &data, &[0, 1]);
    assert_eq!(stages(&isl), (Some(1), Some(0)));
    assert_eq!(isl.player_count(), 2);
    for (i, gold) in [(0, 7), (1, 11)] {
        let p = king(&isl, i);
        assert_eq!((p.gold, p.shield), (gold, 5.0), "Monarch {i}");
        assert_eq!(p.skills, skills[i as usize], "Monarch {i}");
        assert!(p.stamina_used > 10.0, "Monarch {i}: Ausdauer {}", p.stamina_used);
    }
    // Beide halten die Taste weiter: niemand geht zurück, keine Münze geht verloren.
    for _ in 0..90 {
        to_stairs(&mut isl, 0, UP);
        to_stairs(&mut isl, 1, DOWN);
        tick(&mut isl, &data, &[0, 1]);
    }
    assert_eq!(stages(&isl), (Some(1), Some(0)));
    assert_eq!((king(&isl, 0).gold, king(&isl, 1).gold), (7, 11));
}

#[test]
fn einer_geht_durch_alle_ebenen_der_andere_bleibt() {
    let (data, mut isl) = apart("durch", &[0, 1, 2, 3, 4]);
    let stay = isl.stages[0].hub_x + 40.0;
    for (kind, targets) in [(DOWN, [1, 2, 3, 4]), (UP, [3, 2, 1, 0])] {
        for to in targets {
            put(&mut isl, 1, stay);
            king_mut(&mut isl, 0).gold = 9;
            take_stairs(&mut isl, &data, 0, kind);
            assert_eq!(stages(&isl), (Some(to), Some(0)));
            assert_eq!(king(&isl, 0).gold, 9, "Stufe {to}");
            assert!((king(&isl, 1).x - stay).abs() < 0.01, "der andere steht still");
        }
    }
    let times: Vec<f64> = isl.stages.iter().map(|w| w.time).collect();
    assert!(
        times.iter().all(|t| *t == times[0]),
        "eine Zeit in allen Stufen: {times:?}"
    );
}

/// Der andere Monarch steht schon genau am Ankunftsort: beide stehen dort, keiner wird verschoben oder blockiert.
#[test]
fn ankunft_auf_dem_anderen_monarchen() {
    let (data, mut isl) = split("belegt", &[0, 1]);
    let spot = isl.stages[1].hub_x - 3.0;
    put(&mut isl, 1, spot);
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(stages(&isl), (Some(1), Some(1)));
    assert_eq!((king(&isl, 0).x, king(&isl, 1).x), (spot, spot));
    to_stairs(&mut isl, 1, UP);
    tick(&mut isl, &data, &[1]);
    assert_eq!(stages(&isl), (Some(1), Some(0)));
}

/// Ein neuer Druck direkt nach der Ankunft (die Hälfte ist noch schwarz) führt nicht zurück: Die Treppen liegen in jeder
/// Ebene außer Reichweite des Ankunftsorts.
#[test]
fn druecken_nach_der_ankunft_fuehrt_nicht_zurueck() {
    let (_, isl) = apart("weit", &[0, 1, 2, 3, 4]);
    let range = isl.values().hub.travel.range_units;
    for w in &isl.stages {
        for s in w.sites.iter().filter(|s| s.kind == UP || s.kind == DOWN) {
            for spot in [w.hub_x - 3.0, w.hub_x + 3.0] {
                assert!((s.x - spot).abs() > range, "{} in Tiefe {}", s.kind, w.biome.depth);
            }
        }
    }
}

/// Drei Fledermäuse an der Burg der Zielstufe; Monarch 0 kommt mit `gold` an und rührt sich `seconds` lang nicht. Liefert
/// die verlorenen Münzen (wieder aufgehobene zählen nicht) und ob die Krone gefallen ist.
fn blind_arrival(gold: i64, seconds: f64) -> (i64, bool) {
    let (data, mut isl) = apart("empfang", &[0, 1]);
    isl.stages[1].enemies.clear();
    let x = isl.stages[1].hub_x - 3.0;
    for d in [-1.0, 0.5, 1.0] {
        spawn(&mut isl.stages[1], "bat", x + d);
    }
    king_mut(&mut isl, 0).gold = gold;
    to_stairs(&mut isl, 0, DOWN);
    tick(&mut isl, &data, &[0]);
    assert_eq!(isl.stage_of(0), Some(1));
    run(&mut isl, &data, seconds);
    (gold - king(&isl, 0).gold, king(&isl, 0).crown.is_some())
}

/// Ankunft mitten unter Gegnern: Der Monarch kommt an und ist sofort angreifbar, die Partie läuft weiter.
#[test]
fn ankunft_unter_gegnern_kostet_gold_oder_krone() {
    let (lost, crown) = blind_arrival(14, 1.2);
    println!("Ankunft unter drei Fledermäusen, 1,2 s reglos: {lost} Münzen, Krone gefallen: {crown}");
    assert!(lost > 0 && !crown);
    let (_, crown) = blind_arrival(0, 1.2);
    println!("dasselbe ohne Gold: Krone gefallen: {crown}");
    assert!(crown);
}

/// Solange die neue Ebene lädt (1,1 bis 1,2 s), sieht der Spieler nichts. In dieser Zeit sollte ihn kein Treffer kosten.
#[test]
#[ignore = "Befund: kein Schutz nach der Ankunft, der Monarch verliert Gold oder Krone, während seine Hälfte noch schwarz ist"]
fn ankunft_ist_waehrend_des_ladens_geschuetzt() {
    assert_eq!(blind_arrival(14, 1.2), (0, false));
    assert_eq!(blind_arrival(0, 1.2), (0, false));
}
