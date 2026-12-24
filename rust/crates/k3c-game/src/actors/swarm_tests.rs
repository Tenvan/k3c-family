//! Vier Tiere am selben Ort sieht man als vier: Abstand, Takt und Helligkeit.

use k3c_data::look::with_profile;
use k3c_sim::state::World;

use super::super::foes::foes_tests::actors;
use super::super::gestures::gestures_tests::{actors as forest, frame, world};
use super::*;

/// Ein Schwarm der Art `kind` bei `x`; das Lager liegt bei 0.
fn swarm(kind: &str, ids: [i64; 4], x: f64) -> World {
    let mut w = world(0.0, &ids.map(|i| (i, kind, false, x)));
    w.hub_x = 0.0;
    for e in &mut w.enemies {
        e.traits = vec!["swarm".into()];
    }
    w
}

/// Die Tiere nach ihrem Platz im Bild.
fn row(a: &Actors) -> Vec<&Figure> {
    let foes = a.figs.iter().filter(|(k, _)| k.class == Class::Enemy);
    let mut out: Vec<&Figure> = foes.map(|(_, f)| f).collect();
    out.sort_by(|a, b| a.place(a.x).total_cmp(&b.place(b.x)));
    out
}

#[test]
fn schwarm_steht_versetzt() {
    with_profile("k2c", || {
        for (kind, ids, x) in [("ratSwarm", [1, 2, 3, 4], 10.0), ("shardling", [7, 9, 10, 14], -30.0)] {
            let mut a = actors();
            a.listen(&frame(1.0, &swarm(kind, ids, x), &[]));
            let r = row(&a);
            for p in r.windows(2) {
                assert!(p[1].place(x) - p[0].place(x) > 0.9, "{kind}: Abstand");
                assert!((p[0].tone() - p[1].tone()).abs() > 0.2, "{kind}: Helligkeit im Wechsel");
                let beat = (p[1].phase - p[0].phase).abs();
                assert!(
                    (0.2..0.35).contains(&beat) && (p[1].shift - p[0].shift).abs() > 0.1,
                    "{kind}: Takt"
                );
            }
            let mut w = swarm(kind, ids, x);
            w.enemies.iter_mut().for_each(|e| e.cooldown = 1.0);
            a.listen(&frame(1.1, &w, &[]));
            let mut bites: Vec<f64> = row(&a).iter().filter_map(|f| f.entry).collect();
            bites.sort_by(f64::total_cmp);
            assert!(
                bites.len() == 4 && bites.windows(2).all(|b| b[1] - b[0] > 0.04),
                "{kind}: {bites:?}"
            );
            assert!(bites[3] - bites[0] < 0.2, "{kind}: Der Biss gehört zum Schaden");
            let r = row(&a);
            let lead = if x > 0.0 { r[0] } else { r[3] };
            let first = a.figs.values().find(|f| f.swarm.is_some_and(|p| p.slot == 0));
            assert_eq!(first.map(|f| f.place(x)), Some(lead.place(x)), "der Erste läuft vorn");
            assert!(r.iter().all(|f| (f.place(x) - x).abs() < 2.5));
        }
    });
}

/// Der Platz bleibt, auch wenn ein Tier fällt oder das Lager passiert ist; Papier kennt keine Plätze.
#[test]
fn plaetze_bleiben_fest() {
    with_profile("k2c", || {
        let mut a = actors();
        let mut w = swarm("ratSwarm", [1, 2, 3, 4], 1.0);
        a.listen(&frame(1.0, &w, &[]));
        let sides = |a: &Actors| row(a).iter().map(|f| f.side).collect::<Vec<f64>>();
        let before = sides(&a);
        w.enemies.remove(0);
        for e in &mut w.enemies {
            e.x = -1.0;
        }
        a.listen(&frame(1.1, &w, &[]));
        assert_eq!(before.len(), 4);
        assert_eq!(
            sides(&a),
            before[1..],
            "der Vorderste ist gefallen, die anderen rücken nicht"
        );
        let mut a = forest();
        a.listen(&frame(1.0, &w, &[]));
        assert!(
            row(&a)
                .iter()
                .all(|f| f.swarm.is_none() && f.side.abs() + f64::from(1.0 - f.tone()) < 1e-9)
        );
    });
}
