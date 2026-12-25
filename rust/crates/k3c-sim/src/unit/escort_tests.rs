//! Begleitschutz (Go: `unit_escort_test.go`, B-647 Weg A): Ist ein Monarch beim kämpfenden Endboss, marschieren die
//! Kämpfer der Stufe zu ihm und treffen ihn; ohne Monarch in der Nähe bleiben sie auf ihrem Posten.

use super::escort::{escort_post, escort_post_at};
use super::spot::{GAP, LOOSE};
use super::spot_testutil::crowd;
use crate::enemies::testutil::*;
use crate::island::testutil::DT;
use crate::state::Troop;

#[test]
fn escort_post_at_liegt_auf_der_seite_des_hubs_in_reichweite() {
    let w = bare_world();
    let v = w.vals.clone().expect("Wertesatz");
    let archer = Troop {
        kind: "archer".into(),
        ..Troop::default()
    };
    let warrior = Troop {
        kind: "warrior".into(),
        ..Troop::default()
    };
    let boss_x = w.hub_x + 300.0; // Boss rechts vom Hub: die Truppen kommen von links
    let a = escort_post_at(&w, &v, &archer, boss_x);
    assert_eq!(a, boss_x - (v.troops["archer"].range * 0.8).max(1.0));
    let k = escort_post_at(&w, &v, &warrior, boss_x);
    assert_eq!(k, boss_x - (v.troops["warrior"].range * 0.8).max(1.0));
    let left = w.hub_x - 300.0; // Boss links: die Truppen kommen von rechts
    assert!(escort_post_at(&w, &v, &archer, left) > left);
    let blind = Troop {
        kind: "unbekannt".into(),
        ..Troop::default()
    };
    assert_eq!(
        escort_post_at(&w, &v, &blind, boss_x),
        boss_x - 1.0,
        "mindestens eine Unit Abstand"
    );
}

#[test]
fn truppen_begleiten_den_monarchen_zum_endboss() {
    let data = crate::island::testutil::test_data();
    let (mut isl, lair) = end_island(1);
    let v0 = isl.stages[0].vals.clone().expect("Wertesatz");
    let (archers, warriors) = unverwundbare_truppen(&mut isl.stages[0]);
    // Begleitschutz-Posten des ersten Schützen (Go: `escortPost(w, t)`, liest die Insel über `w.island`).
    let post = |isl: &mut crate::island::Island, t: usize| {
        let r = isl.stage_ref(0, &data.difficulty);
        let out = escort_post(&isl.stages[0], &v0, Some(&r), &isl.stages[0].troops[t]);
        isl.put_stage_ref(r);
        out
    };
    // Ohne Monarch am Boss: kein Begleitschutz (der Boss ist gar nicht erschienen).
    assert!(post(&mut isl, archers[0]).is_none(), "Begleitschutz ohne Endboss");
    isl.stages[0].players[0].x = lair - 10.0; // näher als triggerUnits: der Boss erscheint und der Begleitschutz rastet ein
    steps(&mut isl, &data, 2.0);
    let boss = isl.stages[0]
        .enemies
        .iter()
        .position(|e| e.boss)
        .expect("Endboss nicht erschienen");
    isl.stages[0].enemies[boss].hp = 1e9;
    isl.stages[0].enemies[boss].max_hp = 1e9; // der Test prüft den Marsch, nicht den Sieg
    steps(&mut isl, &data, 120.0);
    let w = &isl.stages[0];
    let v = w.vals.clone().expect("Wertesatz");
    let row = 2.0 * (GAP + LOOSE); // zu dritt nebeneinander (B-1396)
    let far = |ids: &[usize]| {
        ids.iter()
            .map(|t| (w.troops[*t].x - w.enemies[boss].x).abs())
            .fold(0.0, f64::max)
    };
    let (a, k) = (far(&archers), far(&warriors[1..])); // von dreien bleibt einer als Wache (NW10.2)
    assert!(
        a <= v.troops["archer"].range * 0.8 + row + 0.3,
        "Schütze steht {a:.1} vom Boss"
    );
    assert!(
        k <= v.troops["warrior"].range + row + 0.3,
        "Krieger steht {k:.1} vom Boss"
    );
    let home = (w.troops[warriors[0]].x - w.hub_x).abs();
    assert!(home < 20.0, "die Wache steht {home:.1} von der Burg");
    assert!(w.enemies[boss].hp < 1e9, "kein Truppenschaden am Boss");
    // Der Begleitschutz bleibt noch, wenn der Monarch weggeht, und endet mit dem Tod des Bosses.
    let hub = w.hub_x;
    isl.stages[0].players[0].x = hub;
    steps(&mut isl, &data, 1.0);
    assert!(
        post(&mut isl, archers[0]).is_some(),
        "Begleitschutz hörte mit dem Monarchen auf"
    );
    let boss = isl.stages[0].enemies.iter().position(|e| e.boss).expect("Endboss");
    isl.stages[0].enemies[boss].hp = 0.0;
    assert!(post(&mut isl, archers[0]).is_none(), "Begleitschutz trotz totem Boss");
}

