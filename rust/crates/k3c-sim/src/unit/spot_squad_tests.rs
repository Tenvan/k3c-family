//! B-1396: Gruppen und Trupps hinter dem Banner stehen im Angriff nebeneinander und wirken trotzdem alle.

use super::spot_testutil::*;
use crate::enemies::testutil::DT;
use crate::state::World;

/// Ein Führer mit `n` Kriegern, schon im Angriff nach rechts.
fn sortie(w: &mut World, n: usize) -> Vec<i64> {
    let ids = crowd(w, "warrior", n + 1, 1.0);
    for t in w.troops.iter_mut().filter(|t| ids.contains(&t.id)) {
        t.group = ids[0];
        (t.leader, t.sortie) = (t.id == ids[0], f64::from(u8::from(t.id == ids[0])));
    }
    ids
}

#[test]
fn die_gruppe_greift_das_portal_nebeneinander_und_mit_voller_kraft_an() {
    let siege = |old: bool| {
        let mut w = yard("groups", 20.0);
        if old {
            legacy(&mut w);
        }
        w.portals = vec![250.0];
        w.portal_hp = vec![1e9];
        w.portal_defense = vec![1e9];
        let ids = sortie(&mut w, 5);
        run(&mut w, 20.0);
        let start = w.portal_hp[0];
        run(&mut w, 10.0);
        (start - w.portal_hp[0], xs(&w, &ids))
    };
    let (new, at) = siege(false);
    apart(at.clone(), MIN);
    assert!(at.iter().all(|x| *x < 250.0), "jenseits des Portals: {at:.1?}");
    assert!(at[0] > 248.5, "der Führer steht vorn: {at:.1?}");
    assert!(new > 0.0);
    let old = siege(true).0;
    assert!(
        (new - old).abs() <= old * 0.06,
        "die Gruppe schlägt anders zu: {new} statt {old}"
    ); // ein Schlag je Kopf Unterschied
}

#[test]
fn zwei_gruppen_am_selben_ziel_stehen_nebeneinander_und_pendeln_nicht() {
    let mut w = yard("groups", 20.0);
    w.portals = vec![250.0];
    w.portal_hp = vec![1e9];
    w.portal_defense = vec![1e9];
    let mut ids = sortie(&mut w, 5);
    ids.extend(sortie(&mut w, 5));
    let e = dummy(&mut w, 240.0);
    run(&mut w, 25.0);
    let at = xs(&w, &ids);
    apart(at.clone(), MIN);
    run(&mut w, 5.0);
    assert_eq!(xs(&w, &ids), at);
    assert!(hurt(&w, e) > 0.0);
}

/// Ein Monarch mit Banner nach rechts und je fünf Kriegern und Schützen; `pi` steht bei Hub + `x`.
fn banner(w: &mut World, pi: usize, x: f64) -> Vec<i64> {
    let mut ids = crowd(w, "warrior", 5, 1.0);
    ids.extend(crowd(w, "archer", 5, 1.0));
    let hub = w.hub_x;
    let p = &mut w.players[pi];
    (p.banner, p.banner_out, p.x) = (1, true, hub + x);
    let king = p.id;
    for t in w.troops.iter_mut().filter(|t| ids.contains(&t.id)) {
        t.group = king;
    }
    ids
}

#[test]
fn hinter_dem_banner_stehen_sie_nebeneinander_soldaten_voraus() {
    let mut w = yard("general", 20.0);
    let ids = banner(&mut w, 0, 40.0);
    run(&mut w, 20.0);
    let (at, king) = (xs(&w, &ids), w.players[0].x);
    apart(at.clone(), MIN);
    assert!(
        at[..5].iter().all(|x| *x > king && *x < king + 9.0),
        "Soldaten voraus: {at:.1?}"
    );
    assert!(
        at[5..].iter().all(|x| *x < king && *x > king - 9.0),
        "Schützen dahinter: {at:.1?}"
    );
    run(&mut w, 5.0);
    assert_eq!(xs(&w, &ids), at);
}

#[test]
fn reitet_der_koenig_weiter_zieht_der_trupp_geschlossen_mit() {
    let mut w = yard("general", 20.0);
    let ids = banner(&mut w, 0, 40.0);
    run(&mut w, 20.0);
    let before = xs(&w, &ids);
    for _ in 0..90 {
        w.players[0].x += 2.0 * DT;
        run(&mut w, DT);
        apart(xs(&w, &ids), MIN);
    }
    run(&mut w, 3.0);
    for (now, was) in xs(&w, &ids).iter().zip(before) {
        assert!((now - was - 6.0).abs() < 1e-6, "Reihe zerfällt: {was:.2} -> {now:.2}");
    }
}

