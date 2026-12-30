//! WD1.2 (B-1204): Waldstück-Erkennung und Rodungsregel (nur die äußersten 3 je Waldrand, B-1505).

use super::{OUTER, stands};
use crate::enemies::testutil::quiet_world;
use crate::state::{ResourceNode, World};
use crate::world::vals;

/// Eine Welt mit genau diesen Bäumen (x) auf der Oberfläche; Lichtungen und Hub-Streifen bleiben wie im Level.
fn with_trees(xs: &[f64]) -> World {
    let mut w = quiet_world();
    w.nodes.clear();
    w.level.entities.retain(|e| e.kind == "castle");
    for &x in xs {
        let id = w.new_id();
        w.nodes.push(ResourceNode {
            id,
            kind: "tree".into(),
            x,
            ..ResourceNode::default()
        });
    }
    w
}

fn row(from: f64, n: usize, step: f64) -> Vec<f64> {
    (0..n).map(|i| from + i as f64 * step).collect()
}

fn markable(w: &World, i: usize) -> bool {
    let v = vals(w);
    crate::state::node_mark::node_markable(w, &w.nodes[i]) && super::tree_markable(w, &v, &w.nodes[i])
}

// B-1484: kleine Lücken trennen den Wald nicht, erst eine größere Lichtung; jede Seite hat ihr eigenes Limit.
#[test]
fn erst_eine_groessere_lichtung_trennt_den_wald() {
    let from = quiet_world().hub_x + 40.0;
    let mut xs = row(from, 8, 4.0); // Lücken 4: ein Stück
    xs.push(from + 40.0); // Lücke 12: nächstes Stück
    let mut w = with_trees(&xs);
    let v = vals(&w);
    assert_eq!(stands(&w, &v).len(), 2);
    for node in w.nodes.iter_mut().take(OUTER) {
        node.marked = true;
    }
    assert!(!markable(&w, 3), "mittendrin, auch wenn links nichts mehr frei ist");
    assert!(markable(&w, 7), "rechter Rand");
    assert!(markable(&w, 8), "nach der Lichtung");
}

#[test]
fn grosses_waldstueck_nur_aeussere_drei_je_seite_und_nachrueckend() {
    let w0 = quiet_world();
    let len = w0.level.width_units * 0.3;
    let n = (len / 1.0) as usize;
    let mut w = with_trees(&row(w0.hub_x + 40.0, n, 1.0));
    let v = vals(&w);
    assert!(stands(&w, &v)[0].big);
    let ok: Vec<usize> = (0..w.nodes.len()).filter(|i| markable(&w, *i)).collect();
    assert_eq!(ok.len(), 2 * OUTER, "äußere Bäume je Seite");
    assert!(ok.contains(&0) && ok.contains(&(OUTER - 1)) && !ok.contains(&OUTER));
    // der erste fällt: Baum 4 rückt nach
    w.nodes[0].gone = true;
    assert!(markable(&w, OUTER), "Nachrücken");
    assert!(!markable(&w, OUTER + 1));
}

#[test]
fn marken_nur_am_rand_je_waldstueck() {
    let w0 = quiet_world();
    let mut xs = row(w0.hub_x + 40.0, 2 * OUTER + 2, 4.0);
    let second = xs.len();
    xs.push(w0.hub_x + 110.0); // ein zweites Stück
    let mut w = with_trees(&xs);
    for i in 0..OUTER {
        assert!(markable(&w, i), "Baum {i}");
        w.nodes[i].marked = true;
    }
    assert!(!markable(&w, OUTER), "einer zu viel");
    assert!(markable(&w, second), "das andere Stück zählt für sich");
    w.nodes[0].gone = true; // einer gefällt
    assert!(markable(&w, OUTER), "danach wieder frei");
}

/// Zwei Spieler teilen das Limit: Sind alle Randbäume einer Seite markiert, bietet der nächste auch Spieler 2 kein
/// Markier-Zahlziel mehr; nach einer Rodung wieder.
#[test]
fn zwei_spieler_teilen_das_limit_der_kleinen_gruppen() {
    use crate::economy::{PayTarget, find_pay_target};
    let mut w = quiet_world();
    let (p1, p2) = (crate::world::add_player(&mut w), crate::world::add_player(&mut w));
    w.nodes.clear();
    w.level.entities.retain(|e| e.kind == "castle");
    let base = w.hub_x + 40.0;
    for i in 0..12 {
        let id = w.new_id();
        w.nodes.push(ResourceNode {
            id,
            kind: "tree".into(),
            x: base + f64::from(i) * 4.0,
            ..ResourceNode::default()
        });
    }
    for node in w.nodes.iter_mut().take(OUTER) {
        node.marked = true;
    }
    let v = vals(&w);
    let at = base + 4.0 * OUTER as f64 + 2.0;
    w.players[p1].x = at;
    w.players[p2].x = at;
    for p in [p1, p2] {
        let t = find_pay_target(&w, &v, None, &w.players[p]);
        assert!(
            !matches!(t, Some(PayTarget::Node(_))),
            "Spieler {p}: Limit erreicht, kein Markier-Ziel"
        );
    }
    w.nodes[0].gone = true;
    let t = find_pay_target(&w, &v, None, &w.players[p2]);
    assert!(
        matches!(t, Some(PayTarget::Node(_))),
        "nach der Rodung wieder markierbar"
    );
}