/// Go: `endSteps(w, seconds, true)`: Stufe 0 samt Insel ticken, die Spieler am Leben halten. Ohne die Beschwörungen des Bosses,
/// vor ihnen hielten die Truppen an (B-1397, `march_tests`).
fn steps(isl: &mut crate::island::Island, data: &k3c_data::Data, seconds: f64) {
    for _ in 0..(seconds / DT).round() as usize {
        for p in &mut isl.stages[0].players {
            (p.crown, p.gold, p.last_stand_for) = (None, 1000, 1.0);
        }
        isl.stages[0].enemies.retain(|e| e.boss);
        crate::island::step_island(isl, &[], &data.difficulty, DT);
    }
}

/// Go: `troopsAt`: drei Schützen rechts und drei Krieger links vom Hub, unverwundbar: Der Test prüft den Marsch; ein
/// gefallener Kämpfer rüstet sich in Bossnähe nicht neu (kampf.md § 4). Liefert die Indizes.
fn unverwundbare_truppen(w: &mut crate::state::World) -> (Vec<usize>, Vec<usize>) {
    let hub = w.hub_x;
    let (mut archers, mut warriors) = (Vec::new(), Vec::new());
    for _ in 0..3 {
        for (kind, dx, list) in [("archer", 5.0, &mut archers), ("warrior", -5.0, &mut warriors)] {
            let id = w.new_id();
            w.troops.push(Troop {
                id,
                kind: kind.into(),
                x: hub + dx,
                anchor_x: hub + dx,
                hp: 1e9,
                max_hp: 1e9,
                ..Troop::default()
            });
            list.push(w.troops.len() - 1);
        }
    }
    (archers, warriors)
}

/// Kristallhöhle mit zwei Monarchen am wachen, unbesiegbaren Endboss; liefert Insel, Ort des Bosses und die Richtung vom Hub.
fn awake() -> (crate::island::Island, k3c_data::Data, f64, f64) {
    let data = crate::island::testutil::test_data();
    let (mut isl, lair) = end_island(2);
    isl.stages[0].players.iter_mut().for_each(|p| p.x = lair - 10.0);
    steps(&mut isl, &data, 1.0);
    for e in isl.stages[0].enemies.iter_mut().filter(|e| e.boss) {
        (e.hp, e.max_hp) = (1e9, 1e9);
    }
    let dir = (lair - isl.stages[0].hub_x).signum();
    (isl, data, lair, dir)
}

/// Die Truppe `id`: ihr Abstand zur Burg.
fn from_hub(w: &crate::state::World, id: i64) -> f64 {
    let t = w.troops.iter().find(|t| t.id == id).expect("Truppe");
    (t.x - w.hub_x).abs()
}

#[test]
fn turmschuetzen_und_je_seite_zwei_krieger_bleiben_auf_posten() {
    let (mut isl, data, lair, _) = awake();
    let w = &mut isl.stages[0];
    let si = build_site(w, "tower");
    let (tower_x, slots) = (
        w.sites[si].x,
        w.vals.as_ref().expect("Werte").buildings["tower"].archer_slots,
    );
    let side = (tower_x - w.hub_x).signum();
    let on_tower = crowd(w, "archer", slots as usize, side);
    steps(&mut isl, &data, 0.5); // sie nehmen den Turm
    let w = &mut isl.stages[0];
    let ground = crowd(w, "archer", 2, side);
    let (left, right) = (crowd(w, "warrior", 5, -1.0), crowd(w, "warrior", 5, 1.0));
    let lone = crowd(w, "eliteWarrior", 1, 1.0)[0]; // höhere ID: keine Wache
    steps(&mut isl, &data, 120.0);
    let w = &isl.stages[0];
    let away = |id: &i64| from_hub(w, *id) > (lair - w.hub_x).abs() - 20.0;
    for id in &on_tower {
        let t = w.troops.iter().find(|t| t.id == *id).expect("Schütze");
        assert!((t.x - tower_x).abs() < 1.0, "Turmschütze bei {:.1}", t.x);
    }
    assert!(ground.iter().all(away), "Schützen am Boden gehen mit");
    for line in [&left, &right] {
        let gone: Vec<bool> = line.iter().map(away).collect();
        assert_eq!(gone, [false, false, true, true, true], "die kleinsten IDs bleiben");
    }
    assert!(away(&lone));
}

