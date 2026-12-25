//! Fluchttempo der Bürger (B-1420/AC-05, 🧑 2026-12-24): Wer vor nahen Feinden oder nach einem Treffer davonläuft, ist ein
//! Viertel schneller; alle anderen behalten ihr Tempo.

use crate::enemies::testutil::*;
use crate::state::World;
use crate::unit::step_troops;

const DT: f64 = 0.1;

/// Weg der Truppe `ti` in einem Takt.
fn way(w: &mut World, ti: usize) -> f64 {
    let v = w.vals.clone().expect("Wertesatz");
    let x = w.troops[ti].x;
    step_troops(w, &v, None, DT);
    (w.troops[ti].x - x).abs()
}

fn speed(w: &World, kind: &str) -> f64 {
    w.vals.as_ref().map_or(0.0, |v| v.troops[kind].speed)
}

fn close(got: f64, want: f64) {
    assert!((got - want).abs() < 1e-9, "{got} statt {want}");
}

/// Bauer weit vor der Burg in der Nacht und ein Feind im Abstand `foe` hinter ihm.
fn night(foe: f64) -> (World, usize, usize) {
    let mut w = quiet_world();
    let _players = [add_player(&mut w), add_player(&mut w)];
    let x = w.hub_x - 60.0;
    let ti = add_peasant(&mut w, x, "");
    let ei = spawn(&mut w, "goblin", x - foe);
    w.cycle.phase = "night".into();
    (w, ti, ei)
}

#[test]
fn getroffener_buerger_flieht_ein_viertel_schneller() {
    let (mut w, ti, _) = night(100.0);
    w.cycle.phase = "day".into();
    w.enemies.clear();
    w.troops[ti].fleeing = true;
    let s = speed(&w, "peasant");
    close(way(&mut w, ti), 1.25 * s * DT);
    w.weather_speed = 0.6;
    close(way(&mut w, ti), 1.25 * 0.6 * s * DT);
}

#[test]
fn zum_schutzplatz_nur_mit_nahem_feind_schneller() {
    let (mut w, ti, ei) = night(20.0);
    let s = speed(&w, "peasant");
    close(way(&mut w, ti), s * DT);
    w.enemies[ei].x = w.troops[ti].x - 5.0;
    close(way(&mut w, ti), 1.25 * s * DT);
    w.enemies[ei].hp = 0.0;
    close(way(&mut w, ti), s * DT);
}

#[test]
fn tempo_flackert_nicht_am_rand_der_hoerweite() {
    let (mut w, ti, ei) = night(20.0);
    let s = speed(&w, "peasant");
    let mut at = |dist: f64| {
        w.enemies[ei].x = w.troops[ti].x - dist;
        way(&mut w, ti)
    };
    close(at(8.1), s * DT);
    close(at(7.9), 1.25 * s * DT);
    close(at(8.1), 1.25 * s * DT);
    close(at(9.9), 1.25 * s * DT);
    close(at(10.1), s * DT);
    close(at(9.0), s * DT);
}

#[test]
fn andere_behalten_ihr_tempo() {
    let (mut w, ti, ei) = night(5.0);
    // ein Kämpfer auf dem Weg zum Posten neben dem Feind
    crate::unit::jobs::make_fighter(&mut w, ti, "warrior");
    w.enemies[ei].hp = 1e9;
    let s = speed(&w, "warrior");
    close(way(&mut w, ti), s * DT);
    // ohne native Regeln wie bisher
    let (mut w, ti, _) = night(5.0);
    legacy_rules(&mut w);
    let s = speed(&w, "peasant");
    close(way(&mut w, ti), s * DT);
    w.troops[ti].fleeing = true;
    close(way(&mut w, ti), s * DT);
}