#[test]
fn die_trupps_zweier_monarchen_stehen_nicht_ineinander() {
    let mut w = yard("general", 20.0);
    let mut ids = banner(&mut w, 0, 40.0);
    ids.extend(banner(&mut w, 1, 42.0));
    run(&mut w, 20.0);
    apart(xs(&w, &ids), MIN);
    // Beide reiten aufeinander zu und halten: Die Reihen dürfen sich durchdringen, stehen danach aber frei
    w.players[0].x += 3.0;
    run(&mut w, 10.0);
    apart(xs(&w, &ids), MIN);
}

#[test]
fn der_trupp_kaempft_am_ziel_mit_voller_kraft() {
    let fight = |old: bool| {
        let mut w = yard("general", 20.0);
        if old {
            legacy(&mut w);
        }
        banner(&mut w, 0, 40.0);
        let e = dummy(&mut w, 246.0);
        run(&mut w, 15.0);
        let start = hurt(&w, e);
        run(&mut w, 10.0);
        hurt(&w, e) - start
    };
    let (new, old) = (fight(false), fight(true));
    assert!(
        (new - old).abs() <= old * 0.06,
        "der Trupp kämpft anders: {new} statt {old}"
    );
}

/// Der Monarch nimmt das Banner vor der Mauer auf, hinter der schon eine lange Reihe steht.
fn banner_at_a_full_gate() -> (World, Vec<i64>, Vec<i64>) {
    let mut w = yard("general", 20.0);
    let mut post = crowd(&mut w, "warrior", 20, 1.0);
    post.extend(crowd(&mut w, "archer", 6, 1.0));
    run(&mut w, 20.0);
    let ids = banner(&mut w, 0, 22.9);
    run(&mut w, 15.0);
    (w, ids, post)
}

#[test]
fn am_vollen_tor_sammelt_sich_der_trupp_beim_koenig_und_nicht_hinter_der_ganzen_reihe() {
    let (w, ids, post) = banner_at_a_full_gate();
    let (at, king) = (xs(&w, &ids), w.players[0].x);
    let all: Vec<f64> = at.iter().chain(&xs(&w, &post)).copied().collect();
    apart(all, MIN);
    let far = at.iter().map(|x| (x - king).abs()).fold(0.0, f64::max);
    assert!(
        far < 14.0,
        "einer steht {far:.1} Units vom König: {at:.1?} um {king:.1}"
    );
}

#[test]
fn reitet_er_vom_vollen_tor_ins_feld_schliesst_der_trupp_auf() {
    let (mut w, ids, _) = banner_at_a_full_gate();
    for _ in 0..450 {
        w.players[0].x += 4.0 * DT;
        run(&mut w, DT);
    }
    run(&mut w, 15.0);
    let (at, king) = (xs(&w, &ids), w.players[0].x);
    apart(at.clone(), MIN);
    assert!(
        at[..5].iter().all(|x| *x > king + 2.0),
        "Soldaten voraus: {at:.1?} um {king:.1}"
    );
    assert!(
        at[5..].iter().all(|x| *x < king - 2.0),
        "Schützen dahinter: {at:.1?} um {king:.1}"
    );
    let far = at.iter().map(|x| (x - king).abs()).fold(0.0, f64::max);
    assert!(far < 10.0, "einer hängt {far:.1} Units nach: {at:.1?} um {king:.1}");
}

/// Steht der Gegner schon an der Mauer, kämpft die Gruppe von ihren Plätzen aus und läuft nicht erst hinter die Reihe.
#[test]
fn wer_schon_hinter_dem_gegner_steht_laeuft_beim_angriff_nicht_zurueck() {
    let mut w = yard("groups", 20.0);
    let ids = crowd(&mut w, "warrior", 20, 1.0);
    run(&mut w, 20.0);
    let before = xs(&w, &ids);
    let mut front: Vec<usize> = (0..20).collect();
    front.sort_by(|a, b| before[*b].total_cmp(&before[*a]));
    let group: Vec<i64> = front[..6].iter().map(|i| ids[*i]).collect();
    for t in w.troops.iter_mut().filter(|t| group.contains(&t.id)) {
        t.group = group[0];
        (t.leader, t.sortie) = (t.id == group[0], f64::from(u8::from(t.id == group[0])));
    }
    let e = dummy(&mut w, 221.0);
    run(&mut w, 1.0);
    let mut back: f64 = 0.0;
    for _ in 0..150 {
        run(&mut w, DT);
        let now = xs(&w, &ids);
        back = now.iter().zip(&before).map(|(n, b)| b - n).fold(back, f64::max);
    }
    assert!(back < 1.0, "einer läuft {back:.1} Units zurück");
    assert!(hurt(&w, e) > 0.0);
}