#[test]
fn das_gefolge_geht_erst_mit_seinem_monarchen_an_den_boss() {
    let (mut isl, data, lair, dir) = awake();
    let w = &mut isl.stages[0];
    let ids = crowd(w, "warrior", 3, dir);
    let (lord, far) = (w.players[1].id, lair - dir * 100.0);
    (w.players[1].x, w.players[1].banner, w.players[1].banner_out) = (far, dir as i64, true);
    for t in w.troops.iter_mut().filter(|t| ids.contains(&t.id)) {
        (t.group, t.x) = (lord, far);
    }
    steps(&mut isl, &data, 20.0);
    let near = |isl: &crate::island::Island, x: f64| {
        let w = &isl.stages[0];
        let mine = w.troops.iter().filter(|t| t.group == lord);
        mine.map(|t| (t.x - x).abs()).fold(0.0, f64::max)
    };
    assert!(near(&isl, far) < 15.0, "bleibt bei ihm: {:.1}", near(&isl, far));
    isl.stages[0].players[1].x = lair - dir * 30.0;
    steps(&mut isl, &data, 60.0);
    assert!(near(&isl, lair) < 8.0, "kämpft mit: {:.1}", near(&isl, lair));
}

#[test]
fn das_geleit_endet_ohne_monarchen_und_beginnt_beim_naechsten_besuch() {
    let (mut isl, data, lair, dir) = awake();
    let hub = isl.stages[0].hub_x;
    let id = crowd(&mut isl.stages[0], "warrior", 1, dir)[0];
    let end = isl.stages[0].vals.as_ref().expect("Werte").folk.escort_end_seconds;
    steps(&mut isl, &data, 30.0);
    let out = from_hub(&isl.stages[0], id);
    assert!(out > 20.0, "unterwegs");
    let escort = |isl: &crate::island::Island| isl.endboss.iter().any(|f| f.escort);
    isl.stages[0].players[0].x = hub;
    steps(&mut isl, &data, end + 5.0);
    assert!(escort(&isl), "der zweite Monarch ist noch da");
    isl.stages[0].players[1].x = lair - dir * 100.0; // weit weg, aber noch in der Weite des ersten Einrastens
    steps(&mut isl, &data, end - 1.0);
    assert!(escort(&isl), "noch nicht um");
    steps(&mut isl, &data, 2.0);
    assert!(!escort(&isl), "vorbei");
    assert!(
        isl.stages[0].enemies.iter().any(|e| e.boss),
        "der Pflicht-Endboss schläft nicht ein"
    );
    steps(&mut isl, &data, 120.0);
    assert!(!escort(&isl), "kein Hin und Her zwischen 40 und 160 Units");
    assert!(from_hub(&isl.stages[0], id) < 20.0, "wieder auf Posten");
    isl.stages[0].players[1].x = lair - dir * 39.0;
    steps(&mut isl, &data, 0.2);
    assert!(escort(&isl), "beginnt wieder");
}

/// Auf dem Hinweg läuft die Frist nicht: Der Monarch war noch nie am Boss.
#[test]
fn auf_dem_hinweg_endet_das_geleit_nicht() {
    let (mut isl, data, lair, dir) = awake();
    isl.endboss[0].alone = None;
    isl.stages[0].players.iter_mut().for_each(|p| p.x = lair - dir * 100.0);
    steps(&mut isl, &data, 60.0);
    assert!(isl.endboss[0].escort);
}

/// Eine Gruppe am Boss füllt sich aus der Wache auf und ein Turm wird frei: Daheim bleiben trotzdem zwei, und wer schon am Boss
/// ist, bleibt dort.
#[test]
fn die_wache_bleibt_auch_wenn_sich_eine_gruppe_auffuellt_oder_ein_turm_frei_wird() {
    let (mut isl, data, lair, _) = awake();
    let w = &mut isl.stages[0];
    let line = crowd(w, "warrior", 5, 1.0);
    let archer = crowd(w, "archer", 1, 1.0)[0];
    let lead = line[4];
    for t in w.troops.iter_mut().filter(|t| t.id == lead) {
        (t.leader, t.group) = (true, lead);
    }
    steps(&mut isl, &data, 120.0);
    let w = &mut isl.stages[0];
    let side = crate::combat::troop_side(w, w.troops.iter().find(|t| t.id == archer).expect("Schütze"));
    let si = build_site(w, "tower");
    w.sites[si].x = w.hub_x + side * 12.0;
    steps(&mut isl, &data, 60.0);
    let w = &isl.stages[0];
    let far = (lair - w.hub_x).abs() - 20.0;
    let home = line.iter().filter(|id| from_hub(w, **id) < far).count();
    let grouped = w.troops.iter().filter(|t| t.group == lead).count();
    assert_eq!((home, grouped), (2, 5), "Wache und Gruppe");
    assert!(from_hub(w, archer) > far, "der Schütze läuft nicht heim");
}