/// Am Tag verfolgt ein Feind (Tempo 3) einen Bürger ohne Auftrag: Handwerker vor jedem Gegner, die anderen vor dem
/// freiwilligen Endboss und seinen Helfern. An der Grenze der Hörweite wechselt das Tempo nicht hin und her.
#[test]
fn am_tag_verfolgt_laeuft_er_gleichmaessig() {
    for hammer in [true, false] {
        let (mut w, ti, ei) = night(7.0);
        w.cycle.phase = "day".into();
        w.troops[ti].hammer = hammer;
        w.enemies[ei].side = !hammer;
        let s = speed(&w, "peasant");
        let (mut last, mut changes, mut fast) = (0.0, 0, 0);
        for _ in 0..80 {
            let got = way(&mut w, ti);
            changes += i32::from((got - last).abs() > 1e-9);
            fast += i32::from((got - 1.25 * s * DT).abs() < 1e-9);
            last = got;
            w.enemies[ei].x += 3.0 * DT;
        }
        assert!(changes <= 6, "Hammer {hammer}: {changes} Wechsel in 8 s");
        assert!(fast >= 25, "Hammer {hammer}: nur {fast} Takte im Fluchttempo");
        assert!(w.troops[ti].x - w.enemies[ei].x > 8.0, "Hammer {hammer}: entkommen");
    }
}

/// Ein Bürger mit Material auf dem Weg zur Burg und ein Feind im Abstand `foe` hinter ihm.
fn carrier(foe: f64, phase: &str) -> (World, usize, usize) {
    let (mut w, ti, ei) = night(foe);
    w.cycle.phase = phase.into();
    w.troops[ti].job = Some(crate::state::Job {
        r#type: "carry".into(),
        resource: "wood".into(),
        amount: 1,
        ..Default::default()
    });
    (w, ti, ei)
}

/// Mit Last vor einem nahen Feind in die Burg: ebenso schnell wie ohne (B-1420, Beispiel), mit und ohne Insel.
#[test]
fn traeger_rennt_vor_dem_feind_in_die_burg() {
    let mut isl = crate::state::IslandRef {
        stages: 1,
        ..Default::default()
    };
    for with_island in [false, true] {
        let (mut w, ti, ei) = carrier(5.0, "night");
        let v = w.vals.clone().expect("Wertesatz");
        let s = speed(&w, "peasant");
        let mut go = |w: &mut World| {
            let x = w.troops[ti].x;
            step_troops(w, &v, with_island.then_some(&mut isl), DT);
            assert!(w.troops[ti].job.is_some(), "behält seine Last");
            w.troops[ti].x - x
        };
        close(go(&mut w), 1.25 * s * DT);
        w.enemies[ei].x -= 30.0;
        close(go(&mut w), s * DT);
        // Am Tag bringt er seine Last auch neben der Wache eines Lagers ruhig heim: Er flieht nicht
        w.cycle.phase = "day".into();
        w.enemies[ei].guard = true;
        w.enemies[ei].x = w.troops[ti].x - 5.0;
        close(go(&mut w), s * DT);
    }
}

/// Wer mit einem anderen Auftrag am Feind vorbeikommt, läuft nicht davon.
#[test]
fn bauen_behaelt_sein_tempo() {
    let (mut w, ti, _) = night(5.0);
    w.troops[ti].hammer = true;
    let hub = w.hub_x;
    let si = built_site(&mut w, "wall", hub);
    w.sites[si].state = "waitingWorker".into();
    w.troops[ti].job = Some(crate::state::Job {
        r#type: "build".into(),
        site_id: w.sites[si].id,
        ..Default::default()
    });
    let s = speed(&w, "peasant");
    close(way(&mut w, ti), s * DT);
}

/// Ein Bogen liegt an der Burg, der Feind kommt schneller nach als ein normaler Schritt: Der Bürger flieht, bis er ihn nicht
/// mehr hört, statt an der Grenze der Hörweite den Auftrag zu nehmen, fallen zu lassen und stehen zu bleiben.
#[test]
fn auf_der_flucht_holt_er_nichts() {
    let (mut w, ti, ei) = night(7.0);
    let hub = w.hub_x;
    let si = built_site(&mut w, "bowyer", hub);
    w.sites[si].bows = 1;
    let (mut last, mut changes) = (0.0, 0);
    for _ in 0..80 {
        let got = way(&mut w, ti);
        changes += i32::from((got - last).abs() > 1e-9);
        last = got;
        w.enemies[ei].x += 3.3 * DT;
    }
    assert!(changes <= 4, "{changes} Wechsel in 8 s");
    w.enemies.clear();
    way(&mut w, ti);
    assert!(w.troops[ti].job.is_some(), "ohne Feind holt er den Bogen");
}
